
-- ============================================================
-- 1. EMAIL ALLOWLIST ENFORCEMENT (server-side)
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_allowed_email_domain(email_input text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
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

  -- Educational / government / .org / .uz wildcards
  IF domain LIKE '%.edu' OR domain LIKE '%.edu.uz' OR domain LIKE '%.ac.uk' OR domain LIKE '%.edu.au'
     OR domain LIKE '%.gov' OR domain LIKE '%.gov.uz'
     OR domain LIKE '%.org' OR domain LIKE '%.uz' THEN
    RETURN true;
  END IF;

  -- Trusted providers (mirrors src/lib/emailAllowlist.ts)
  RETURN domain = ANY (ARRAY[
    -- Google
    'gmail.com','googlemail.com',
    -- Microsoft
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
    -- Yahoo
    'yahoo.com','yahoo.co.uk','yahoo.co.jp','yahoo.co.in',
    'yahoo.ca','yahoo.com.au','yahoo.com.br','yahoo.de',
    'yahoo.fr','yahoo.it','yahoo.es','yahoo.com.mx',
    'yahoo.com.sg','yahoo.com.hk','yahoo.co.kr',
    'yahoo.co.id','yahoo.com.tw','yahoo.com.tr',
    'yahoo.com.ar','yahoo.com.co','yahoo.com.vn',
    'yahoo.co.th','yahoo.com.ph','yahoo.com.my',
    'yahoo.co.nz','yahoo.ie','yahoo.gr',
    'ymail.com','rocketmail.com',
    -- Apple
    'icloud.com','me.com','mac.com',
    -- Russian/CIS
    'mail.ru','inbox.ru','list.ru','bk.ru','internet.ru',
    'yandex.ru','yandex.com','yandex.ua','yandex.kz','yandex.by','yandex.uz',
    'ya.ru','rambler.ru',
    -- AOL
    'aol.com','aim.com',
    -- Zoho / GMX / Web.de / T-Online
    'zoho.com','zohomail.com',
    'gmx.com','gmx.de','gmx.net','gmx.at','gmx.ch',
    'web.de','t-online.de',
    -- Naver / Daum
    'naver.com','hanmail.net','daum.net',
    -- China
    'qq.com','163.com','126.com','yeah.net','sina.com','sohu.com',
    'foxmail.com','aliyun.com',
    -- India
    'rediffmail.com',
    -- France
    'laposte.net','orange.fr','sfr.fr','free.fr','wanadoo.fr',
    -- Italy
    'libero.it','virgilio.it','tin.it','alice.it','tiscali.it',
    -- Germany
    'freenet.de','arcor.de','online.de','posteo.de','mailbox.org',
    -- UK
    'btinternet.com','sky.com','talktalk.net','virginmedia.com',
    -- Spain / Portugal
    'telefonica.net','terra.es','sapo.pt','iol.pt',
    -- Brazil
    'bol.com.br','uol.com.br','terra.com.br','ig.com.br','globo.com',
    -- Japan
    'docomo.ne.jp','ezweb.ne.jp','softbank.ne.jp','i.softbank.jp',
    -- Turkey
    'mynet.com','turk.net','superonline.com',
    -- Middle East
    'emirates.net.ae','etisalat.ae',
    -- Poland
    'wp.pl','onet.pl','interia.pl','o2.pl','poczta.fm',
    -- Czech / Slovakia
    'seznam.cz','centrum.cz','atlas.sk','azet.sk',
    -- Scandinavia
    'telia.com','tele2.se','bredband.net',
    -- NL / BE
    'ziggo.nl','kpnmail.nl','hetnet.nl','telenet.be','skynet.be','proximus.be',
    -- CH
    'bluewin.ch','sunrise.ch',
    -- AT
    'a1.net','chello.at','aon.at',
    -- SEA
    'globomail.com','singnet.com.sg','starhub.com',
    -- Privacy-focused
    'protonmail.com','proton.me','pm.me',
    'tutanota.com','tutanota.de','tuta.io',
    'fastmail.com','fastmail.fm',
    -- US ISPs
    'comcast.net','verizon.net','att.net','sbcglobal.net',
    'cox.net','charter.net','earthlink.net','optonline.net',
    'frontier.com','windstream.net','centurylink.net',
    -- Canada
    'shaw.ca','rogers.com','bell.net','sympatico.ca','telus.net','cogeco.ca',
    -- Australia
    'bigpond.com','optusnet.com.au','tpg.com.au','iinet.net.au',
    -- New Zealand
    'xtra.co.nz',
    -- Mexico
    'prodigy.net.mx',
    -- Argentina
    'fibertel.com.ar','arnet.com.ar',
    -- Colombia
    'une.net.co',
    -- South Africa
    'telkomsa.net','mweb.co.za','webmail.co.za',
    -- Nigeria
    'naij.com',
    -- Uzbekistan
    'umail.uz','mail.uz','bk.uz','inbox.uz',
    'kun.uz','norma.uz','sarkor.uz',
    'uztelecom.uz','turonmail.uz'
  ]);
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_email_allowlist()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only validate on insert when email is set; allow null (gets backfilled later)
  IF NEW.email IS NOT NULL AND NOT public.is_allowed_email_domain(NEW.email) THEN
    RAISE EXCEPTION 'Email domain not allowed. Please use a trusted email provider.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_email_allowlist ON public.profiles;
CREATE TRIGGER trg_enforce_email_allowlist
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_email_allowlist();

-- ============================================================
-- 2. BOARD CREATION LIMIT (server-side)
-- ============================================================
CREATE OR REPLACE FUNCTION public.enforce_board_count_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  can_create boolean;
BEGIN
  -- Only count NEW boards (a given board_id may sync multiple times via UPSERT)
  IF EXISTS (
    SELECT 1 FROM public.board_cloud_data
    WHERE user_id = NEW.user_id AND board_id = NEW.board_id
  ) THEN
    RETURN NEW;
  END IF;

  SELECT public.check_usage_limit(NEW.user_id, 'boards_created') INTO can_create;
  IF NOT can_create THEN
    RAISE EXCEPTION 'Doskalar limiti tugadi. Obunangizni yangilang yoki eski doskalarni o''chiring.'
      USING ERRCODE = 'check_violation';
  END IF;

  PERFORM public.increment_usage(NEW.user_id, 'boards_created');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_board_count_limit ON public.board_cloud_data;
CREATE TRIGGER trg_enforce_board_count_limit
  BEFORE INSERT ON public.board_cloud_data
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_board_count_limit();

-- ============================================================
-- 3. NOTEBOOK CREATION LIMIT (server-side)
-- ============================================================
CREATE OR REPLACE FUNCTION public.enforce_notebook_count_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  can_create boolean;
BEGIN
  SELECT public.check_usage_limit(NEW.user_id, 'notes_created') INTO can_create;
  IF NOT can_create THEN
    RAISE EXCEPTION 'Daftarlar limiti tugadi. Obunangizni yangilang yoki eski daftarlarni o''chiring.'
      USING ERRCODE = 'check_violation';
  END IF;

  PERFORM public.increment_usage(NEW.user_id, 'notes_created');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_notebook_count_limit ON public.notebooks;
CREATE TRIGGER trg_enforce_notebook_count_limit
  BEFORE INSERT ON public.notebooks
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_notebook_count_limit();
