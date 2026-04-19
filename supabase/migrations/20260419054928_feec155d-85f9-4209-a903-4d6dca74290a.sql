-- Allow Telegram synthetic emails (tg_<id>@telegram.edupath.uz) through the email allowlist
CREATE OR REPLACE FUNCTION public.is_allowed_email_domain(email_input text)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  domain text;
BEGIN
  IF email_input IS NULL OR position('@' in email_input) = 0 THEN
    RETURN false;
  END IF;
  domain := lower(trim(split_part(email_input, '@', 2)));
  IF domain IS NULL OR length(domain) = 0 THEN
    RETURN false;
  END IF;

  -- Telegram synthetic domain bypass (verified server-side via HMAC)
  IF domain = 'telegram.edupath.uz' THEN
    RETURN true;
  END IF;

  -- Educational / government / .org / .uz wildcards
  IF domain LIKE '%.edu' OR domain LIKE '%.edu.uz' OR domain LIKE '%.ac.uk' OR domain LIKE '%.edu.au'
     OR domain LIKE '%.gov' OR domain LIKE '%.gov.uz'
     OR domain LIKE '%.org' OR domain LIKE '%.uz' THEN
    RETURN true;
  END IF;

  -- Trusted providers (mirrors src/lib/emailAllowlist.ts)
  RETURN domain = ANY (ARRAY[
    'gmail.com','googlemail.com',
    'outlook.com','hotmail.com','live.com','msn.com',
    'outlook.co.uk','hotmail.co.uk','live.co.uk',
    'outlook.de','hotmail.de','live.de',
    'outlook.fr','hotmail.fr','live.fr',
    'outlook.it','hotmail.it','live.it',
    'outlook.es','hotmail.es','live.es',
    'outlook.jp','hotmail.co.jp','live.jp',
    'outlook.kr','hotmail.co.kr',
    'outlook.com.br','hotmail.com.br',
    'outlook.com.au','hotmail.com.au',
    'outlook.ca','hotmail.ca',
    'outlook.in','hotmail.co.in',
    'outlook.sg','hotmail.sg',
    'outlook.com.tr','hotmail.com.tr',
    'outlook.sa','hotmail.co.za',
    'outlook.com.ar','hotmail.com.ar',
    'outlook.cl','hotmail.cl',
    'outlook.co.id','hotmail.co.id',
    'outlook.co.th','hotmail.co.th',
    'outlook.com.vn','outlook.ph',
    'outlook.my','hotmail.my',
    'yahoo.com','yahoo.co.uk','yahoo.co.jp','yahoo.co.in',
    'yahoo.ca','yahoo.com.au','yahoo.com.br','yahoo.de',
    'yahoo.fr','yahoo.it','yahoo.es','yahoo.com.mx',
    'yahoo.com.sg','yahoo.com.hk','yahoo.co.kr',
    'yahoo.co.id','yahoo.com.tw','yahoo.com.tr',
    'yahoo.com.ar','yahoo.com.co','yahoo.com.vn',
    'yahoo.co.th','yahoo.com.ph','yahoo.com.my',
    'yahoo.co.nz','yahoo.ie','yahoo.gr',
    'ymail.com','rocketmail.com',
    'icloud.com','me.com','mac.com',
    'mail.ru','inbox.ru','list.ru','bk.ru','internet.ru',
    'yandex.ru','yandex.com','yandex.ua','yandex.kz','yandex.by','yandex.uz',
    'ya.ru','rambler.ru',
    'aol.com','aim.com',
    'zoho.com','zohomail.com',
    'gmx.com','gmx.de','gmx.net','gmx.at','gmx.ch',
    'web.de','t-online.de',
    'naver.com','hanmail.net','daum.net',
    'qq.com','163.com','126.com','yeah.net','sina.com','sohu.com',
    'foxmail.com','aliyun.com',
    'rediffmail.com',
    'laposte.net','orange.fr','sfr.fr','free.fr','wanadoo.fr',
    'libero.it','virgilio.it','tin.it','alice.it','tiscali.it',
    'freenet.de','arcor.de','online.de','posteo.de','mailbox.org',
    'btinternet.com','sky.com','talktalk.net','virginmedia.com',
    'telefonica.net','terra.es','sapo.pt','iol.pt',
    'bol.com.br','uol.com.br','terra.com.br','ig.com.br','globo.com',
    'docomo.ne.jp','ezweb.ne.jp','softbank.ne.jp','i.softbank.jp',
    'mynet.com','turk.net','superonline.com',
    'emirates.net.ae','etisalat.ae',
    'wp.pl','onet.pl','interia.pl','o2.pl','poczta.fm',
    'seznam.cz','centrum.cz','atlas.sk','azet.sk',
    'telia.com','tele2.se','bredband.net',
    'ziggo.nl','kpnmail.nl','hetnet.nl','telenet.be','skynet.be','proximus.be',
    'bluewin.ch','sunrise.ch',
    'a1.net','chello.at','aon.at',
    'globomail.com','singnet.com.sg','starhub.com',
    'protonmail.com','proton.me','pm.me',
    'tutanota.com','tutanota.de','tuta.io',
    'fastmail.com','fastmail.fm',
    'comcast.net','verizon.net','att.net','sbcglobal.net',
    'cox.net','charter.net','earthlink.net','optonline.net',
    'frontier.com','windstream.net','centurylink.net',
    'shaw.ca','rogers.com','bell.net','sympatico.ca','telus.net','cogeco.ca',
    'bigpond.com','optusnet.com.au','tpg.com.au','iinet.net.au',
    'xtra.co.nz',
    'prodigy.net.mx',
    'fibertel.com.ar','arnet.com.ar',
    'une.net.co',
    'telkomsa.net','mweb.co.za','webmail.co.za',
    'naij.com',
    'umail.uz','mail.uz','bk.uz','inbox.uz',
    'kun.uz','norma.uz','sarkor.uz',
    'uztelecom.uz','turonmail.uz'
  ]);
END;
$function$;