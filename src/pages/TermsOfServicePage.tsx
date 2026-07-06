import { motion } from "framer-motion";
import { ArrowLeft, Scale } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSEO } from "@/hooks/useSEO";
import edupathLogo from "@/assets/edupath-logo.png";

const TELEGRAM_LINK = "https://t.me/edupath_support";
const TELEGRAM_HANDLE = "@edupath_support";

export default function TermsOfServicePage() {
  useSEO({
    title: "Ommaviy oferta — EduPath",
    description:
      "EduPath platformasi ommaviy ofertasi. O'zbekiston Respublikasi qonunchiligi asosida tuzilgan foydalanish shartlari, obuna rejalari va to'lov tartibi.",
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
              <Scale className="h-6 w-6 text-primary" strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                Ommaviy oferta
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                EduPath platformasi xizmatlaridan foydalanish qoidalari · Oxirgi yangilanish: 2026-yil 15-noyabr · Versiya 5.0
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
          <div className="rounded-2xl bg-primary/5 border border-primary/20 p-5 space-y-3">
            <p className="font-medium text-foreground text-sm sm:text-[15px] leading-relaxed">
              Ushbu ommaviy oferta (keyingi o'rinlarda — <strong>«Oferta»</strong>) O'zbekiston Respublikasi
              Fuqarolik kodeksining 369-moddasi 2-qismiga muvofiq EduPath jamoasi (keyingi o'rinlarda —
              <strong> «Platforma»</strong>) tomonidan EduPath veb-platformasi xizmatlaridan foydalanish niyatida
              bo'lgan cheklanmagan miqdordagi jismoniy shaxslarga qaratilgan rasmiy taklif hisoblanadi.
            </p>
            <p className="text-sm leading-relaxed">
              O'zbekiston Respublikasi Fuqarolik kodeksining 370-moddasiga muvofiq, foydalanuvchi tomonidan
              quyidagi harakatlardan birortasini bajarish ushbu Oferta shartlarini to'liq va e'tirozsiz qabul
              qilingan (aksept) deb hisoblanadi:
            </p>
            <ul className="list-disc pl-6 space-y-1 text-sm">
              <li>edupath.uz saytida ro'yxatdan o'tish va elektron pochtani tasdiqlash;</li>
              <li>Platformaning istalgan bepul yoki pullik xizmatidan foydalanishni boshlash;</li>
              <li>Premium yoki Elite obunani faollashtirish (promokod yoki to'lov orqali);</li>
              <li>Hisobga kirish va Platformaning interaktiv interfeyslari (AI Bot, Doska, mock testlar) bilan ishlash.</li>
            </ul>
            <p className="text-xs text-muted-foreground">
              Ushbu shartlarning biror qismiga rozi bo'lmasangiz, Platformadan foydalanmang va ro'yxatdan o'tmang.
            </p>
          </div>

          <Section num="1" title="Atamalar va ta'riflar">
            <p>Ushbu Ofertada ishlatilgan atamalar quyidagi ma'nolarni anglatadi:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Oferta</strong> — cheklanmagan miqdordagi jismoniy shaxslarga qaratilgan, Platformaning ko'rsatilgan shartlarda xizmatlar ko'rsatish niyatini bildiruvchi rasmiy taklif.</li>
              <li><strong>Aksept</strong> — Oferta yuborilgan shaxsning uni qabul qilish to'g'risidagi javobi (ro'yxatdan o'tish, xizmatdan foydalanish yoki to'lov amalga oshirish).</li>
              <li><strong>Platforma / EduPath</strong> — edupath.uz domenida joylashgan, sun'iy intellekt asosidagi ta'lim platformasi. Platformaning barcha intellektual mulk huquqlari operatorga tegishli.</li>
              <li><strong>Foydalanuvchi</strong> — Oferta shartlarini qabul qilgan, Platformada ro'yxatdan o'tgan va/yoki uning xizmatlaridan foydalanayotgan, yoshi <strong>13 yoshdan kichik bo'lmagan</strong> jismoniy shaxs.</li>
              <li><strong>Kontent</strong> — Platforma orqali taqdim etiladigan barcha o'quv materiallari: SAT, IELTS, AP va DTM darslari, mock testlar, video kurslar (Study Hub), lug'at to'plamlari, hikoyalar, kitoblar, AI suhbatlar va interaktiv vositalar.</li>
              <li><strong>Bepul reja (Free)</strong> — Platformaning ro'yxatdan o'tgan har qanday foydalanuvchisiga bepul taqdim etiladigan cheklangan imkoniyatlar to'plami (3-bo'limga qarang).</li>
              <li><strong>Premium obuna</strong> — pullik obuna, kengaytirilgan AI kvotasi va kontentga to'liq kirish huquqini beradi.</li>
              <li><strong>Elite obuna</strong> — eng yuqori obuna darajasi, eksklyuziv materiallar va ustuvor qo'llab-quvvatlash bilan.</li>
              <li><strong>AI Bot</strong> — AI Maslahatchi va AI Tutor xizmatlarini birlashtiruvchi atama.</li>
              <li><strong>Doska</strong> — interaktiv o'quv ish maydoni (whiteboard) va unga bog'liq widgetlar.</li>
              <li><strong>Foydalanuvchi hisobi</strong> — foydalanuvchining Platforma serverlarida saqlanadigan autentifikatsion va shaxsiy ma'lumotlari.</li>
              <li><strong>Promokod</strong> — Platforma yoki uning rasmiy hamkorlari tomonidan tarqatiladigan, obunani faollashtirish uchun ishlatiladigan kod.</li>
              <li><strong>Tomonlar</strong> — Platforma operatori va Foydalanuvchi.</li>
            </ul>
          </Section>

          <Section num="2" title="Umumiy qoidalar">
            <p><strong>2.1.</strong> Foydalanuvchi tomonidan Platformada ma'lumot taqdim etilishi yoki qandaydir harakatning amalga oshirilishi uning ushbu Ofertaga va shaxsiy ma'lumotlarni qayta ishlash shartlariga so'zsiz roziligini anglatadi.</p>
            <p><strong>2.2.</strong> Platforma Ofertaga o'zgartirishlar kiritish huquqiga ega. Muhim o'zgartirishlar Platformada e'lon qilingan kundan boshlab <strong>10 (o'n) kalendar kuni</strong> o'tgandan keyin kuchga kiradi.</p>
            <p><strong>2.3.</strong> Agar boshqacha ko'rsatilmagan bo'lsa, Ofertaning amal qilish muddati cheklanmagan.</p>
            <p><strong>2.4.</strong> Platformadagi havolalar orqali kirish mumkin bo'lgan uchinchi tomon saytlari (YouTube, Khan Academy, GeoGebra, Desmos, PhET, College Board va h.k.) uchun Platforma javobgarlikni zimmasiga olmaydi.</p>
            <p><strong>2.5.</strong> Foydalanuvchi quyidagi qoidalarga rioya qilishi shart:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>ruxsatsiz tijorat xabarlari (spam) yubormaslik;</li>
              <li>viruslar yoki zararli kodlarni yuklamaslik;</li>
              <li>boshqa foydalanuvchilarning login va parollarini olishga urinmaslik;</li>
              <li>boshqa foydalanuvchilarni tahdid qilmaslik, qo'rqitmaslik yoki haqorat qilmaslik;</li>
              <li>dushmanchilik, pornografiya, zo'ravonlik, ekstremistik materiallar joylashtirmaslik;</li>
              <li>yolg'on ma'lumot joylashtirmaslik yoki boshqa shaxs nomidan harakat qilmaslik;</li>
              <li>mualliflik huquqi va turdosh huquqlarga rioya qilish;</li>
              <li>O'zbekiston Respublikasi qonun hujjatlarini buzmaslik.</li>
            </ul>
            <p><strong>2.6.</strong> Ushbu qoidalarni buzgan Foydalanuvchi oqibatlar uchun shaxsan javobgar bo'ladi va hisobi cheklanishi yoki o'chirilishi mumkin.</p>
          </Section>

          <Section num="3" title="Oferta predmeti va obuna rejalari">
            <p><strong>3.1.</strong> Platforma Foydalanuvchiga uchta reja taklif etadi: <strong>Bepul (Free)</strong>, <strong>Premium</strong> va <strong>Elite</strong>.</p>

            <h3 className="font-semibold text-foreground mt-4">3.2. Bepul reja (Free) — to'lovsiz taqdim etiladi:</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>AI Bot (Maslahatchi va Tutor)</strong> — oyiga 3 ta so'rov (umumiy hovuz).</li>
              <li><strong>Doska</strong> — faqat <strong>Scholar</strong> va <strong>Ivy</strong> obunalari uchun. Bepul rejada doska ochilmaydi (demo va oldindan ko'rish mavjud).</li>
              <li><strong>SAT mock testlar</strong> — cheklovsiz kirish (tan olingan testlar).</li>
              <li><strong>IELTS mashqlari</strong> — cheklangan to'plam.</li>
              <li><strong>AP/DTM darslari</strong> — boshlang'ich modullar.</li>
              <li><strong>Lug'at, hikoyalar, kitoblar</strong> — asosiy kollektsiya.</li>
              <li><strong>Universitet va grant ma'lumotlar bazasi</strong> — to'liq kirish, qidiruv.</li>
              <li><strong>Insho tahlili</strong> — oyiga AI kvotasi doirasida.</li>
              <li><strong>Profil</strong> — to'liq. <em>Portfolio builder faqat Scholar va Ivy obunalari uchun ochiq.</em></li>
              <li><strong>Referral bonusi</strong> — har bir tasdiqlangan taklif uchun +10 lug'at so'zi va +1 jild yaratish (har bonus 30 kun amal qiladi).</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">3.3. Premium obuna — 50 000 (ellik ming) so'm/oy:</h3>
            <p>Bepul rejadagi barcha imkoniyatlar saqlanib, qo'shimcha ravishda quyidagilar taqdim etiladi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>AI Bot</strong> — oyiga 50 ta so'rov (umumiy hovuz).</li>
              <li><strong>Doska</strong> — oyiga <strong>30 ta</strong> doska yaratish, barcha widgetlar (PDF, PPTX, Wiki, PhET, Periodic Table, Symbolab va boshqalar).</li>
              <li><strong>To'liq IELTS Cambridge to'plami</strong> (10–19-kitoblar) — Reading, Listening, Writing, Speaking.</li>
              <li><strong>Kengaytirilgan SAT/AP/DTM kontenti</strong> — barcha mavzular va tushuntirishlar.</li>
              <li><strong>Insho tahlili</strong> — kengaytirilgan kvota va batafsil fikr-mulohaza.</li>
              <li><strong>Study Hub video kurslari</strong> — to'liq kirish.</li>
              <li><strong>Streak himoyasi</strong> va prioritet kontent yangilanishlari.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">3.4. Elite obuna — 85 000 (sakson besh ming) so'm/oy:</h3>
            <p>Premium rejadagi barcha imkoniyatlar saqlanib, qo'shimcha ravishda:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>AI Bot</strong> — oyiga 100 ta so'rov.</li>
              <li><strong>Doska</strong> — oyiga <strong>70 ta</strong> doska yaratish, barcha widgetlar.</li>
              <li><strong>Eksklyuziv materiallar</strong> — yopiq kontent va ilg'or mock testlar.</li>
              <li><strong>Ustuvor qo'llab-quvvatlash</strong> — Telegram orqali tezkor javob.</li>
              <li><strong>Eksklyuziv ilova ikonkalari</strong> va profil sozlamalari.</li>
            </ul>

            <p className="mt-3"><strong>3.5.</strong> Foydalanuvchi bir hisob orqali bir vaqtning o'zida <strong>2 (ikki) tagacha qurilmadan</strong> Platforma xizmatidan foydalanishi mumkin.</p>
            <p><strong>3.6.</strong> Platforma kontentini ruxsatsiz nusxalash, screenshot yoki ekran yozuvi orqali ommaviy yozib olish va tarqatish, uchinchi shaxslarga sotish <strong>qat'iyan man etiladi</strong>. Buzilganlik aniqlansa, hisob to'xtatiladi va qonuniy javobgarlik ko'riladi.</p>
            <p><strong>3.7.</strong> Platformadagi kontent va funksiyalar oldindan ogohlantirishsiz yangilanishi, ko'payishi yoki o'zgarishi mumkin.</p>
            <p><strong>3.8.</strong> Platforma istalgan vaqtda Premium yoki Elite rejalariga yangi imkoniyatlar qo'shish, Bepul rejadagi cheklovlarni o'zgartirish huquqiga ega. Yangi funksiyalar qo'shilganda, ular avval pullik rejalarga kiritiladi. <strong>Amaldagi obuna muddati tugaguncha mavjud narx va imkoniyatlar saqlanib qoladi.</strong></p>
            <p><strong>3.9.</strong> Hozirda Platforma asosan SAT, IELTS, AP, DTM va AI tutorlik xizmatlariga yo'naltirilgan. Platforma kelajakda boshqa tillar yoki imtihonlar (TOEFL, GRE va h.k.) uchun xizmatlarini kengaytirish huquqini o'zida saqlab qoladi.</p>
          </Section>

          <Section num="4" title="Tomonlarning huquq va majburiyatlari">
            <h3 className="font-semibold text-foreground">4.1. Platformaning huquqlari:</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Ofertaga o'zgartirishlar kiritish;</li>
              <li>Oferta shartlarini buzgan Foydalanuvchiga nisbatan xizmatni ogohlantirishsiz to'xtatish yoki bekor qilish;</li>
              <li>Platforma kontenti, funksiyalari va kelajakdagi narxlarini bir tomonlama o'zgartirish;</li>
              <li>Suiiste'mol va firibgarlik holatlarini tekshirish hamda hisoblarni bloklash.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">4.2. Platformaning majburiyatlari:</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Premium yoki Elite obuna uchun to'lov tasdiqlangan paytdan boshlab <strong>24 soat ichida</strong> tegishli imkoniyatlarni faollashtirish;</li>
              <li>Foydalanuvchining login, parol, elektron pochta va boshqa shaxsiy ma'lumotlarini uchinchi shaxslarga oshkor qilmaslik;</li>
              <li>Foydalanuvchining o'rganish jarayoni ma'lumotlarini (progress, streak, yutuqlar, doska) saqlash va kirish imkoniyatini ta'minlash;</li>
              <li>Texnik nosozliklarni iloji boricha qisqa muddatda bartaraf etish.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">4.3. Foydalanuvchining huquqlari:</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Platformada ro'yxatdan o'tish va Bepul rejaning imkoniyatlaridan foydalanish;</li>
              <li>Premium yoki Elite obuna sotib olish va tegishli kengaytirilgan imkoniyatlardan foydalanish;</li>
              <li>Avtomatik uzaytirishni (joriy etilganida) istalgan vaqtda bekor qilish;</li>
              <li>Telegram orqali ({TELEGRAM_HANDLE}) savol, taklif yoki shikoyat yuborish;</li>
              <li>Istalgan vaqtda hisobini va shaxsiy ma'lumotlarini o'chirishni so'rash.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">4.4. Foydalanuvchining majburiyatlari:</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Ro'yxatdan o'tish tartibiga rioya qilish va to'g'ri ma'lumotlar kiritish;</li>
              <li>To'lovlarni o'z vaqtida amalga oshirish;</li>
              <li>Login, parol va boshqa maxfiy ma'lumotlarning maxfiyligini ta'minlash;</li>
              <li><strong>13 yoshdan katta</strong> ekanligini tasdiqlash; 13–17 yosh bo'lsa — ota-ona/vasiy roziligini olish.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">4.5. Voyaga yetmagan foydalanuvchilar (yosh cheklovlari):</h3>
            <div className="rounded-2xl bg-amber-500/5 border border-amber-500/30 p-4 space-y-2 text-sm">
              <p>O'zbekiston Respublikasi Fuqarolik kodeksi 27-moddasi, "Bola huquqlarining kafolatlari to'g'risida"gi qonun, shuningdek COPPA (AQSh) va GDPR-K (Yevropa Ittifoqi) talablariga muvofiq:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>13 yoshdan kichik</strong> shaxslar uchun Platformadan foydalanish <strong>qat'iyan taqiqlanadi</strong>. Bunday hisoblar aniqlangan zahoti o'chiriladi va shaxsiy ma'lumotlar 30 kun ichida yo'q qilinadi.</li>
                <li><strong>13 yoshdan 17 yoshgacha</strong> bo'lgan voyaga yetmagan foydalanuvchilar Platformadan faqat <strong>ota-ona yoki qonuniy vasiyning roziligi bilan</strong> foydalanishlari mumkin. Ro'yxatdan o'tish paytida ushbu rozilik <strong>elektron tasdiqlash (checkbox)</strong> orqali rasmiylashtiriladi.</li>
                <li>Ota-ona/vasiy istalgan vaqtda Telegram orqali ({TELEGRAM_HANDLE}) farzandining hisobini o'chirishni va shaxsiy ma'lumotlarini olib tashlashni so'rashi mumkin. Bunday so'rov <strong>14 kun ichida</strong> bajariladi.</li>
                <li>Voyaga yetmagan foydalanuvchilar uchun pullik obuna xaridi faqat ota-ona/vasiyning roziligi bilan amalga oshiriladi. Roziliksiz amalga oshirilgan to'lov so'ralganda to'liq qaytariladi.</li>
                <li>Platforma voyaga yetmaganlardan ortiqcha shaxsiy ma'lumot to'plamaydi (ism, email, o'rganish progressi va doska kontentidan tashqari) va ularning ma'lumotlarini reklama maqsadlarida ishlatmaydi.</li>
                <li>Agar siz ota-ona bo'lsangiz va farzandingiz Platformadan ruxsatsiz foydalanayotganini sezsangiz, darhol {TELEGRAM_HANDLE} orqali murojaat qiling.</li>
              </ul>
            </div>

            <h3 className="font-semibold text-foreground mt-4">4.6. Foydalanuvchiga taqiqlanadi:</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Platforma kontentini (darslar, AI suhbatlar, mock testlar, video va audio materiallar) uchinchi shaxslarga tarqatish yoki sotish;</li>
              <li>Screenshot, ekran yozuvi yoki boshqa usullar bilan kontentni ommaviy yozib olib tarqatish;</li>
              <li>Kontentni tijorat maqsadlarida foydalanish yoki qayta sotish;</li>
              <li>Platforma kodini teskari muhandislik qilish (reverse engineering);</li>
              <li>DRM yoki boshqa himoya vositalarini buzish;</li>
              <li>Avtomatlashtirilgan dasturlar (bot, skript, scraper) yordamida ma'lumotlarni yig'ish;</li>
              <li>Platforma serverlari yoki dasturiy ta'minoti tizimiga ruxsatsiz kirish;</li>
              <li>Bir obuna bilan 2 tadan ortiq qurilmada bir vaqtda foydalanish;</li>
              <li>VPN yoki boshqa vositalar yordamida geografik cheklovlarni chetlab o'tib firibgarlik qilish.</li>
            </ul>
          </Section>

          <Section num="5" title="To'lov shartlari va obuna tartibi">
            <p><strong>5.1. EduPath obuna tariflari:</strong></p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Premium</strong> — 50 000 (ellik ming) so'm/oy.</li>
              <li><strong>Elite</strong> — 85 000 (sakson besh ming) so'm/oy.</li>
            </ul>
            <p><strong>5.2.</strong> Narxlar O'zbekiston so'mida (UZS) ko'rsatiladi. Xorijiy foydalanuvchilar uchun to'lov ekvivalent valyutada amalga oshirilishi mumkin.</p>
            <p><strong>5.3.</strong> Hozirda obunalar <strong>promokod tizimi</strong> orqali faollashtiriladi. Promokodlar Platformaning rasmiy Telegram kanali ({TELEGRAM_HANDLE}) yoki rasmiy hamkorlardan sotib olinadi. Kelajakda Payme, Click, Uzcard, Humo, Visa, Mastercard orqali bevosita to'lovlar joriy etilishi mumkin.</p>
            <p><strong>5.4.</strong> Platforma narxlarni bir tomonlama o'zgartirish huquqiga ega. Narx o'zgarishi allaqachon to'lab bo'lingan obunalarga taalluqli emas — ular muddati tugaguncha eski narxda davom etadi. Mavjud obuna egalari uchun narx oshishi haqida kamida <strong>30 kun oldin</strong> xabar beriladi.</p>
            <p><strong>5.5.</strong> Premium yoki Elite obuna to'lov muvaffaqiyatli amalga oshirilgan yoki promokod faollashtirilgandan so'ng <strong>darhol</strong> faollashadi.</p>

            <h3 className="font-semibold text-foreground mt-4">5.6. Pul qaytarish siyosati (Iste'molchi huquqlari to'g'risidagi qonunga muvofiq):</h3>
            <div className="rounded-2xl bg-muted/30 border border-border/60 p-4">
              <ul className="list-disc pl-6 space-y-1 text-sm">
                <li><strong>14 kunlik pul qaytarish:</strong> agar obuna sotib olingandan keyin Premium funksiyalardan jiddiy foydalanmagan bo'lsangiz (AI so'rovlari soni 5 dan kam, Doska faollashtirilmagan) — to'liq pul qaytariladi.</li>
                <li><strong>Texnik nosozlik:</strong> Platforma uzilishi 48 soatdan ortiq davom etsa, foydalanilmagan davr uchun mutanosib qaytarish.</li>
                <li><strong>Foydalanilgan muddat uchun:</strong> qisman foydalanilgan obuna uchun pul qaytarilmaydi.</li>
                <li>Pul qaytarish so'rovlari Telegram orqali ({TELEGRAM_HANDLE}) yuboriladi va <strong>10 ish kuni</strong> ichida ko'rib chiqiladi.</li>
              </ul>
            </div>

            <p className="mt-3"><strong>5.7.</strong> Pro obunani sotib olish maqsadida shaxsiy hisobga o'tkazilgan ammo xariddan so'ng ortib qolgan mablag'lar (agar mavjud bo'lsa) Platforma ichidagi boshqa xizmatlar yoki keyingi obuna davri uchun sarflanishi mumkin.</p>
            <p><strong>5.8.</strong> Avtomatik uzaytirish funksiyasi joriy etilganida, Foydalanuvchi to'lov vositasini tanlashda mablag'larning avtomatik yechib olinishi va uni bekor qilish imkoniyati haqida ogohlantiriladi. Foydalanuvchi avtomatik uzaytirishni profil sozlamalarida istalgan vaqtda bekor qilishi mumkin.</p>
          </Section>

          <Section num="6" title="Tomonlarning javobgarligi">
            <p><strong>6.1.</strong> Foydalanuvchi Platformadan foydalanish bilan bog'liq xavflarni o'z zimmasiga oladi.</p>
            <p><strong>6.2.</strong> Foydalanuvchi quyidagilar uchun shaxsan javobgar:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>uchinchi shaxslar tomonidan login va parolning ishlatilishi;</li>
              <li>elektron pochta orqali yuborilgan ma'lumotlardan uchinchi shaxslarning foydalanishi;</li>
              <li>kontentni ruxsatsiz tarqatish;</li>
              <li>har qanday qonun buzilishi.</li>
            </ul>
            <p><strong>6.3.</strong> Platforma quyidagilar uchun javobgarlikni zimmasiga olmaydi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>internet xizmatining sifati;</li>
              <li>uchinchi shaxslar tomonidan login-parolning ishlatilishi;</li>
              <li>foydalanuvchi qurilmasi yoki dasturiy ta'minoti nosozliklari;</li>
              <li>uchinchi tomon xizmatlarining (YouTube, AI provayderlari, embed servislari) majburiyatlarini bajarmasligi;</li>
              <li>Doska ma'lumotlarining texnik sabablar tufayli yo'qolishi;</li>
              <li>AI tavsiyalariga asoslangan qarorlarning oqibatlari (universitetga qabul qilinmaslik, grant olinmaslik, imtihon balli va h.k.).</li>
            </ul>
            <p><strong>6.4.</strong> Platforma <strong>"qanday bo'lsa shundayligicha"</strong> (AS IS) va <strong>"mavjud bo'lgancha"</strong> (AS AVAILABLE) asosida taqdim etiladi. Aniq maqsadga mos kelishi yoki uzluksiz ishlashi kafolat berilmaydi.</p>
            <p><strong>6.5.</strong> Agar Foydalanuvchi qurilmasi texnik jihatdan soz bo'lishiga qaramay Platformadan foydalanmasa, Platforma javobgar bo'lmaydi va to'lov qaytarilmaydi.</p>
            <p><strong>6.6.</strong> Qonun ruxsat bergan darajada, Platformaning umumiy moliyaviy javobgarligi har qanday holatda <strong>so'nggi 12 oy ichida sizdan olingan summadan oshmaydi</strong>.</p>
            <p><strong>6.7.</strong> Qonun talablariga, shu jumladan intellektual mulk huquqlarini himoya qilish qoidalariga rioya qilmaslik fuqaroviy, ma'muriy va jinoiy javobgarlikka olib keladi.</p>

            <div className="rounded-2xl bg-rose-500/5 border border-rose-500/30 p-4 mt-4">
              <p className="font-semibold text-rose-600 dark:text-rose-400 text-sm uppercase tracking-wide mb-2">Muhim huquqiy ogohlantirish:</p>
              <ul className="list-disc pl-6 space-y-1 text-sm">
                <li>EduPath hech qanday universitet, ta'lim muassasasi yoki davlat organi bilan rasmiy aloqador emas.</li>
                <li><strong>SAT®</strong> va <strong>AP®</strong> — College Board ning ro'yxatdan o'tgan savdo belgilari. EduPath College Board bilan aloqador emas va u tomonidan tasdiqlanmagan.</li>
                <li><strong>IELTS</strong> — British Council, IDP va Cambridge English ga tegishli savdo belgisi.</li>
                <li><strong>TOEFL®</strong> — ETS ning savdo belgisi.</li>
                <li>Platforma universitetga qabul, grant, viza yoki akademik natijani <strong>kafolatlamaydi</strong>.</li>
                <li>Barcha materiallar faqat ta'lim va mashq maqsadida taqdim etiladi.</li>
              </ul>
            </div>
          </Section>

          <Section num="7" title="AI xizmatlari va cheklovlari">
            <p>Platforma quyidagi sun'iy intellekt funksiyalarini taqdim etadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>AI Maslahatchi</strong> — universitet va tayyorgarlik bo'yicha suhbat;</li>
              <li><strong>AI Tutor</strong> — test savollariga tushuntirish;</li>
              <li><strong>Insho tahlili</strong> — IELTS/TOEFL yozma ish baholash;</li>
              <li><strong>Qo'shimcha faoliyat tahlili</strong>;</li>
              <li><strong>Universitet va grant tavsiyalari</strong>;</li>
              <li><strong>Doska AI yordamchisi</strong>.</li>
            </ul>
            <div className="rounded-2xl bg-amber-500/5 border border-amber-500/20 p-4 mt-3">
              <p className="font-semibold text-foreground text-sm">AI cheklovlari (EU AI Act muvofiq):</p>
              <ul className="list-disc pl-6 space-y-1 mt-2 text-sm">
                <li>AI javoblari professional yoki huquqiy maslahat o'rnini bosmaydi.</li>
                <li>AI noto'g'ri, eskirgan yoki to'liqsiz ("hallucinated") ma'lumot berishi mumkin.</li>
                <li>AI tavsiyalariga asoslangan qarorlar uchun faqat siz javobgarsiz.</li>
                <li>Barcha AI so'rovlar oylik kvota bilan cheklanadi (Free: 3, Premium: 50, Elite: 100).</li>
                <li>AI so'rovlar orasida rate limit mavjud.</li>
                <li>Platforma "yuqori xavfli AI tizim" deb tasniflanmaydi (umumiy maqsadli AI).</li>
              </ul>
            </div>
          </Section>

          <Section num="8" title="Intellektual mulk va foydalanuvchi kontenti">
            <p><strong>8.1.</strong> Platformaning dizayni, kodi, original test materiallari, darslari va brendi EduPath ga tegishli. Ruxsatsiz nusxalash, tarqatish, scraping yoki tijorat foydalanish O'zbekiston Respublikasining "Mualliflik huquqi va turdosh huquqlar to'g'risida"gi qonuniga muvofiq taqiqlanadi.</p>
            <p><strong>8.2.</strong> Foydalanuvchi yaratgan kontent (insholar, doska, AI suhbatlari, portfolio) Foydalanuvchiga tegishli. Platformadan foydalanish orqali siz EduPath ga ushbu kontentni xizmat ko'rsatish maqsadida saqlash, ko'rsatish va qayta ishlash uchun <strong>chekli, hududiy bo'lmagan, royaltisiz litsenziya</strong> berasiz.</p>
            <p><strong>8.3.</strong> Ba'zi materiallar (College Board SAT savollari, Cambridge IELTS testlari va h.k.) o'z egalariga tegishli va faqat ta'lim/mashq maqsadida ko'rsatiladi. Mualliflik egalarining shikoyati bo'yicha materiallar olib tashlanadi.</p>
            <p><strong>8.4.</strong> Mualliflik shikoyatlari Telegram orqali ({TELEGRAM_HANDLE}) yuboriladi. Shikoyatda quyidagilar ko'rsatilishi shart: himoyalangan asar tavsifi va egalik dalillari, buzuvchi kontentning aniq URL/joylashuvi, aloqa ma'lumotlari va imzo. <strong>5 ish kuni</strong> ichida ko'rib chiqamiz.</p>
          </Section>

          <Section num="9" title="Hisobni to'xtatish va o'chirish">
            <p><strong>9.1. Platforma tomonidan:</strong> Shartlar buzilgan, suiiste'mol qilingan yoki shubhali faoliyat aniqlangan taqdirda hisob ogohlantirishsiz to'xtatilishi yoki o'chirilishi mumkin.</p>
            <p><strong>9.2. Foydalanuvchi tomonidan:</strong> Istalgan vaqtda profil sozlamalaridan yoki Telegram orqali ({TELEGRAM_HANDLE}) hisobingizni o'chirishni so'rashingiz mumkin. Barcha shaxsiy ma'lumotlar va kontent <strong>30 kun ichida</strong> serverlardan o'chiriladi (qonun talab qiladigan minimal yozuvlar bundan mustasno).</p>
          </Section>

          <Section num="10" title="Ofertaning amal qilish muddati">
            <p><strong>10.1.</strong> Oferta Foydalanuvchi tomonidan qabul qilingan paytdan boshlab kuchga kiradi va Tomonlar o'z majburiyatlarini bajarguncha amal qiladi.</p>
            <p><strong>10.2.</strong> Ofertaga o'zgartirishlar Platformada joylashtirilgan kundan boshlab 10 kalendar kuni o'tgach kuchga kiradi. Muhim o'zgarishlar haqida 30 kun oldin xabar beriladi.</p>
            <p><strong>10.3.</strong> Tomonlar o'rtasidagi rasmiy bildirishnomalar Telegram ({TELEGRAM_HANDLE}) yoki Platforma ichidagi xabarlar orqali yuborilishi mumkin.</p>
          </Section>

          <Section num="11" title="Fors-major holatlari">
            <p><strong>11.1.</strong> Fors-major holatlari (yengib bo'lmas kuch) tufayli majburiyatlarni bajara olmagan Tomon javobgarlikdan ozod qilinadi.</p>
            <p><strong>11.2.</strong> Fors-major holatlariga quyidagilar kiradi: tabiiy ofatlar, yong'inlar, zilzilalar, suv toshqinlari, urushlar, pandemiyalar, internet uzilishi, davlat qarorlari, kiberhujumlar va boshqa kutilmagan hodisalar.</p>
            <p><strong>11.3.</strong> Fors-major yuzaga kelganida, xabar beruvchi Tomon <strong>3 ish kuni</strong> ichida ikkinchi Tomonni xabardor qilishi shart.</p>
            <p><strong>11.4.</strong> Agar fors-major bir oydan ortiq davom etsa, Tomonlar shartnomani bekor qilish huquqiga ega.</p>
          </Section>

          <Section num="12" title="Kelishmovchiliklarni hal qilish va qo'llaniladigan qonunchilik">
            <p><strong>12.1.</strong> Barcha kelishmovchiliklar dastlab muzokaralar yo'li bilan hal etiladi (30 kun).</p>
            <p><strong>12.2.</strong> Muzokaralar natija bermagan taqdirda, nizolar O'zbekiston Respublikasi qonunchiligiga muvofiq Platforma operatori joylashgan joyda sud tartibida hal qilinadi. <strong>Iste'molchi-jismoniy shaxs</strong> "Iste'molchilarning huquqlarini himoya qilish to'g'risida"gi qonunning 24-moddasiga muvofiq da'voni o'zi yashash joyi bo'yicha sudga taqdim etish huquqiga ega.</p>
            <p><strong>12.3.</strong> Ushbu Oferta quyidagi qonun hujjatlari asosida tartibga solinadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>O'zbekiston Respublikasi Fuqarolik Kodeksi (369-, 370-moddalar — ommaviy oferta va aksept);</li>
              <li>02.07.2019-yildagi O'RQ-547-son "Shaxsga doir ma'lumotlar to'g'risida"gi qonun (O'RQ-666 tuzatishlari bilan);</li>
              <li>29.09.2022-yildagi O'RQ-792-son "Elektron tijorat to'g'risida"gi qonun;</li>
              <li>"Iste'molchilarning huquqlarini himoya qilish to'g'risida"gi qonun (2023-yilgi tahriri);</li>
              <li>"Axborotlashtirish to'g'risida"gi qonun;</li>
              <li>"Elektron hujjat aylanishi to'g'risida"gi qonun;</li>
              <li>"Elektron raqamli imzo to'g'risida"gi qonun;</li>
              <li>"Mualliflik huquqi va turdosh huquqlar to'g'risida"gi qonun.</li>
            </ul>
            <p className="text-xs text-muted-foreground mt-2">EU iste'molchilari uchun: o'z davlatingizdagi iste'molchi himoya qonunlari sizga qo'shimcha huquqlar berishi mumkin va ushbu Shartlar ulardan ustun emas.</p>
          </Section>

          <Section num="13" title="Iste'molchi huquqlari va elektron tijorat qoidalari">
            <p>
              O'zbekiston Respublikasining <strong>"Elektron tijorat to'g'risida"gi qonuni (O'RQ-792)</strong>
              va <strong>"Iste'molchilarning huquqlarini himoya qilish to'g'risida"gi qonuni</strong> talablariga
              muvofiq Platforma quyidagi majburiy ma'lumotlarni oshkor qiladi:
            </p>

            <h3 className="font-semibold text-foreground mt-4">13.1. Sotuvchi (xizmat ko'rsatuvchi) haqida ma'lumot</h3>
            <ul className="list-disc pl-6 space-y-1 text-sm">
              <li><strong>Nomi:</strong> EduPath jamoasi (edupath.uz domeni egasi).</li>
              <li><strong>Faoliyat turi:</strong> ta'lim yo'nalishidagi elektron xizmatlar (online-tayyorgarlik va AI tutorlik).</li>
              <li><strong>Yagona rasmiy aloqa kanali:</strong> Telegram {TELEGRAM_HANDLE}.</li>
              <li><strong>Ro'yxatga olish holati:</strong> Elektron tijorat sub'ekti sifatida ro'yxatga olish jarayonidadir. Ro'yxat raqami olingandan so'ng ushbu sahifada e'lon qilinadi.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">13.2. Xizmatning asosiy iste'mol xususiyatlari</h3>
            <ul className="list-disc pl-6 space-y-1 text-sm">
              <li>Xizmat turi: raqamli tarkib va onlayn-obuna (SAT/IELTS/AP/DTM tayyorgarlik va AI xizmatlar).</li>
              <li>Xizmat ko'rsatish muddati: obuna faollashtirilgan paytdan boshlab 30 kalendar kuni (oylik obuna).</li>
              <li>Xizmat ko'rsatish shakli: to'liq masofaviy, elektron shaklda, Internet orqali.</li>
              <li>Xizmatning to'liq narxi va soliqlar: 3-bo'limda ko'rsatilgan (narxlar YaIS/QQS bilan yakuniy).</li>
              <li>To'lov usullari: promokod, kelajakda — Payme, Click, Uzcard, Humo, Visa, Mastercard.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">13.3. Distant sotuv va raqamli tarkibga oid maxsus qoida</h3>
            <div className="rounded-2xl bg-amber-500/5 border border-amber-500/30 p-4 space-y-2 text-sm">
              <p>
                "Iste'molchilarning huquqlarini himoya qilish to'g'risida"gi qonunning 21-moddasiga muvofiq,
                iste'molchi masofadan sotib olingan tovar/xizmatdan <strong>7 kalendar kuni ichida</strong>
                asossiz voz kechish huquqiga ega. Biroq raqamli tarkib (digital content) va onlayn-xizmatlar
                bo'yicha ushbu huquq quyidagicha qo'llaniladi:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>
                  Agar obunani faollashtirgandan so'ng <strong>Premium/Elite funksiyalaridan jiddiy foydalanmagan</strong>
                  bo'lsangiz (AI so'rovlari 5 dan kam, doska yaratilmagan, IELTS/SAT test-runner ochilmagan) —
                  <strong> 14 kun ichida</strong> to'liq pul qaytariladi (5.6-bandga qarang; bu qonunda talab qilingandan
                  qulayroq shart).
                </li>
                <li>
                  Xizmatdan jiddiy foydalanish boshlangandan so'ng, iste'molchi raqamli tarkim yetkazib berilishini
                  boshlashga rozilik bergan hisoblanadi va shartnomadan bir tomonlama voz kechish huquqi to'xtatiladi.
                </li>
              </ul>
            </div>

            <h3 className="font-semibold text-foreground mt-4">13.4. Elektron shartnoma va aksept dalili</h3>
            <ul className="list-disc pl-6 space-y-1 text-sm">
              <li>"Elektron tijorat to'g'risida"gi qonunning 11-moddasi va "Elektron hujjat aylanishi to'g'risida"gi qonunga muvofiq, Foydalanuvchining ro'yxatdan o'tish paytida bosgan <strong>rozilik belgilari (checkboxlar)</strong>, IP manzil, sana-vaqt va User Agent aksept fakti sifatida qayd etiladi va yozma dalil kuchiga ega.</li>
              <li>Har bir to'lov (yoki promokod faollashtirish) bo'yicha elektron chek/kvitansiya Telegram orqali so'rov bo'yicha taqdim etiladi.</li>
              <li>Elektron aksept "Elektron raqamli imzo to'g'risida"gi qonun bo'yicha oddiy elektron imzo hisoblanadi.</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">13.5. Iste'molchining huquqlari</h3>
            <ul className="list-disc pl-6 space-y-1 text-sm">
              <li>Xizmat sifati haqida to'liq va ishonchli ma'lumot olish;</li>
              <li>Sifatsiz xizmat uchun pul qaytarish yoki qayta ko'rsatishni talab qilish;</li>
              <li>Ma'muriy tartibda — O'zbekiston Respublikasi Antimonopoliya qo'mitasiga yoki iste'molchilar huquqlarini himoya qilish tashkilotlariga shikoyat qilish;</li>
              <li>Sud tartibida talab qo'yish (12.2-band).</li>
            </ul>
          </Section>

          <Section num="14" title="Boshqa shartlar">
            <p><strong>14.1.</strong> Ofertaning biron-bir qoidasi haqiqiy emas deb topilsa, qolgan qoidalar to'liq kuchda qoladi.</p>
            <p><strong>14.2.</strong> Platforma operatori Platformaga va uning kontentiga bo'lgan barcha intellektual mulk huquqlarini o'zida saqlab qoladi.</p>
            <p><strong>14.3.</strong> Tomonlardan hech biri ikkinchi tomonning yozma roziligisiz huquq va majburiyatlarini uchinchi shaxsga o'tkaza olmaydi.</p>
            <p><strong>14.4.</strong> Ushbu Oferta o'zbek tilida tuzilgan. Boshqa tildagi tarjimalar yo'naltiruvchi xarakterga ega; ziddiyat bo'lsa, <strong>o'zbek tilidagi versiya ustuvor</strong> hisoblanadi.</p>
            <p><strong>14.5.</strong> Ofertada ko'zda tutilmagan boshqa holatlarda O'zbekiston Respublikasi qonunchiligi qo'llaniladi.</p>
          </Section>

          <Section num="15" title="Shaxsiy ma'lumotlarni qayta ishlash">
            <p><strong>15.1.</strong> Ushbu Ofertani qabul qilish orqali Foydalanuvchi Platformaga o'z shaxsiy ma'lumotlarini (ism, elektron pochta, qurilma ma'lumotlari, ta'lim darajasi, maqsadli mamlakatlar, test ballari, progress va faoliyat ma'lumotlari) qayta ishlash, saqlash, yangilash va uzatish huquqini beradi.</p>
            <p><strong>15.2.</strong> Platforma ma'lumotlardan Foydalanuvchini identifikatsiya qilish, xizmatlarni taqdim etish, shaxsiylashtirish, statistika va xizmat sifatini yaxshilash uchun foydalanadi.</p>
            <p><strong>15.3.</strong> Ma'lumotlar Platforma kontragentlariga — bulutli xizmat provayderlari va AI gateway provayderlari (Google Gemini, OpenAI GPT) — xizmat ko'rsatish maqsadida, jumladan O'zbekiston Respublikasi hududidan tashqariga uzatilishi mumkin (batafsil: Maxfiylik siyosati, 6-bo'lim).</p>
            <p><strong>15.4.</strong> Foydalanuvchi push-bildirishnoma va elektron pochta orqali Platforma yangiliklari haqidagi xabarlarni olishga rozilik beradi (istalgan vaqtda bekor qilish mumkin).</p>
            <p><strong>15.5.</strong> To'liq tafsilotlar uchun <Link to="/privacy-policy" className="text-primary hover:underline">Maxfiylik siyosati</Link> bilan tanishib chiqing.</p>
          </Section>

          <Section num="16" title="Aloqa">
            <p>Oferta yoki Platforma bo'yicha barcha savollar, taklif, shikoyat va huquqiy so'rovlar uchun yagona rasmiy aloqa kanali — <strong>Telegram</strong>:</p>
            <TelegramBox />
            <p className="text-xs text-muted-foreground mt-3">Platforma elektron pochta orqali so'rovlarni qabul qilmaydi. Telegram kanali rasmiy va yagona aloqa vositasi hisoblanadi.</p>
          </Section>

          <div className="rounded-2xl bg-muted/30 border border-border/60 p-5 text-xs text-muted-foreground">
            Ommaviy oferta matnini diqqat bilan o'qib chiqing. Agar Ofertaning biror bandi sizga ma'qul kelmasa,
            siz Platforma xizmatlaridan foydalanmaslik huquqiga egasiz.
          </div>
        </motion.div>
      </div>
    </div>
  );
}
