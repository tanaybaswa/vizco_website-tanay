import { test } from "node:test";
import assert from "node:assert/strict";
import { createLimiter, domainOf, findByEmail, matchesDomain } from "./match.ts";

const LIST = [
  { slug: "corgi", domains: ["trycorgi.com", "corgi.insure"] },
  { slug: "acme", domains: ["acme.co"] },
];

test("domainOf normalizes case, whitespace and plus tags", () => {
  assert.equal(domainOf("  Isaak+notes@TryCorgi.COM "), "trycorgi.com");
  assert.equal(domainOf("isaak@corgi.insure."), "corgi.insure");
});

test("domainOf rejects what isn't a single address", () => {
  for (const bad of ["", "isaak", "isaak@", "@trycorgi.com", "a@b@trycorgi.com", "isaak@localhost", "isaak@trycorgi..com", "isaak @trycorgi.com", "x".repeat(300) + "@trycorgi.com"]) {
    assert.equal(domainOf(bad), null, bad);
  }
});

test("matchesDomain accepts the domain and its subdomains only", () => {
  assert.equal(matchesDomain("trycorgi.com", ["trycorgi.com"]), true);
  assert.equal(matchesDomain("mail.trycorgi.com", ["trycorgi.com"]), true);
  assert.equal(matchesDomain("nottrycorgi.com", ["trycorgi.com"]), false);
  assert.equal(matchesDomain("trycorgi.com.evil.io", ["trycorgi.com"]), false);
  assert.equal(matchesDomain("corgi.com", ["trycorgi.com"]), false);
});

test("findByEmail returns the briefing for a known domain, or null", () => {
  assert.equal(findByEmail("Isaak@Mail.TryCorgi.com", LIST)?.slug, "corgi");
  assert.equal(findByEmail("someone@corgi.insure", LIST)?.slug, "corgi");
  assert.equal(findByEmail("isaak@gmail.com", LIST), null);
  assert.equal(findByEmail("not an email", LIST), null);
});

test("createLimiter allows max calls per window, then refuses until it passes", () => {
  const over = createLimiter(3, 1000);
  assert.deepEqual([over("ip", 0), over("ip", 10), over("ip", 20), over("ip", 30)], [false, false, false, true]);
  assert.equal(over("other", 30), false);
  assert.equal(over("ip", 1001), false);
});
