/**
 * Email domain validation — allowlist approach.
 * Only well-known, trusted email providers are accepted for signup.
 */

const ALLOWED_DOMAINS = new Set([
  // Google
  "gmail.com", "googlemail.com",
  // Microsoft
  "outlook.com", "hotmail.com", "live.com", "msn.com",
  "outlook.co.uk", "hotmail.co.uk", "live.co.uk",
  "outlook.de", "hotmail.de", "live.de",
  "outlook.fr", "hotmail.fr", "live.fr",
  "outlook.it", "hotmail.it", "live.it",
  "outlook.es", "hotmail.es", "live.es",
  "outlook.jp", "hotmail.co.jp", "live.jp",
  "outlook.kr", "hotmail.co.kr",
  "outlook.com.br", "hotmail.com.br",
  "outlook.com.au", "hotmail.com.au",
  "outlook.ca", "hotmail.ca",
  "outlook.in", "hotmail.co.in",
  "outlook.sg", "hotmail.sg",
  "outlook.com.tr", "hotmail.com.tr",
  "outlook.sa", "hotmail.co.za",
  // Yahoo
  "yahoo.com", "yahoo.co.uk", "yahoo.co.jp", "yahoo.co.in",
  "yahoo.ca", "yahoo.com.au", "yahoo.com.br", "yahoo.de",
  "yahoo.fr", "yahoo.it", "yahoo.es", "yahoo.com.mx",
  "yahoo.com.sg", "yahoo.com.hk", "yahoo.co.kr",
  "yahoo.co.id", "yahoo.com.tw", "yahoo.com.tr",
  "ymail.com", "rocketmail.com",
  // Apple
  "icloud.com", "me.com", "mac.com",
  // Russian/CIS
  "mail.ru", "inbox.ru", "list.ru", "bk.ru",
  "yandex.ru", "yandex.com", "yandex.ua", "yandex.kz", "yandex.by",
  "ya.ru",
  "rambler.ru",
  // Uzbekistan
  "umail.uz", "mail.uz", "bk.uz",
  // AOL
  "aol.com", "aim.com",
  // Zoho
  "zoho.com", "zohomail.com",
  // GMX
  "gmx.com", "gmx.de", "gmx.net", "gmx.at", "gmx.ch",
  // Web.de
  "web.de",
  // T-Online
  "t-online.de",
  // Naver (Korea)
  "naver.com", "hanmail.net", "daum.net",
  // QQ / 163 (China)
  "qq.com", "163.com", "126.com", "yeah.net", "sina.com", "sohu.com",
  // India
  "rediffmail.com",
  // France
  "laposte.net", "orange.fr", "sfr.fr", "free.fr", "wanadoo.fr",
  // Italy
  "libero.it", "virgilio.it", "tin.it", "alice.it",
  // Germany
  "freenet.de", "arcor.de", "online.de",
  // UK
  "btinternet.com", "sky.com", "talktalk.net", "virginmedia.com",
  // Brazil
  "bol.com.br", "uol.com.br", "terra.com.br", "ig.com.br",
  // Japan
  "docomo.ne.jp", "ezweb.ne.jp", "softbank.ne.jp",
  // Educational common
  "edu", // will be checked as endsWith
  // ProtonMail (legitimate privacy-focused)
  "protonmail.com", "proton.me", "pm.me",
  // Tutanota (legitimate privacy-focused)
  "tutanota.com", "tutanota.de", "tuta.io",
  // FastMail
  "fastmail.com", "fastmail.fm",
  // Comcast / ISP
  "comcast.net", "verizon.net", "att.net", "sbcglobal.net",
  "cox.net", "charter.net", "earthlink.net",
  // Canada
  "shaw.ca", "rogers.com", "bell.net", "sympatico.ca",
  // Australia
  "bigpond.com", "optusnet.com.au", "tpg.com.au",
]);

/**
 * Check if an email uses an allowed (trusted) domain.
 * Also allows .edu and .gov domains.
 * @returns true if the email is from a trusted provider
 */
export function isAllowedEmailDomain(email: string): boolean {
  if (!email || !email.includes("@")) return false;
  const domain = email.split("@")[1]?.toLowerCase().trim();
  if (!domain) return false;

  // Allow educational and government domains
  if (domain.endsWith(".edu") || domain.endsWith(".edu.uz") || domain.endsWith(".ac.uk") || domain.endsWith(".edu.au")) return true;
  if (domain.endsWith(".gov") || domain.endsWith(".gov.uz")) return true;
  
  // Allow corporate/org domains (not free email — likely real company)
  // But only if it has a valid TLD structure
  if (domain.endsWith(".org") || domain.endsWith(".uz")) return true;

  return ALLOWED_DOMAINS.has(domain);
}

/**
 * Check if an email should be blocked.
 * @returns true if the email should be BLOCKED
 */
export function isBlockedEmail(email: string): boolean {
  return !isAllowedEmailDomain(email);
}
