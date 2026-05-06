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
          <div className="rounded-2xl bg-primary/5 border border-primary/20 p-5">
            <p className="font-medium text-foreground text-sm sm:text-[15px] leading-relaxed">
              Ushbu hujjat EduPath platformasi ("Platforma", "biz") va siz — foydalanuvchi o'rtasidagi 
              huquqiy munosabatlarni tartibga soladi. Platformadan foydalanishni boshlash orqali siz ushbu 
              shartlarni to'liq o'qib chiqqaningizni va ularga rozilik bildirganingizni tasdiqlaysiz.
            </p>
          </div>

          <Section num="1" title="Platforma haqida">
            <p>EduPath — O'zbekistondagi o'quvchilarga chet el universitetlariga tayyorlanish jarayonida yordam berishga mo'ljallangan sun'iy intellektga asoslangan ta'lim platformasi.</p>
            <p>Platforma quyidagi xizmatlarni taqdim etadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>IELTS, SAT, DTM, AP imtihonlariga bosqichma-bosqich tayyorgarlik darslari</li>
              <li>SAT va IELTS bo'yicha mock testlar</li>
              <li>AI Maslahatchi — shaxsiy ta'lim maslahati</li>
              <li>AI Tutor — test savollari bo'yicha tushuntirish</li>
              <li>Insho yozish va AI tahlili</li>
              <li>Universitetlar va tanlovlar (grantlar) ma'lumotlar bazasi</li>
              <li>Qo'shimcha faoliyat g'oyalari va AI tahlili</li>
              <li>Video kurslar (Study Hub)</li>
              <li>Doska — interaktiv o'quv ish maydoni (cloud sinxronizatsiya)</li>
              <li>Universitet roadmap generatori</li>
            </ul>

            <div className="rounded-2xl bg-rose-500/5 border border-rose-500/30 p-4 mt-4">
              <p className="font-semibold text-rose-600 dark:text-rose-400 text-sm uppercase tracking-wide mb-2">Muhim ogohlantirish:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>EduPath hech qanday universitet yoki ta'lim muassasasi bilan <strong>rasmiy aloqador emas</strong></li>
                <li>SAT® savollari va materiallari <strong>College Board</strong> ga tegishli. EduPath College Board bilan <strong>hech qanday tarzda aloqador emas</strong>, uning tasdiqlagan yoki vakolatli vakili emas. SAT® — College Board ning ro'yxatdan o'tgan savdo belgisi</li>
                <li>IELTS materiallari British Council, IDP va Cambridge ga tegishli. EduPath ular bilan <strong>rasmiy aloqador emas</strong></li>
                <li>Platforma universitetga <strong>qabul qilinishni kafolatlamaydi</strong></li>
                <li>Grantlar, vizalar yoki akademik natijalar uchun <strong>kafolat berilmaydi</strong></li>
                <li>Barcha ma'lumotlar <strong>faqat axborot va mashq maqsadida</strong> taqdim etiladi</li>
                <li>Yakuniy qarorlar uchun <strong>rasmiy manbalar</strong>ga murojaat qiling</li>
              </ul>
            </div>
          </Section>

          <Section num="2" title="Hisob yaratish va autentifikatsiya">
            <h3 className="font-semibold text-foreground">2.1 Ro'yxatdan o'tish</h3>
            <p>Platformadan foydalanish uchun elektron pochta va parol orqali hisob yaratishingiz kerak. Email manzilingiz 6 raqamli tasdiqlash kodi orqali tasdiqlanadi.</p>

            <h3 className="font-semibold text-foreground mt-4">2.2 Ma'lumotlar to'g'riligi</h3>
            <p>Ro'yxatdan o'tishda to'g'ri va dolzarb ma'lumotlar kiritishingiz shart. Noto'g'ri ma'lumotlar AI tavsiyalari sifatini pasaytirishi mumkin — buning uchun Platforma javobgar emas.</p>

            <h3 className="font-semibold text-foreground mt-4">2.3 Hisob xavfsizligi</h3>
            <p>Parolingiz va hisobingiz xavfsizligi uchun siz to'liq javobgarsiz. Hisobingiz ostida amalga oshirilgan barcha harakatlar sizning harakatlaringiz hisoblanadi.</p>
            <p>Hisob ma'lumotlarini boshqalar bilan baham ko'rish <strong>qat'iyan taqiqlanadi</strong>.</p>

            <h3 className="font-semibold text-foreground mt-4">2.4 Yosh cheklovi</h3>
            <p><strong>16 yoshdan kichik</strong> foydalanuvchilar faqat ota-onasi yoki qonuniy vasiysi roziligiga ega bo'lgan holda foydalanishlari mumkin.</p>
          </Section>

          <Section num="3" title="AI xizmatlari">
            <p>Platformada quyidagi AI funksiyalar mavjud:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>AI Maslahatchi</strong> — universitetga qabul, test tayyorgarligi bo'yicha suhbat</li>
              <li><strong>AI Tutor</strong> — mock test va tayyorgarlik savollariga tushuntirish</li>
              <li><strong>Insho tahlili</strong> — IELTS/TOEFL yozma ishlarni baholash</li>
              <li><strong>Qo'shimcha faoliyat tahlili</strong> — faoliyatingizni AI orqali baholash</li>
              <li><strong>Roadmap generatori</strong> — universitetga yo'l xaritasi yaratish</li>
              <li><strong>Tanlov AI maslahati</strong> — grantlarga mosligingizni tekshirish</li>
            </ul>

            <div className="rounded-2xl bg-amber-500/5 border border-amber-500/20 p-4 mt-3">
              <p className="font-semibold text-foreground text-sm">AI cheklovlari:</p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li>AI javoblari <strong>professional maslahat o'rnini bosmaydi</strong></li>
                <li>AI noto'g'ri, eskirgan yoki to'liqsiz ma'lumot berishi mumkin</li>
                <li>AI tavsiyalariga asoslangan qarorlar uchun <strong>faqat siz javobgarsiz</strong></li>
                <li>Barcha AI so'rovlar oylik limit bilan cheklanadi</li>
                <li>AI so'rovlar orasida 10 soniyalik kutish muddati mavjud</li>
              </ul>
            </div>
          </Section>

          <Section num="4" title="Obuna rejalari va to'lov">
            <p>Platforma uchta obuna rejasini taklif qiladi:</p>
            <div className="space-y-1 rounded-2xl bg-muted/30 p-4 mt-2">
              {[
                ["Free (Bepul)", "10 ta AI so'rov, 3 ta doska, boshlang'ich darslar, cheklangan mock testlar"],
                ["Scholar", "50 ta AI so'rov, 10 ta doska, barcha darslar, to'liq mock testlar, insho tahlili"],
                ["Ivy", "100 ta AI so'rov, 30 ta doska, eksklyuziv materiallar, ustuvor qo'llab-quvvatlash"],
              ].map(([name, desc]) => (
                <div key={name} className="flex flex-col sm:flex-row gap-1 sm:gap-3 py-2 border-b border-border/30 last:border-0">
                  <span className="font-semibold text-foreground sm:min-w-[140px] shrink-0 text-sm">{name}</span>
                  <span className="text-sm text-muted-foreground">{desc}</span>
                </div>
              ))}
            </div>

            <h3 className="font-semibold text-foreground mt-4">4.1 Promokodlar</h3>
            <p>Obunalar promokodlar orqali faollashtiriladi. Har bir promokod belgilangan muddat, faollashtirish cheklovi va obuna darajasiga ega.</p>

            <h3 className="font-semibold text-foreground mt-4">4.2 Referral dasturi</h3>
            <p>Har bir taklif qilingan do'st uchun <strong>+5 ta AI so'rov</strong> va <strong>+1 ta doska</strong> limiti qo'shiladi. Referral bonuslari har oyda qayta tiklanadi.</p>

            <h3 className="font-semibold text-foreground mt-4">4.3 Xizmat o'zgarishlari</h3>
            <p>Biz obuna rejalarining tarkibi, narxi va cheklovlarini o'zgartirish huquqini saqlaymiz. O'zgarishlar haqida oldindan xabar beriladi.</p>
          </Section>

          <Section num="5" title="Tayyorgarlik darslari">
            <p>Platforma IELTS, SAT, DTM va AP imtihonlariga bosqichma-bosqich tayyorgarlik materiallarini taqdim etadi. Materiallar matnli darslar va mashq testlaridan iborat.</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Boshlang'ich darslar barcha foydalanuvchilar uchun bepul</li>
              <li>Ilg'or materiallar Scholar va Ivy rejasidagilarga ochiq</li>
              <li>O'quv jarayoni avtomatik kuzatiladi va progress saqlanadi</li>
              <li>Tayyorgarlik materiallari axborot maqsadida taqdim etiladi — rasmiy imtihon natijalariga kafolat berilmaydi</li>
            </ul>
          </Section>

          <Section num="6" title="Doska va cloud sinxronizatsiya">
            <h3 className="font-semibold text-foreground">6.1 Doska funksiyasi</h3>
            <p>Doska — foydalanuvchilarga o'quv materiallarini tashkil qilish, yozuvlar yozish, chizish, widgetlardan foydalanish va tashqi veb-saytlarni embed qilish imkonini beruvchi interaktiv ish maydoni.</p>

            <h3 className="font-semibold text-foreground mt-4">6.2 Cloud sinxronizatsiya</h3>
            <p>Doska ma'lumotlari avval qurilmangizda (localStorage), keyin bulutga sinxronizatsiya qilinadi. Biz ma'lumotlarning yo'qolmasligini kafolatlashga harakat qilamiz, ammo texnik nosozliklar sababli ma'lumotlar yo'qolishi mumkin — buning uchun Platforma javobgar emas.</p>

            <h3 className="font-semibold text-foreground mt-4">6.3 Web Embed cheklovlari</h3>
            <p>Web Embed widgeti faqat <strong>ruxsat etilgan domenlar</strong>dagi saytlarni embed qilishga ruxsat beradi (Google Docs, Canva, YouTube, Khan Academy, GeoGebra, Desmos, PhET va boshqalar). Boshqa saytlar texnik jihatdan bloklangan.</p>

            <h3 className="font-semibold text-foreground mt-4">6.4 Doska limiti</h3>
            <p>Oylik doska yaratish limiti obuna rejangizga bog'liq (Free: 3, Scholar: 10, Ivy: 30). Limitlar har oy boshida qayta tiklanadi.</p>
          </Section>

          <Section num="7" title="Foydalanuvchi kontenti va intellektual mulk">
            <h3 className="font-semibold text-foreground">7.1 Sizning kontentingiz</h3>
            <p>Siz yaratgan kontent — insholar, doska yozuvlari, AI suhbatlari — sizga tegishli bo'lib qoladi. Platformadan foydalanish orqali siz EduPath ga ushbu kontentni xizmatni ta'minlash maqsadida saqlash va qayta ishlash uchun cheklangan litsenziya berasiz.</p>

            <h3 className="font-semibold text-foreground mt-4">7.2 Platforma kontenti</h3>
            <p>Platformaning dizayni, kodi, test materiallari, tayyorgarlik darslari va boshqa original kontenti EduPath ga tegishli. Ularni ruxsatsiz nusxalash, tarqatish yoki tijorat maqsadida ishlatish taqiqlanadi.</p>

            <h3 className="font-semibold text-foreground mt-4">7.3 Foydalanuvchi javobgarligi</h3>
            <p>Doska, insho va boshqa bo'limlar orqali yaratilgan barcha kontent uchun <strong>foydalanuvchi to'liq javobgar</strong>. Noqonuniy, haqoratli yoki mualliflik huquqini buzuvchi kontentni joylashtirish taqiqlanadi.</p>
          </Section>

          <Section num="8" title="Mualliflik huquqi va DMCA">
            <p>EduPath mualliflik huquqini hurmat qiladi. Platformada himoyalangan materiallarni ruxsatsiz joylashtirish qat'iyan taqiqlanadi.</p>

            <h3 className="font-semibold text-foreground mt-4">8.1 Shikoyat tartibi</h3>
            <p>Mualliflik huquqingiz buzilganini aniqlasangiz, quyidagilarni yuboring:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Himoyalangan asarning tavsifi va egalik huquqini tasdiqlovchi dalillar</li>
              <li>Buzuvchi kontentning aniq joylashuvi</li>
              <li>To'liq ism va aloqa ma'lumotlari</li>
              <li>Yozma tasdiqlash</li>
            </ul>

            <h3 className="font-semibold text-foreground mt-4">8.2 Ko'rib chiqish</h3>
            <p>To'g'ri tuzilgan shikoyat olingandan so'ng, <strong>5 ish kuni ichida</strong> ko'rib chiqamiz. Takroriy buzilishlar hisobning to'xtatilishiga olib keladi.</p>
          </Section>

          <Section num="9" title="Uchinchi tomon xizmatlari">
            <p>Platforma quyidagi tashqi xizmatlardan foydalanadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>YouTube</strong> — video darsliklar (YouTube foydalanish shartlari qo'llaniladi)</li>
              <li><strong>AI modellari</strong> — uchinchi tomon AI provayderlari orqali</li>
              <li><strong>Embed xizmatlari</strong> — GeoGebra, Desmos, PhET, Khan Academy va boshqalar</li>
            </ul>
            <p className="mt-2">Uchinchi tomon xizmatlarining uzluksiz ishlashi va ma'lumotlarining to'g'riligi uchun javobgar emasmiz.</p>
          </Section>

          <Section num="10" title="Taqiqlangan harakatlar">
            <p>Quyidagi harakatlar qat'iyan taqiqlanadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Platformadan noqonuniy maqsadlarda foydalanish</li>
              <li>Hisob ma'lumotlarini boshqalar bilan baham ko'rish yoki sotish</li>
              <li>Foydalanish cheklovlarini chetlab o'tish (bir nechta hisob, VPN orqali limit aylanish)</li>
              <li>Platformaga avtomatik so'rovlar yuborish (bot, scraper)</li>
              <li>Test javoblarini yoki tayyorgarlik materiallarini ommaviy tarqatish</li>
              <li>Boshqa foydalanuvchilarni aldash yoki noto'g'ri ma'lumot tarqatish</li>
              <li>Platformaning xavfsizlik tizimlarini buzishga urinish</li>
              <li>Doska orqali mualliflik huquqi bilan himoyalangan materiallarni ruxsatsiz yuklash</li>
            </ul>
          </Section>

          <Section num="11" title="Xizmat mavjudligi va javobgarlik cheklovi">
            <h3 className="font-semibold text-foreground">11.1 Xizmat mavjudligi</h3>
            <p>Platforma "boricha" va "mavjud bo'lgancha" asosida taqdim etiladi. Uzluksiz, xatosiz ishlashni kafolatlamaymiz.</p>

            <h3 className="font-semibold text-foreground mt-4">11.2 Javobgarlik cheklovi</h3>
            <p>Qonun ruxsat bergan darajada, EduPath quyidagilar uchun javobgar emas:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>AI tavsiyalariga asoslangan qarorlar natijalari</li>
              <li>Universitetga qabul qilinmaslik yoki grant olinmaslik</li>
              <li>Imtihon tayyorgarligi natijasida kutilgan ball olinmaslik</li>
              <li>Eskirgan yoki noto'g'ri ma'lumotlar sababli muammolar</li>
              <li>Uchinchi tomon xizmatlarining ishlamay qolishi</li>
              <li>Doska ma'lumotlarining texnik nosozlik sababli yo'qolishi</li>
              <li>Foydalanuvchi beparvoligi sababli hisobga ruxsatsiz kirish</li>
              <li>Foydalanuvchi joylashtirilgan kontent va embed qilingan saytlar</li>
            </ul>
          </Section>

          <Section num="12" title="Hisobni to'xtatish va o'chirish">
            <p><strong>Platforma tomonidan:</strong> Shartlar buzilgan, suiiste'mol qilingan yoki shubhali faoliyat aniqlangan taqdirda hisob ogohlantirishsiz to'xtatilishi yoki o'chirilishi mumkin.</p>
            <p><strong>Foydalanuvchi tomonidan:</strong> Istalgan vaqtda hisobingizni o'chirishni so'rashingiz mumkin. Barcha shaxsiy ma'lumotlar va kontent <strong>30 kun ichida</strong> serverlardan o'chiriladi.</p>
          </Section>

          <Section num="13" title="Qo'llaniladigan qonunchilik">
            <p>Ushbu Shartlar quyidagi qonunlarga muvofiq tartibga solinadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>O'zbekiston Respublikasining "Shaxsga doir ma'lumotlar to'g'risida"gi qonuni</li>
              <li>O'zbekiston Respublikasining Fuqarolik kodeksi</li>
              <li>O'zbekiston Respublikasining "Axborotlashtirish to'g'risida"gi qonuni</li>
              <li>O'zbekiston Respublikasining "Mualliflik huquqi va turdosh huquqlar to'g'risida"gi qonuni</li>
            </ul>
            <p className="mt-2">Nizolar avvalo muzokaralar orqali hal qilinadi. Natija bermaganida, O'zbekiston Respublikasi sudlarida ko'rib chiqiladi.</p>
          </Section>

          <Section num="14" title="Shartlarni o'zgartirish">
            <p>Biz ushbu Shartlarni istalgan vaqtda o'zgartirish huquqiga egamiz. Muhim o'zgarishlar haqida Platformada yoki email orqali xabar beriladi. O'zgarishlardan keyin foydalanishni davom ettirsangiz, yangi Shartlarga rozilik bildirgan hisoblanasiz.</p>
          </Section>

          <Section num="15" title="Aloqa">
            <p>Shartlar yoki Platforma bo'yicha savollar uchun:</p>
            <div className="inline-flex items-center gap-2 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/60 px-4 py-3">
              <span className="text-sm font-medium">Telegram:</span>
              <a href="https://t.me/edupath_support" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-semibold">@edupath_support</a>
            </div>
          </Section>
        </motion.div>
      </div>
    </div>
  );
}
