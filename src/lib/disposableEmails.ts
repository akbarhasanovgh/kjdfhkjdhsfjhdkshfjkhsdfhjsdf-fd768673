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
  "outlook.com.ar", "hotmail.com.ar",
  "outlook.cl", "hotmail.cl",
  "outlook.co.id", "hotmail.co.id",
  "outlook.co.th", "hotmail.co.th",
  "outlook.com.vn", "outlook.ph",
  "outlook.my", "hotmail.my",
  // Yahoo
  "yahoo.com", "yahoo.co.uk", "yahoo.co.jp", "yahoo.co.in",
  "yahoo.ca", "yahoo.com.au", "yahoo.com.br", "yahoo.de",
  "yahoo.fr", "yahoo.it", "yahoo.es", "yahoo.com.mx",
  "yahoo.com.sg", "yahoo.com.hk", "yahoo.co.kr",
  "yahoo.co.id", "yahoo.com.tw", "yahoo.com.tr",
  "yahoo.com.ar", "yahoo.com.co", "yahoo.com.vn",
  "yahoo.co.th", "yahoo.com.ph", "yahoo.com.my",
  "yahoo.co.nz", "yahoo.ie", "yahoo.gr",
  "ymail.com", "rocketmail.com",
  // Apple
  "icloud.com", "me.com", "mac.com",
  // Russian/CIS (very popular in Uzbekistan)
  "mail.ru", "inbox.ru", "list.ru", "bk.ru", "internet.ru",
  "yandex.ru", "yandex.com", "yandex.ua", "yandex.kz", "yandex.by", "yandex.uz",
  "ya.ru",
  "rambler.ru",
  // Uzbekistan
  "umail.uz", "mail.uz", "bk.uz", "inbox.uz",
  "kun.uz", "norma.uz", "sarkor.uz",
  "uztelecom.uz", "turonmail.uz",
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
  "foxmail.com", "aliyun.com",
  // India
  "rediffmail.com",
  // France
  "laposte.net", "orange.fr", "sfr.fr", "free.fr", "wanadoo.fr",
  // Italy
  "libero.it", "virgilio.it", "tin.it", "alice.it", "tiscali.it",
  // Germany
  "freenet.de", "arcor.de", "online.de", "posteo.de", "mailbox.org",
  // UK
  "btinternet.com", "sky.com", "talktalk.net", "virginmedia.com",
  // Spain / Portugal
  "telefonica.net", "terra.es", "sapo.pt", "iol.pt",
  // Brazil
  "bol.com.br", "uol.com.br", "terra.com.br", "ig.com.br", "globo.com",
  // Japan
  "docomo.ne.jp", "ezweb.ne.jp", "softbank.ne.jp", "i.softbank.jp",
  // Turkey
  "mynet.com", "turk.net", "superonline.com",
  // Middle East
  "emirates.net.ae", "etisalat.ae",
  // Poland
  "wp.pl", "onet.pl", "interia.pl", "o2.pl", "poczta.fm",
  // Czech / Slovakia
  "seznam.cz", "centrum.cz", "atlas.sk", "azet.sk",
  // Scandinavia
  "telia.com", "tele2.se", "bredband.net",
  // Netherlands / Belgium
  "ziggo.nl", "kpnmail.nl", "hetnet.nl", "telenet.be", "skynet.be", "proximus.be",
  // Switzerland
  "bluewin.ch", "sunrise.ch",
  // Austria
  "a1.net", "chello.at", "aon.at",
  // Southeast Asia
  "globomail.com", "singnet.com.sg", "starhub.com",
  // ProtonMail (legitimate privacy-focused)
  "protonmail.com", "proton.me", "pm.me",
  // Tutanota (legitimate privacy-focused)
  "tutanota.com", "tutanota.de", "tuta.io",
  // FastMail
  "fastmail.com", "fastmail.fm",
  // US ISPs
  "comcast.net", "verizon.net", "att.net", "sbcglobal.net",
  "cox.net", "charter.net", "earthlink.net", "optonline.net",
  "frontier.com", "windstream.net", "centurylink.net",
  // Canada
  "shaw.ca", "rogers.com", "bell.net", "sympatico.ca", "telus.net", "cogeco.ca",
  // Australia
  "bigpond.com", "optusnet.com.au", "tpg.com.au", "iinet.net.au",
  // New Zealand
  "xtra.co.nz",
  // Mexico
  "prodigy.net.mx",
  // Argentina
  "fibertel.com.ar", "arnet.com.ar",
  // Colombia
  "une.net.co",
  // South Africa
  "telkomsa.net", "mweb.co.za", "webmail.co.za",
  // Nigeria
  "naij.com",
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
