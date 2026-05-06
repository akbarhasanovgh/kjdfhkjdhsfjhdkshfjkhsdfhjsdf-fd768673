import { motion } from "framer-motion";
import { ArrowLeft, Scale } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSEO } from "@/hooks/useSEO";
import edupathLogo from "@/assets/edupath-logo.png";

export default function TermsOfServicePage() {
  useSEO({
    title: "Foydalanish shartlari — EduPath",
    description: "EduPath platformasi foydalanish shartlari. Platforma xizmatlaridan foydalanish qoidalari va huquqiy asoslar.",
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

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* Ambient glows */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[480px] w-[760px] rounded-full bg-gradient-to-br from-primary/15 via-violet-500/10 to-transparent blur-3xl" />
        <div className="absolute top-96 -right-32 h-[320px] w-[320px] rounded-full bg-gradient-to-br from-sky-500/10 to-transparent blur-3xl" />
        <div className="absolute bottom-40 -left-32 h-[280px] w-[280px] rounded-full bg-gradient-to-br from-amber-500/10 to-transparent blur-3xl" />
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
                Foydalanish shartlari va Ommaviy oferta
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">Oxirgi yangilanish: 2026-yil 6-may · Versiya 3.0</p>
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
              Ushbu hujjat EduPath platformasi ("Platforma", "biz") va siz — foydalanuvchi o'rtasidagi
              huquqiy munosabatlarni tartibga soluvchi <strong>Ommaviy oferta</strong> (O'zbekiston Respublikasi
              Fuqarolik Kodeksi 367–369-moddalari) hisoblanadi. Hisob yaratish yoki Platformadan foydalanish
              ushbu shartlarning to'liq qabul qilinishini (aksept) anglatadi.
            </p>
            <p className="text-xs text-muted-foreground">
              Agar siz ushbu Shartlarning biror qismiga rozi bo'lmasangiz, iltimos, Platformadan foydalanmang.
            </p>
          </div>

          <Section num="1" title="Atamalar va Platforma haqida">
            <p>
              <strong>EduPath</strong> — O'zbekistondagi o'quvchilarga chet el va mahalliy universitetlarga
              tayyorlanish jarayonida yordam beruvchi sun'iy intellektga asoslangan ta'lim platformasi.
              Domen: edupath.uz.
            </p>
            <p>Platforma quyidagi xizmatlarni taqdim etadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>IELTS, SAT, DTM, AP imtihonlariga tayyorgarlik darslari</li>
              <li>Mock testlar (SAT va IELTS)</li>
              <li>AI Maslahatchi va AI Tutor</li>
              <li>Insho yozish va AI tahlili</li>
              <li>Universitetlar va tanlovlar (grantlar) ma'lumotlar bazasi</li>
              <li>Qo'shimcha faoliyat g'oyalari va AI tahlili</li>
              <li>Video kurslar (Study Hub)</li>
              <li>Doska — interaktiv o'quv ish maydoni</li>
            </ul>

            <div className="rounded-2xl bg-rose-500/5 border border-rose-500/30 p-4 mt-4">
              <p className="font-semibold text-rose-600 dark:text-rose-400 text-sm uppercase tracking-wide mb-2">Muhim huquqiy ogohlantirish:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>EduPath hech qanday universitet, ta'lim muassasasi yoki davlat organi bilan <strong>rasmiy aloqador emas</strong></li>
                <li><strong>SAT®</strong> — College Board ning ro'yxatdan o'tgan savdo belgisi. EduPath College Board bilan aloqador emas, uning vakili emas va uning tasdiqlagan emas</li>
                <li><strong>IELTS</strong> — British Council, IDP va Cambridge English ga tegishli savdo belgisi. EduPath ular bilan aloqador emas</li>
                <li><strong>AP®</strong> — College Board ning savdo belgisi</li>
                <li><strong>TOEFL®</strong> — ETS ning savdo belgisi</li>
                <li>Platforma universitetga qabul, grant, viza yoki akademik natijani <strong>kafolatlamaydi</strong></li>
                <li>Barcha materiallar <strong>faqat ta'lim va mashq maqsadida</strong> taqdim etiladi</li>
                <li>Yakuniy qarorlar uchun <strong>rasmiy manbalar</strong>ga murojaat qiling</li>
              </ul>
            </div>
          </Section>

          <Section num="2" title="Hisob yaratish va autentifikatsiya">
            <h3 className="font-semibold text-foreground">2.1 Ro'yxatdan o'tish</h3>
            <p>Platformadan foydalanish uchun email va parol orqali hisob yaratasiz. Email 6 raqamli kod bilan tasdiqlanadi.</p>

            <h3 className="font-semibold text-foreground mt-4">2.2 Ma'lumotlar to'g'riligi</h3>
            <p>To'g'ri va dolzarb ma'lumotlar kiritish majburiyati. Noto'g'ri ma'lumotlar AI sifati uchun Platforma javobgar emas.</p>

            <h3 className="font-semibold text-foreground mt-4">2.3 Hisob xavfsizligi</h3>
            <p>Parol va hisob xavfsizligi uchun siz to'liq javobgarsiz. Hisob ma'lumotlarini boshqalar bilan baham ko'rish <strong>qat'iyan taqiqlanadi</strong>.</p>

            <h3 className="font-semibold text-foreground mt-4">2.4 Yosh cheklovi</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>13 yoshdan kichik</strong> bolalar uchun Platforma <strong>taqiqlanadi</strong> (COPPA)</li>
              <li><strong>13–17 yosh</strong> foydalanuvchilar ota-ona/vasiy roziligi bilan</li>
              <li>EU foydalanuvchilari uchun minimal yosh — <strong>16</strong> (GDPR Art. 8)</li>
            </ul>
          </Section>

          <Section num="3" title="AI xizmatlari va cheklovlari">
            <p>Platformada quyidagi AI funksiyalar mavjud:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>AI Maslahatchi</strong> — universitet va tayyorgarlik bo'yicha suhbat</li>
              <li><strong>AI Tutor</strong> — test savollariga tushuntirish</li>
              <li><strong>Insho tahlili</strong> — IELTS/TOEFL yozma ish baholash</li>
              <li><strong>Qo'shimcha faoliyat tahlili</strong></li>
              <li><strong>Universitet/tanlov tavsiyalari</strong></li>
            </ul>

            <div className="rounded-2xl bg-amber-500/5 border border-amber-500/20 p-4 mt-3">
              <p className="font-semibold text-foreground text-sm">AI cheklovlari (EU AI Act muvofiq):</p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li>AI javoblari <strong>professional maslahat o'rnini bosmaydi</strong></li>
                <li>AI noto'g'ri, eskirgan yoki to'liqsiz ("hallucinated") ma'lumot berishi mumkin</li>
                <li>AI tavsiyalariga asoslangan qarorlar uchun <strong>faqat siz javobgarsiz</strong></li>
                <li>AI so'rovlar oylik kvota bilan cheklanadi</li>
                <li>AI so'rovlar orasida rate limit mavjud</li>
                <li>Platforma <strong>"yuqori xavfli AI tizim"</strong> deb tasniflanmaydi</li>
              </ul>
            </div>
          </Section>

          <Section num="4" title="Obuna rejalari, narxlar va to'lov">
            <p>Platforma uchta obuna rejasini taklif qiladi:</p>
            <div className="space-y-1 rounded-2xl bg-muted/30 p-4 mt-2">
              {[
                ["Free (Bepul)", "3 ta AI so'rov, 3 ta doska, asosiy darslar"],
                ["Premium — 50 000 so'm/oy", "50 ta AI so'rov, kengaytirilgan doska, barcha mock testlar, insho tahlili"],
                ["Elite — 85 000 so'm/oy", "100 ta AI so'rov, eksklyuziv materiallar, ustuvor qo'llab-quvvatlash"],
              ].map(([name, desc]) => (
                <div key={name} className="flex flex-col sm:flex-row gap-1 sm:gap-3 py-2 border-b border-border/30 last:border-0">
                  <span className="font-semibold text-foreground sm:min-w-[200px] shrink-0 text-sm">{name}</span>
                  <span className="text-sm text-muted-foreground">{desc}</span>
                </div>
              ))}
            </div>

            <h3 className="font-semibold text-foreground mt-4">4.1 To'lov tartibi</h3>
            <p>
              Hozirda obunalar <strong>promokod tizimi</strong> orqali faollashtiriladi. Promokodlar Platforma
              orqali yoki rasmiy hamkorlardan sotib olinadi. Har bir promokod belgilangan muddatga ega.
            </p>

            <h3 className="font-semibold text-foreground mt-4">4.2 Pul qaytarish siyosati (UZ Iste'molchi huquqlari)</h3>
            <div className="rounded-2xl bg-muted/30 border border-border/60 p-4">
              <ul className="list-disc pl-6 space-y-1 text-sm">
                <li><strong>14 kunlik pul qaytarish:</strong> agar premium funksiyalardan jiddiy foydalanmagan bo'lsangiz (AI so'rovlari soni 5 dan kam) — to'liq pul qaytariladi.</li>
                <li><strong>Texnik nosozlik:</strong> Platforma uzilishi 48 soatdan ortiq davom etsa, mutanosib qaytarish.</li>
                <li><strong>Foydalanilgan muddat uchun:</strong> qisman foydalanilgan obuna uchun pul qaytarilmaydi.</li>
                <li>Pul qaytarish so'rovlari: <a href="mailto:legal@edupath.uz" className="text-primary hover:underline">legal@edupath.uz</a> — 10 ish kuni ichida ko'rib chiqiladi.</li>
              </ul>
            </div>

            <h3 className="font-semibold text-foreground mt-4">4.3 Referral dasturi</h3>
            <p>Har bir taklif qilingan do'st uchun bonus AI so'rovlar va doska limiti qo'shiladi. Tafsilotlar uchun "Profil → Referrallar" bo'limiga qarang.</p>

            <h3 className="font-semibold text-foreground mt-4">4.4 Narx o'zgarishlari</h3>
            <p>Narxlar va reja tarkibini o'zgartirish huquqini saqlaymiz. Mavjud obuna egalari uchun narx oshishi <strong>30 kun oldin</strong> ma'lum qilinadi va keyingi to'lov davridan kuchga kiradi.</p>
          </Section>

          <Section num="5" title="Tayyorgarlik darslari va materiallar">
            <ul className="list-disc pl-6 space-y-1">
              <li>Boshlang'ich darslar barcha foydalanuvchilar uchun bepul</li>
              <li>Ilg'or materiallar Premium va Elite egalariga ochiq</li>
              <li>Progress avtomatik kuzatiladi</li>
              <li>Materiallar axborot maqsadida — rasmiy imtihon natijalariga kafolat berilmaydi</li>
            </ul>
          </Section>

          <Section num="6" title="Doska va sinxronizatsiya">
            <p>
              Doska — interaktiv ish maydoni. Ma'lumotlar mahalliy (localStorage) va bulutda
              sinxronlanadi. <strong>Texnik nosozlik sababli ma'lumotlar yo'qolishi mumkin</strong> — Platforma javobgar emas.
            </p>
            <p>Web Embed widgeti faqat <strong>ruxsat etilgan domenlar</strong>dan foydalanishga ruxsat beradi (Google Docs, Canva, YouTube, Khan Academy, GeoGebra, Desmos, PhET).</p>
          </Section>

          <Section num="7" title="Foydalanuvchi kontenti va intellektual mulk">
            <h3 className="font-semibold text-foreground">7.1 Sizning kontentingiz</h3>
            <p>Siz yaratgan kontent (insholar, doska, AI suhbatlari) sizga tegishli. Platformadan foydalanish orqali siz EduPath ga ushbu kontentni xizmat ko'rsatish maqsadida saqlash, ko'rsatish va qayta ishlash uchun <strong>chekli, hududiy bo'lmagan, royaltisiz litsenziya</strong> berasiz.</p>

            <h3 className="font-semibold text-foreground mt-4">7.2 Platforma kontenti</h3>
            <p>Platformaning dizayni, kodi, original test materiallari va darslari EduPath ga tegishli. Ruxsatsiz nusxalash, tarqatish, scraping yoki tijorat foydalanish taqiqlanadi (O'zbekiston "Mualliflik huquqi" qonuni).</p>

            <h3 className="font-semibold text-foreground mt-4">7.3 Uchinchi tomon huquqlari</h3>
            <p>Ba'zi materiallar (College Board SAT savollari, Cambridge IELTS testlari va h.k.) o'z egalariga tegishli va ta'lim/mashq maqsadida ko'rsatiladi. Mualliflik egalarining shikoyati bo'yicha materiallar olib tashlanadi.</p>
          </Section>

          <Section num="8" title="DMCA va mualliflik shikoyatlari">
            <p>Mualliflik huquqingiz buzilganini aniqlasangiz, <a href="mailto:legal@edupath.uz" className="text-primary hover:underline">legal@edupath.uz</a> ga quyidagilarni yuboring:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Himoyalangan asar tavsifi va egalik dalillari</li>
              <li>Buzuvchi kontentning aniq URL/joylashuvi</li>
              <li>Aloqa ma'lumotlari va imzo</li>
              <li>Yaxshi niyat bilan amal qilayotganingizga yozma tasdiq</li>
            </ul>
            <p><strong>5 ish kuni</strong> ichida ko'rib chiqamiz. Takroriy buzilish — hisobning to'xtatilishi.</p>
          </Section>

          <Section num="9" title="Uchinchi tomon xizmatlari">
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>YouTube</strong> — video darslar (YouTube ToS qo'llaniladi)</li>
              <li><strong>AI provayderlari</strong> — Google (Gemini), OpenAI (GPT) AI gateway orqali</li>
              <li><strong>Embedlar</strong> — GeoGebra, Desmos, PhET, Khan Academy va boshqalar</li>
              <li><strong>Cloud infratuzilma</strong> — Supabase, CDN provayderlari</li>
            </ul>
            <p className="mt-2">Ushbu xizmatlarning uzluksiz ishlashi uchun javobgar emasmiz.</p>
          </Section>

          <Section num="10" title="Taqiqlangan harakatlar">
            <p>Quyidagilar qat'iyan taqiqlanadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Noqonuniy maqsadlarda foydalanish</li>
              <li>Hisob ma'lumotlarini boshqalarga berish/sotish</li>
              <li>Cheklovlarni chetlab o'tish (ko'p hisob, VPN orqali aldash)</li>
              <li>Avtomatlashtirilgan so'rovlar (bot, scraper)</li>
              <li>Test javoblarini ommaviy tarqatish</li>
              <li>Boshqa foydalanuvchilarni aldash, tahdid qilish, haqorat</li>
              <li>Xavfsizlik tizimlarini buzishga urinish</li>
              <li>Mualliflik huquqi bilan himoyalangan materiallarni ruxsatsiz yuklash</li>
              <li>Voyaga yetmaganlar uchun nomaqbul kontent yaratish</li>
            </ul>
          </Section>

          <Section num="11" title="Kafolat cheklovi va javobgarlik">
            <h3 className="font-semibold text-foreground">11.1 "AS IS" prinsipi</h3>
            <p>
              Platforma "<strong>boricha</strong>" (AS IS) va "<strong>mavjud bo'lgancha</strong>" (AS AVAILABLE)
              asosida taqdim etiladi. Qonun ruxsat bergan eng to'liq darajada, biz <strong>aniq yoki nazarda tutilgan
              hech qanday kafolat bermaymiz</strong>, jumladan: tijorat yaroqliligi, ma'lum maqsadga muvofiqlik,
              uzluksizlik, xatosizlik kafolatlari.
            </p>

            <h3 className="font-semibold text-foreground mt-4">11.2 Javobgarlik cheklovi</h3>
            <p>Qonun ruxsat bergan darajada, EduPath ning umumiy moliyaviy javobgarligi har qanday holatda <strong>so'nggi 12 oy ichida sizdan olingan summadan oshmaydi</strong>. Biz quyidagilar uchun javobgar emasmiz:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Bilvosita, tasodifiy, jazo yoki maxsus zararlar</li>
              <li>AI tavsiyalariga asoslangan qarorlar natijalari</li>
              <li>Universitetga qabul qilinmaslik yoki grant olinmaslik</li>
              <li>Kutilgan imtihon ballini olmaslik</li>
              <li>Ma'lumot eskirganligi sababli muammolar</li>
              <li>Uchinchi tomon xizmatlari to'xtashi</li>
              <li>Doska ma'lumotlarining yo'qolishi</li>
              <li>Foydalanuvchi beparvoligi sababli hisobga ruxsatsiz kirish</li>
            </ul>
            <p className="text-xs text-muted-foreground mt-2">Ba'zi yurisdiksiyalarda kafolat cheklovlari ruxsat etilmaydi — bunday hollarda ushbu cheklovlar qonun ruxsat bergan darajada qo'llaniladi.</p>
          </Section>

          <Section num="12" title="Hisobni to'xtatish va o'chirish">
            <p><strong>Platforma tomonidan:</strong> Shartlar buzilgan, suiiste'mol qilingan yoki shubhali faoliyat aniqlangan taqdirda hisob ogohlantirishsiz to'xtatilishi yoki o'chirilishi mumkin.</p>
            <p><strong>Foydalanuvchi tomonidan:</strong> Istalgan vaqtda hisobingizni o'chirishni so'rashingiz mumkin. Barcha shaxsiy ma'lumotlar va kontent <strong>30 kun ichida</strong> serverlardan o'chiriladi.</p>
          </Section>

          <Section num="13" title="Force Majeure">
            <p>
              Yengib bo'lmas kuch (urush, tabiiy ofat, internet uzilishi, davlat qarorlari, kiberhujum, pandemiya)
              tufayli majburiyatlarni bajarmaslik javobgarlikka olib kelmaydi.
            </p>
          </Section>

          <Section num="14" title="Qo'llaniladigan qonunchilik va nizolarni hal qilish">
            <p>Ushbu Shartlar quyidagilarga muvofiq tartibga solinadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>O'zbekiston Respublikasining Fuqarolik Kodeksi</li>
              <li>02.07.2019 O'RQ-547 "Shaxsga doir ma'lumotlar to'g'risida"gi qonun</li>
              <li>"Iste'molchilarning huquqlarini himoya qilish to'g'risida"gi qonun</li>
              <li>"Axborotlashtirish to'g'risida"gi qonun</li>
              <li>"Mualliflik huquqi va turdosh huquqlar to'g'risida"gi qonun</li>
            </ul>
            <p className="mt-2">
              <strong>Nizolar:</strong> avval muzokaralar (30 kun) orqali. Hal qilinmasa — operator manzili
              bo'yicha O'zbekiston Respublikasi sudlarida ko'rib chiqiladi.
            </p>
            <p className="text-xs text-muted-foreground">
              EU iste'molchilari uchun: o'z davlatingizdagi iste'molchi himoya qonunlari sizga qo'shimcha
              huquqlar berishi mumkin va ushbu Shartlar ulardan ustun emas.
            </p>
          </Section>

          <Section num="15" title="Bo'linuvchanlik va to'liqlik">
            <p>
              Agar ushbu Shartlarning biror moddasi sud tomonidan haqiqiy emas deb topilsa, qolgan moddalar
              o'z kuchini saqlaydi. Ushbu hujjat va Maxfiylik siyosati siz va EduPath o'rtasidagi <strong>to'liq
              kelishuv</strong>ni tashkil etadi.
            </p>
          </Section>

          <Section num="16" title="Shartlarni o'zgartirish">
            <p>
              Biz Shartlarni yangilash huquqiga egamiz. <strong>Muhim o'zgarishlar</strong> haqida kamida
              <strong> 30 kun oldin</strong> email yoki Platforma orqali xabar beriladi. O'zgarishlardan keyin
              foydalanishni davom ettirish — yangi Shartlarga rozilik hisoblanadi.
            </p>
          </Section>

          <Section num="17" title="Aloqa">
            <p>Shartlar yoki Platforma bo'yicha savollar, huquqiy so'rovlar uchun:</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <a href="mailto:legal@edupath.uz" className="inline-flex items-center gap-2 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 px-4 py-3 hover:border-primary/40 transition-colors">
                <span className="text-sm font-medium">Email:</span>
                <span className="text-primary font-semibold">legal@edupath.uz</span>
              </a>
              <a href="https://t.me/edupath_support" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 px-4 py-3 hover:border-primary/40 transition-colors">
                <span className="text-sm font-medium">Telegram:</span>
                <span className="text-primary font-semibold">@edupath_support</span>
              </a>
            </div>
          </Section>
        </motion.div>
      </div>
    </div>
  );
}
