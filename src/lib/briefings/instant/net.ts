/**
 * Fetching a stranger's website from our server, safely. Anyone can type any email domain at
 * /for, so every request here is to an address a visitor chose:
 *
 * - public addresses only, checked on the address we actually connect to (after DNS, so a name
 *   that resolves to a private network, localhost or cloud metadata is refused, and so is a
 *   redirect to one);
 * - http and https on their usual ports only, no credentials in the URL;
 * - hard limits on time, bytes (after decompression) and redirects.
 *
 * Server only. Uses node:http(s) rather than fetch so the address check sits in the connection
 * itself and can't be raced by a second DNS answer.
 */
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";
import type { Readable } from "node:stream";

// Two lists: a BlockList checks IPv4 addresses against IPv6 rules too, as ::ffff:a.b.c.d,
// so one list holding ::ffff:0:0/96 would refuse every IPv4 address.
const BLOCKED_V4 = new net.BlockList();
const BLOCKED_V6 = new net.BlockList();
for (const [addr, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  BLOCKED_V4.addSubnet(addr, prefix, "ipv4");
}
for (const [addr, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["::ffff:0:0", 96],
  ["64:ff9b::", 96],
  ["64:ff9b:1::", 48],
  ["100::", 64],
  ["2001::", 32],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
] as const) {
  BLOCKED_V6.addSubnet(addr, prefix, "ipv6");
}

/** True when `ip` is an address on the public internet: not private, loopback, link-local, reserved or multicast. */
export function isPublicAddress(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return !BLOCKED_V4.check(ip, "ipv4");
  if (family === 6) return !BLOCKED_V6.check(ip, "ipv6");
  return false;
}

export class FetchRefused extends Error {}

/** Checks a URL before any request: scheme, port, credentials, and no bare IP addresses. */
export function checkUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new FetchRefused("Not a URL");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new FetchRefused("Only http and https");
  if (u.username || u.password) throw new FetchRefused("No credentials in URLs");
  if (u.port && !((u.protocol === "https:" && u.port === "443") || (u.protocol === "http:" && u.port === "80"))) {
    throw new FetchRefused("Only the usual ports");
  }
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) throw new FetchRefused("No bare IP addresses");
  if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") {
    throw new FetchRefused("Not a public host name");
  }
  return u;
}

type LookupCallback = (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void;

/** A DNS lookup that refuses names with any non-public answer. */
function safeLookup(hostname: string, options: dns.LookupOptions, callback: LookupCallback) {
  dns.lookup(hostname, { all: true, family: options.family ?? 0 }, (err, addresses) => {
    if (err) return callback(err, []);
    const list = addresses as dns.LookupAddress[];
    if (!list.length || list.some((a) => !isPublicAddress(a.address))) {
      const e = new FetchRefused(`${hostname} does not resolve to a public address`) as unknown as NodeJS.ErrnoException;
      e.code = "EREFUSED_PRIVATE";
      return callback(e, []);
    }
    if (options.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
}

export type Fetched = { url: string; status: number; type: string; body: Buffer; truncated: boolean };

export type FetchOptions = {
  /** Most bytes to read, after decompression */
  maxBytes?: number;
  timeoutMs?: number;
  maxRedirects?: number;
  accept?: string;
};

const UA = "Mozilla/5.0 (compatible; VizcoBriefing/1.0; +https://vizco.co/for)";

function once(url: URL, o: Required<Omit<FetchOptions, "maxRedirects">>, signal: AbortSignal) {
  return new Promise<{ status: number; location: string | null; type: string; body: Buffer; truncated: boolean }>((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.request(
      url,
      {
        method: "GET",
        lookup: safeLookup as unknown as typeof dns.lookup,
        signal,
        headers: {
          "User-Agent": UA,
          Accept: o.accept,
          "Accept-Language": "en;q=1, *;q=0.5",
          "Accept-Encoding": "gzip, deflate, br",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = typeof res.headers.location === "string" ? res.headers.location : null;
        const type = String(res.headers["content-type"] ?? "").toLowerCase();
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location, type, body: Buffer.alloc(0), truncated: false });
        }
        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        let stream: Readable = res;
        if (enc === "gzip" || enc === "x-gzip") stream = res.pipe(zlib.createGunzip());
        else if (enc === "deflate") stream = res.pipe(zlib.createInflate());
        else if (enc === "br") stream = res.pipe(zlib.createBrotliDecompress());

        const chunks: Buffer[] = [];
        let size = 0;
        let done = false;
        const finish = (truncated: boolean) => {
          if (done) return;
          done = true;
          resolve({ status, location, type, body: Buffer.concat(chunks, Math.min(size, o.maxBytes)), truncated });
          if (truncated) req.destroy();
        };
        stream.on("data", (c: Buffer) => {
          if (done) return;
          chunks.push(c);
          size += c.length;
          if (size >= o.maxBytes) finish(true);
        });
        stream.on("end", () => finish(false));
        stream.on("error", (e) => {
          if (done) return;
          done = true;
          reject(e);
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

/**
 * GET a public URL with limits, following up to `maxRedirects` redirects, each one checked.
 * Throws on refusal, timeout or network failure; returns non-2xx statuses as they are.
 */
export async function safeFetch(raw: string, opts: FetchOptions = {}): Promise<Fetched> {
  const o = {
    maxBytes: opts.maxBytes ?? 1_500_000,
    timeoutMs: opts.timeoutMs ?? 6_000,
    accept: opts.accept ?? "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
  };
  const maxRedirects = opts.maxRedirects ?? 4;
  const signal = AbortSignal.timeout(o.timeoutMs);
  let url = checkUrl(raw);
  for (let hop = 0; ; hop++) {
    const r = await once(url, o, signal);
    if (r.status >= 300 && r.status < 400 && r.location) {
      if (hop >= maxRedirects) throw new FetchRefused("Too many redirects");
      url = checkUrl(new URL(r.location, url).toString());
      continue;
    }
    return { url: url.toString(), status: r.status, type: r.type, body: r.body, truncated: r.truncated };
  }
}
