/**
 * Who's asking: work emails only, and a first name when the address gives one. We don't check
 * that the address exists or belongs to the person typing it (alpha: anyone can try any domain).
 */

/** Personal and free mail providers. A briefing is built from a company's website, so these can't have one. */
const FREE = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk", "yahoo.fr", "yahoo.de", "yahoo.co.jp", "yahoo.co.in", "ymail.com",
  "rocketmail.com", "outlook.com", "hotmail.com", "hotmail.co.uk", "hotmail.fr", "hotmail.de", "live.com", "live.co.uk", "msn.com",
  "icloud.com", "me.com", "mac.com", "aol.com", "aim.com", "proton.me", "protonmail.com", "pm.me", "tutanota.com", "tuta.io",
  "gmx.com", "gmx.net", "gmx.de", "web.de", "mail.com", "email.com", "zoho.com", "zohomail.com", "yandex.com", "yandex.ru",
  "mail.ru", "inbox.ru", "list.ru", "bk.ru", "qq.com", "163.com", "126.com", "sina.com", "naver.com", "daum.net", "hanmail.net",
  "fastmail.com", "fastmail.fm", "hey.com", "duck.com", "mailinator.com", "orange.fr", "free.fr", "laposte.net", "btinternet.com",
  "sky.com", "virginmedia.com", "comcast.net", "verizon.net", "att.net", "sbcglobal.net", "bellsouth.net", "cox.net", "rediffmail.com",
  "seznam.cz", "libero.it", "t-online.de", "wp.pl", "o2.pl", "interia.pl", "rambler.ru", "ukr.net", "skiff.com", "hushmail.com",
]);

/** True for personal mail providers, including their subdomains. */
export function isFreeMail(domain: string): boolean {
  const d = domain.toLowerCase();
  if (FREE.has(d)) return true;
  for (const f of FREE) if (d.endsWith(`.${f}`)) return true;
  return false;
}

const GENERIC = new Set([
  "info", "hello", "hi", "hey", "contact", "sales", "team", "admin", "support", "help", "office", "mail", "email", "ceo", "cto",
  "founders", "founder", "careers", "jobs", "press", "media", "marketing", "ops", "operations", "accounts", "billing", "finance",
  "partners", "partnerships", "bd", "biz", "business", "me", "test", "demo", "noreply", "no-reply", "enquiries", "inquiries",
  "legal", "security", "risk", "insurance", "hr", "people", "talent", "dev", "engineering", "product", "general", "all", "staff",
]);

/** Two consonants that commonly start a first name. Others ("tb", "js", "kp") usually mean initials. */
const ONSETS = new Set(
  "bl br ch cl cr dr dh fl fr gl gr gh kh kl kr ph pl pr sc sh sk sl sm sn sp st sv sw th tr tw wh wr zh bh jh sr".split(" "),
);

/** "isaak@..." → "Isaak", "jane.doe@..." → "Jane". Null when it looks like initials or a role. */
export function firstNameFrom(email: string): string | null {
  const local = email.trim().split("@")[0]?.toLowerCase() ?? "";
  const first = local.split(/[._+\-]/)[0] ?? "";
  if (!/^[a-z]{2,14}$/.test(first) || GENERIC.has(first)) return null;
  if (!/[aeiouy]/.test(first)) return null;
  const vowel = (ch: string) => "aeiouy".includes(ch);
  if (!vowel(first[0]) && !vowel(first[1]) && !ONSETS.has(first.slice(0, 2))) return null;
  return first[0].toUpperCase() + first.slice(1);
}
