import { motion } from "framer-motion";
import { Shield, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSEO } from "@/hooks/useSEO";
import edupathLogo from "@/assets/edupath-logo.png";

const TELEGRAM_LINK = "https://t.me/edupath_support";
const TELEGRAM_HANDLE = "@edupath_support";

export default function PrivacyPolicyPage() {
  useSEO({
    title: "Maxfiylik siyosati — EduPath",
    description:
      "EduPath platformasi maxfiylik siyosati. Shaxsga doir ma'lumotlar to'g'risidagi O'RQ-547, GDPR, CCPA va COPPA talablariga muvofiq tayyorlangan.",
  });

  const Section = ({ num, title, children }: { num: string; title: string; children: React.ReactNode }) => (
    <section className="space-y-3">
      <h2 className="text-lg sm:text-xl font-semibold tracking-tight flex items-center gap-3">
        <span className="w-8 h-8 rounded-xl bg-primary/10 ring-1 ring-inset ring-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">
          {num}
        </span>
        {title}
      </h2>
      <div className="pl-11 space-y-3 text-foreground/75 text-sm sm:text-[15px] leading-relaxed">
        {children}
      </div>
    </section>
  );

  const TelegramBox = () => (
    <div className="flex flex-wrap gap-2 mt-2">
      <a
        href={TELEGRAM_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 px-4 py-3 hover:border-primary/40 transition-colors"
      >
        <span className="text-sm font-medium">Telegram:</span>
        <span className="text-primary font-semibold">{TELEGRAM_HANDLE}</span>
      </a>
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* Ambient glows */}
      <div className="pointer-events-none absolute inset-0">
      </div>

      {/* Sticky topbar */}
      <div className="sticky top-0 z-40 backdrop-blur-2xl bg-background/70 border-b border-border/60">
        <div className="container mx-auto px-4 max-w-4xl h-14 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-card/60 backdrop-blur-xl border border-border/60 flex items-center justify-center">
              <img src={edupathLogo} alt="EduPath" className="w-5 h-5 object-contain dark:invert" />
            </div>
            <span className="font-semibold tracking-tight">EduPath</span>
          </Link>
          <Link to="/auth?mode=signup">
            <Button variant="ghost" size="sm" className="rounded-full text-muted-foreground hover:text-foreground gap-1.5">
              <ArrowLeft className="w-4 h-4" /> Orqaga
            </Button>
          </Link>
        </div>
      </div>

      {/* Hero */}
      <div className="relative container mx-auto px-4 max-w-4xl pt-10 sm:pt-14 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-6 sm:p-8 shadow-xl shadow-primary/5"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 ring-1 ring-inset ring-primary/20 flex items-center justify-center shrink-0">
              <Shield className="h-6 w-6 text-primary" strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Maxfiylik siyosati</h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                EduPath platformasi · Oxirgi yangilanish: 2026-yil 15-noyabr · Versiya 5.0
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Content */}
      <div className="relative container mx-auto px-4 max-w-4xl pb-16">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="rounded-3xl bg-card/60 backdrop-blur-xl border border-border/60 p-6 sm:p-10 space-y-10"
        >
          {/* Intro */}
          <div className="rounded-2xl bg-primary/5 border border-primary/20 p-5 space-y-2">
            <p className="font-medium text-foreground text-sm sm:text-[15px] leading-relaxed">
              Ushbu Maxfiylik siyosati EduPath platformasi ("Platforma", "biz", "operator") sizning shaxsiy
              ma'lumotlaringizni qanday to'plashi, ishlatishi, saqlashi, uzatishi va himoya qilishini tushuntiradi.
              Hujjat O'zbekiston Respublikasining 02.07.2019-yildagi <strong>O'RQ-547-son "Shaxsga doir ma'lumotlar
              to'g'risida"gi qonuni</strong> (2021-yilgi O'RQ-666 tuzatishlari, jumladan 27<sup>1</sup>-modda
              — <em>ma'lumotlarni mahalliylashtirish</em> talabi bilan), <strong>O'RQ-792-son "Elektron tijorat
              to'g'risida"gi qonun</strong>, <strong>"Iste'molchilarning huquqlarini himoya qilish
              to'g'risida"gi qonun</strong>, <strong>"Axborotlashtirish to'g'risida"gi qonun</strong>,
              shuningdek Yevropa Ittifoqining GDPR (Reg. 2016/679), Kaliforniya CCPA/CPRA va AQShning
              COPPA qoidalariga muvofiq tayyorlangan.
            </p>
            <p className="text-xs text-muted-foreground">
              Platformadan foydalanish orqali siz ushbu siyosatga rozilik bildirasiz. Rozilik bildirmasangiz, iltimos, Platformadan foydalanmang.
            </p>
          </div>

          <Section num="1" title="Operator va aloqa">
            <p><strong>Operator:</strong> EduPath jamoasi, edupath.uz domeni egasi, O'zbekiston Respublikasi.</p>
            <p>Yagona rasmiy aloqa kanali — Telegram ({TELEGRAM_HANDLE}). Shaxsiy ma'lumotlarga oid barcha so'rovlar (kirish, tuzatish, o'chirish va h.k.) shu kanal orqali qabul qilinadi.</p>
            <TelegramBox />
            <p className="text-xs text-muted-foreground">EU/EEA foydalanuvchilari uchun ma'lumotlarni himoya qilish bo'yicha barcha so'rovlar shu kanalga yuborilishi mumkin. GDPR Art. 27 bo'yicha vakil tayinlash zaruriyati tug'ilganda foydalanuvchilar xabardor qilinadi.</p>
          </Section>

          <Section num="2" title="To'planadigan ma'lumotlar">
            <h3 className="font-semibold text-foreground">2.1. Ro'yxatdan o'tish</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>To'liq ism;</li>
              <li>Elektron pochta manzili;</li>
              <li>Parol (bcrypt orqali bir tomonlama shifrlanadi — hech kim ko'ra olmaydi).</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">2.2. Profil ma'lumotlari (ixtiyoriy)</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Yosh, mamlakat, sinf darajasi;</li>
              <li>Ta'lim sohasi va maqsadli mamlakatlar;</li>
              <li>SAT, IELTS, TOEFL, AP ballari;</li>
              <li>Qo'shimcha faoliyatlar ro'yxati va portfolio (portfolio builder faqat Scholar va Ivy obunachilari uchun);</li>
              <li>Profil rasmi (avatar).</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">2.3. Foydalanish ma'lumotlari</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>SAT, IELTS, AP, DTM tayyorgarlik darslari va progress;</li>
              <li>Mock test natijalari va samaradorlik ko'rsatkichlari;</li>
              <li>AI Maslahatchi va AI Tutor suhbat tarixi;</li>
              <li>Doska (whiteboard) ma'lumotlari va sinxronizatsiyasi;</li>
              <li>Insholar va insho tahlili natijalari;</li>
              <li>Saqlangan universitetlar, grantlar va faoliyat g'oyalari;</li>
              <li>Lug'at to'plamlari va o'qish progressi.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">2.4. Qurilma va texnik ma'lumotlar</h3>
            <div className="rounded-2xl bg-amber-500/5 border border-amber-500/20 p-4">
              <p className="font-semibold text-foreground text-sm">Suiiste'molning oldini olish maqsadida:</p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li><strong>Qurilma barmoq izi</strong> — anonim identifikator;</li>
                <li><strong>IP manzil</strong> — tarmoq manzili (taxminiy geolokatsiya);</li>
                <li><strong>User Agent</strong> — brauzer turi va versiyasi.</li>
              </ul>
            </div>

            <h3 className="font-semibold text-foreground mt-4">2.5. To'lov ma'lumotlari</h3>
            <p>To'lovlar promokod tizimi orqali amalga oshiriladi. Biz <strong>bank kartalari yoki to'lov ma'lumotlarini saqlamaymiz</strong>. Kelajakda joriy etiladigan to'lov provayderlari (Payme, Click, Uzcard, Humo, Visa, Mastercard) o'z maxfiylik siyosatlariga ega bo'ladi.</p>
          </Section>

          <Section num="3" title="Qayta ishlashning huquqiy asoslari (GDPR Art. 6)">
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Shartnoma ijrosi (Art. 6(1)(b)):</strong> hisob yaratish, tayyorgarlik xizmatlarini taqdim etish, obuna boshqaruvi.</li>
              <li><strong>Qonuniy manfaat (Art. 6(1)(f)):</strong> suiiste'molning oldini olish, xavfsizlik, platformani takomillashtirish.</li>
              <li><strong>Rozilik (Art. 6(1)(a)):</strong> AI tahlillari uchun profil ma'lumotlarini ishlatish, ixtiyoriy email-xabarnomalar. Roziligingizni istalgan vaqtda qaytarib olishingiz mumkin.</li>
              <li><strong>Qonuniy talab (Art. 6(1)(c)):</strong> O'zbekiston Respublikasi yoki sizning yurisdiksiyangiz qonunlari talab qilgan hollarda.</li>
            </ul>
          </Section>

          <Section num="4" title="Ma'lumotlardan foydalanish maqsadlari">
            <div className="space-y-1 rounded-2xl bg-muted/30 p-4">
              {[
                ["Hisobni yaratish va boshqarish", "Ism, email, parol"],
                ["AI tavsiyalarini shaxsiylashtirish", "Profil, test ballari, faoliyatlar"],
                ["Tayyorgarlik jarayonini kuzatish", "SAT/IELTS/AP/DTM darslari, test natijalari"],
                ["Doska ma'lumotlarini sinxronizatsiya", "Doska kontenti, widgetlar"],
                ["Insho tahlili", "Insho matni, AI natijasi"],
                ["Suiiste'molning oldini olish", "Qurilma barmoq izi, IP"],
                ["Platformani takomillashtirish", "Anonim foydalanish statistikasi"],
              ].map(([purpose, data]) => (
                <div key={purpose} className="flex flex-col sm:flex-row gap-1 sm:gap-3 py-2 border-b border-border/30 last:border-0">
                  <span className="font-semibold text-foreground sm:min-w-[220px] shrink-0 text-sm">{purpose}</span>
                  <span className="text-sm text-muted-foreground">{data}</span>
                </div>
              ))}
            </div>
            <p className="font-semibold text-foreground mt-4">
              Biz ma'lumotlaringizni reklama yoki marketing maqsadlarida sotmaymiz va uchinchi tomonlarga bermaymiz.
              Shuningdek, biz <strong>avtomatlashtirilgan profillash</strong> (GDPR Art. 22) orqali siz uchun huquqiy
              oqibatlarga ega qarorlar qabul qilmaymiz.
            </p>
          </Section>

          <Section num="5" title="AI xizmatlarida ma'lumotlardan foydalanish">
            <p>Platformadagi AI funksiyalari (AI Maslahatchi, AI Tutor, Insho tahlili, Doska AI yordamchisi) dan foydalanganingizda:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Profil ma'lumotlaringiz va so'rovingiz AI gateway orqali AI modeliga yuboriladi;</li>
              <li>Hozirda biz Google (Gemini) va OpenAI (GPT) modellari bilan ishonchli AI gateway orqali ishlaymiz. Ushbu provayderlar so'rovlaringizni o'z modellarini o'rgatishda ishlatmaslikka kelishishgan;</li>
              <li>AI suhbat tarixi faqat siz uchun ko'rinadi (Row Level Security bilan himoyalangan);</li>
              <li>Barcha AI so'rovlar oylik limit bilan cheklanadi (Free: 3, Premium: 50, Elite: 100).</li>
            </ul>
            <div className="rounded-2xl bg-muted/40 border border-border/60 p-4 mt-2">
              <p className="text-xs">
                <strong>EU AI Act:</strong> Platforma "umumiy maqsadli AI tizim" kategoriyasiga kiradi va <strong>yuqori xavfli</strong>
                deb tasniflanmaydi. AI tavsiyalari faqat ma'lumot berish maqsadida taqdim etiladi va professional maslahat o'rnini bosmaydi.
              </p>
            </div>
          </Section>

          <Section num="6" title="Ma'lumotlarni mahalliylashtirish va xalqaro uzatish (O'RQ-547 27¹-modda)">
            <p>
              O'zbekiston Respublikasining "Shaxsga doir ma'lumotlar to'g'risida"gi qonuni 27<sup>1</sup>-moddasiga
              muvofiq, O'zbekiston Respublikasi fuqarolarining shaxsga doir ma'lumotlari <strong>O'zbekiston
              Respublikasi hududida joylashgan texnik vositalar yordamida qayta ishlanishi</strong> shart
              (birlamchi yig'ish, tizimlashtirish va saqlash).
            </p>

            <h3 className="font-semibold text-foreground mt-4">6.1. Bizning yondashuvimiz</h3>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                Platforma <strong>Davlat Personallashtirish Markazi</strong> huzuridagi <strong>Shaxsga doir
                ma'lumotlar bazalari Davlat Reestriga</strong> ro'yxatga olinish jarayonidadir. Ro'yxat raqami olingandan
                so'ng ushbu bo'limda e'lon qilinadi.
              </li>
              <li>
                Ma'lumotlaringizning <strong>birlamchi nusxasi</strong> (asosiy identifikatsion yozuvlar: ism, email,
                parol xeshi, profil) O'zbekiston hududidagi serverlarga replikatsiya qilinishi rejalashtirilgan.
              </li>
              <li>
                Texnik infratuzilma (bulutli hosting, AI gateway, CDN) sababli <strong>ba'zi qayta ishlash
                operatsiyalari</strong> O'zbekiston tashqarisidagi serverlarda (asosan Yevropa Ittifoqi va AQSh)
                amalga oshiriladi.
              </li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">6.2. Xalqaro uzatishga aniq roziligingiz</h3>
            <div className="rounded-2xl bg-amber-500/5 border border-amber-500/30 p-4 space-y-2">
              <p className="text-sm">
                Ro'yxatdan o'tish paytida "Shartlar va Maxfiylik siyosatiga roziman" belgisini qo'yish orqali
                siz O'RQ-547 16- va 27<sup>1</sup>-moddalariga muvofiq quyidagilarga <strong>aniq va yozma
                shakldagi rozilik</strong> bildirasiz:
              </p>
              <ul className="list-disc pl-6 space-y-1 text-sm">
                <li>Shaxsga doir ma'lumotlaringizning O'zbekiston Respublikasi hududidan tashqariga (jumladan
                    Yevropa Ittifoqi va AQSh yurisdiksiyalariga) uzatilishi va ushbu hududlarda qayta ishlanishiga;</li>
                <li>Ma'lumotlaringizning bulutli xizmat provayderlari va AI gateway provayderlariga
                    (Google, OpenAI) DPA (Data Processing Agreement) asosida uzatilishiga;</li>
                <li>Xorijiy davlatlardagi ma'lumotlarni himoya qilish darajasi O'zbekiston darajasidan farq
                    qilishi mumkinligini tushunganingizga.</li>
              </ul>
              <p className="text-xs text-muted-foreground">
                Roziligingizni istalgan vaqtda Telegram orqali ({TELEGRAM_HANDLE}) qaytarib olishingiz mumkin;
                bunda hisobingiz o'chiriladi va ma'lumotlaringiz 30 kun ichida yo'q qilinadi.
              </p>
            </div>

            <h3 className="font-semibold text-foreground mt-4">6.3. EU/EEA foydalanuvchilari</h3>
            <p>
              GDPR Art. 46 bo'yicha uzatish <strong>Standart Shartnoma Qoidalari (SCCs)</strong> asosida amalga
              oshiriladi. Barcha provayderlar GDPR va/yoki SOC 2 sertifikatlariga ega bo'lishi shart qilinadi.
            </p>
          </Section>

          <Section num="7" title="Ma'lumotlarni almashish">
            <div className="rounded-2xl bg-rose-500/5 border border-rose-500/20 p-4">
              <p className="font-semibold text-foreground text-sm">
                Biz shaxsiy ma'lumotlaringizni <strong>sotmaymiz, ijaraga bermaymiz, almashmaymiz</strong> yoki tijorat maqsadida uchinchi tomonlarga bermaymiz. Bu CCPA/CPRA bo'yicha "Do Not Sell" majburiyatini ham qamrab oladi.
              </p>
            </div>
            <p className="mt-3">Ma'lumotlar faqat quyidagi hollarda almashilishi mumkin:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Texnik xizmat ko'rsatuvchilar (data processors):</strong> bulutli hosting va ma'lumotlar bazasi (Supabase), AI gateway provayderlari (Google, OpenAI). DPA shartnomalari asosida.</li>
              <li><strong>Qonuniy talab:</strong> O'zbekiston yoki tegishli yurisdiksiya qonunchiligi yoki sud qarori talab qilgan hollarda.</li>
              <li><strong>Biznes uzatish:</strong> kompaniya birlashishi yoki sotilishi sodir bo'lsa, foydalanuvchilarga oldindan xabar beriladi.</li>
            </ul>
          </Section>

          <Section num="8" title="Ma'lumotlarni saqlash va xavfsizlik">
            <h3 className="font-semibold text-foreground">8.1. Xavfsizlik choralari</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Parollar bcrypt bilan bir tomonlama shifrlangan;</li>
              <li>Barcha ma'lumotlar HTTPS (TLS 1.3) orqali shifrlangan;</li>
              <li>Row Level Security (RLS) — har bir foydalanuvchi faqat o'z ma'lumotlarini ko'radi;</li>
              <li>Email tasdiqlash: 60 soniya kutish, soatiga 3 ta cheklov;</li>
              <li>Oqib chiqqan parollarni aniqlash (HIBP) tekshiruvi faol;</li>
              <li>AI so'rovlarda rate limit va kvotalar.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">8.2. Ma'lumotlar buzilishi haqida xabar</h3>
            <p>
              Ma'lumotlar buzilishi (data breach) aniqlangan taqdirda, biz O'RQ-547 ga muvofiq <strong>10 kun ichida</strong>
              vakolatli organga va GDPR Art. 33 ga muvofiq <strong>72 soat ichida</strong> EU nazorat organi va
              ta'sirlangan foydalanuvchilarga xabar beramiz.
            </p>

            <h3 className="font-semibold text-foreground mt-4">8.3. Kafolat cheklovi</h3>
            <p>Hech qanday tizim 100% xavfsiz emas. Biz oqilona texnik va tashkiliy choralarni qo'llaymiz.</p>
          </Section>

          <Section num="9" title="Saqlash muddati">
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Hisob ma'lumotlari:</strong> hisob faol bo'lgan butun muddat;</li>
              <li><strong>Tayyorgarlik progressi va doska:</strong> hisob faol bo'lgan muddat;</li>
              <li><strong>Qurilma identifikatsiyasi (suiiste'molga qarshi):</strong> 24 oy;</li>
              <li><strong>Anonim statistika:</strong> cheksiz;</li>
              <li><strong>Soliq/buxgalteriya yozuvlari (to'lov):</strong> qonun talabi bo'yicha 5 yil.</li>
            </ul>
            <p className="mt-2">
              Hisob o'chirilganda barcha shaxsiy ma'lumotlar <strong>30 kun ichida</strong> serverlardan o'chiriladi
              (qonun talab qiladigan minimal yozuvlar bundan mustasno).
            </p>
          </Section>

          <Section num="10" title="Sizning huquqlaringiz">
            <p>O'RQ-547, GDPR (EU) va CCPA/CPRA (Kaliforniya) bo'yicha sizda quyidagi huquqlar mavjud:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Kirish (Art. 15 GDPR):</strong> qanday ma'lumotlaringiz saqlanayotganini bilish;</li>
              <li><strong>Tuzatish (Art. 16):</strong> noto'g'ri ma'lumotlarni o'zgartirish;</li>
              <li><strong>O'chirish / "unutilish huquqi" (Art. 17):</strong> hisob va ma'lumotlarning o'chirilishini so'rash;</li>
              <li><strong>Cheklash (Art. 18):</strong> ma'lumotlarni qayta ishlashni cheklash;</li>
              <li><strong>Portativlik (Art. 20):</strong> ma'lumotlaringizni mashina tomonidan o'qiladigan formatda olish;</li>
              <li><strong>E'tiroz (Art. 21):</strong> ma'lum maqsadlarda ishlatilishiga e'tiroz bildirish;</li>
              <li><strong>Roziligini qaytarib olish (Art. 7):</strong> istalgan vaqtda;</li>
              <li><strong>CCPA huquqlari:</strong> "Right to Know", "Right to Delete", "Right to Opt-Out of Sale" (biz sotmaymiz);</li>
              <li><strong>Shikoyat:</strong> O'zbekiston Personal Ma'lumotlarni Himoya Qilish bo'yicha vakolatli organi yoki EU nazorat organiga shikoyat qilish.</li>
            </ul>
            <p>So'rovlarga <strong>15 ish kuni</strong> (UZ) yoki <strong>30 kalendar kuni</strong> (GDPR/CCPA) ichida bepul javob beramiz. Barcha so'rovlar Telegram orqali ({TELEGRAM_HANDLE}) qabul qilinadi.</p>
          </Section>

          <Section num="11" title="Cookie va mahalliy saqlash">
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Zaruriy:</strong> autentifikatsiya tokenlari, sessiya holati. Rozilik talab qilinmaydi.</li>
              <li><strong>Funksional (localStorage):</strong> mavzu sozlamalari, til afzalliklari, doska keshi.</li>
              <li><strong>IndexedDB:</strong> doska chizmalari va widgetlar (oflayn ishlash).</li>
            </ul>
            <p className="font-semibold text-foreground">
              Reklama, kuzatish yoki uchinchi tomon analitik cookie-laridan foydalanmaymiz.
            </p>
          </Section>

          <Section num="12" title="Voyaga yetmaganlar (COPPA + UZ)">
            <div className="rounded-2xl bg-rose-500/5 border border-rose-500/20 p-4">
              <p className="font-semibold text-foreground text-sm">Yosh chegarasi:</p>
              <ul className="list-disc pl-6 space-y-1 mt-2 text-sm">
                <li><strong>13 yoshdan kichik</strong> bolalar Platformadan foydalanishi <strong>qat'iyan taqiqlanadi</strong> (COPPA talabi). Bunday hisoblar darhol o'chiriladi.</li>
                <li><strong>13–17 yosh</strong> foydalanuvchilar ota-onasi yoki qonuniy vasiysi roziligi bilan foydalanishi mumkin.</li>
                <li>EU foydalanuvchilari uchun (GDPR Art. 8) — minimal yosh <strong>16</strong> (a'zo davlat undan kichik belgilamagan bo'lsa).</li>
              </ul>
            </div>
            <p>
              Biz bilmasdan voyaga yetmagan ma'lumotini to'plagan bo'lsak, ota-ona/vasiy Telegram orqali ({TELEGRAM_HANDLE}) murojaat qilishi mumkin va biz darhol o'chiramiz.
            </p>
          </Section>

          <Section num="13" title="Foydalanuvchi yaratgan kontent">
            <p>Doska, insho, AI suhbat, portfolio va boshqa foydalanuvchi kontenti uchun:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Foydalanuvchi yaratgan kontent uchun <strong>to'liq javobgar</strong>;</li>
              <li>Mualliflik huquqini buzuvchi kontent uchun DMCA tartibida shikoyat qilish mumkin;</li>
              <li>Noqonuniy kontent aniqlansa, hisob to'xtatiladi.</li>
            </ul>
          </Section>

          <Section num="14" title="Siyosatni o'zgartirish">
            <p>
              Biz ushbu siyosatni yangilash huquqiga egamiz. <strong>Muhim o'zgarishlar</strong> (yangi maqsadlar, yangi qabul qiluvchilar, huquqlar o'zgarishi) haqida kamida <strong>30 kun oldin</strong> Platforma orqali xabar beramiz. Versiya tarixi versiyalash orqali yuritiladi.
            </p>
          </Section>

          <Section num="15" title="Aloqa">
            <p>Ma'lumotlaringiz bilan bog'liq savollar, huquqiy so'rovlar yoki shikoyatlar uchun yagona rasmiy aloqa kanali — Telegram:</p>
            <TelegramBox />
            <p className="mt-3 text-xs text-muted-foreground">
              Javobimizdan qoniqmasangiz, O'zbekiston Personal Ma'lumotlarni Himoya Qilish bo'yicha vakolatli organi yoki o'z davlatingizdagi tegishli nazorat organiga shikoyat qilishingiz mumkin.
            </p>
          </Section>
        </motion.div>
      </div>
    </div>
  );
}
