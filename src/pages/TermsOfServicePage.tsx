import { motion } from "framer-motion";

import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSEO } from "@/hooks/useSEO";
import edupathLogo from "@/assets/edupath-logo.png";
import { ArrowLeft, Scales } from "@phosphor-icons/react";

export default function TermsOfServicePage() {
  useSEO({
    title: "Foydalanish shartlari — EduPath",
    description: "EduPath platformasi foydalanish shartlari. Platforma xizmatlaridan foydalanish qoidalari va huquqiy asoslar.",
  });

  const Section = ({ num, title, children }: { num: string; title: string; children: React.ReactNode }) => (
    <section className="space-y-4">
      <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight flex items-center gap-3">
        <span className="w-8 h-8 bg-foreground text-background flex items-center justify-center text-xs font-black shrink-0">
          {num}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-foreground text-background border-b-2 border-foreground">
        <div className="container mx-auto px-4 py-8 sm:py-12 max-w-4xl">
          <Link to="/auth?mode=signup">
            <Button variant="ghost" size="sm" className="mb-6 text-background/70 hover:text-background hover:bg-background/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Orqaga
            </Button>
          </Link>
          <div className="flex items-center gap-4">
            <img src={edupathLogo} alt="EduPath" className="w-10 h-10 object-contain invert" />
            <div>
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                Foydalanish shartlari
              </h1>
              <p className="text-sm opacity-60 mt-1">Oxirgi yangilanish: 2026-yil 7-aprel</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8 sm:py-12 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="space-y-10 text-sm sm:text-base leading-relaxed text-foreground/80"
        >
          {/* Intro */}
          <div className="border-2 border-foreground p-5 sm:p-6 bg-secondary/30">
            <p className="font-medium text-foreground">
              Ushbu hujjat EduPath platformasi ("Platforma", "biz") va siz — foydalanuvchi o'rtasidagi 
              huquqiy munosabatlarni tartibga soladi. Platformadan foydalanishni boshlash orqali siz ushbu 
              shartlarni to'liq o'qib chiqqaningizni va ularga rozilik bildirganingizni tasdiqlaysiz.
            </p>
          </div>

          {/* 1 */}
          <Section num="1" title="Platforma haqida">
            <p>
              EduPath — O'zbekistondagi o'quvchilarga chet el universitetlariga tayyorlanish jarayonida 
              yordam berishga mo'ljallangan sun'iy intellektga asoslangan ta'lim platformasi.
            </p>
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

            <div className="border-2 border-destructive/50 p-4 bg-destructive/5 mt-4">
              <p className="font-black text-destructive uppercase text-sm">Muhim ogohlantirish:</p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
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

          {/* 2 */}
          <Section num="2" title="Hisob yaratish va autentifikatsiya">
            <h3 className="font-bold text-foreground">2.1 Ro'yxatdan o'tish</h3>
            <p>
              Platformadan foydalanish uchun elektron pochta va parol orqali hisob yaratishingiz kerak. 
              Email manzilingiz 6 raqamli tasdiqlash kodi orqali tasdiqlanadi.
            </p>

            <h3 className="font-bold text-foreground mt-4">2.2 Ma'lumotlar to'g'riligi</h3>
            <p>
              Ro'yxatdan o'tishda to'g'ri va dolzarb ma'lumotlar kiritishingiz shart. Noto'g'ri ma'lumotlar 
              AI tavsiyalari sifatini pasaytirishi mumkin — buning uchun Platforma javobgar emas.
            </p>

            <h3 className="font-bold text-foreground mt-4">2.3 Hisob xavfsizligi</h3>
            <p>
              Parolingiz va hisobingiz xavfsizligi uchun siz to'liq javobgarsiz. Hisobingiz ostida amalga 
              oshirilgan barcha harakatlar sizning harakatlaringiz hisoblanadi.
            </p>
            <p>
              Hisob ma'lumotlarini boshqalar bilan baham ko'rish <strong>qat'iyan taqiqlanadi</strong>.
            </p>

            <h3 className="font-bold text-foreground mt-4">2.4 Yosh cheklovi</h3>
            <p>
              <strong>16 yoshdan kichik</strong> foydalanuvchilar faqat ota-onasi yoki qonuniy vasiysi 
              roziligiga ega bo'lgan holda foydalanishlari mumkin.
            </p>
          </Section>

          {/* 3 */}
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

            <div className="border-l-4 border-accent pl-4 py-2 bg-accent/5 mt-3">
              <p className="font-bold text-foreground text-sm">AI cheklovlari:</p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li>AI javoblari <strong>professional maslahat o'rnini bosmaydi</strong></li>
                <li>AI noto'g'ri, eskirgan yoki to'liqsiz ma'lumot berishi mumkin</li>
                <li>AI tavsiyalariga asoslangan qarorlar uchun <strong>faqat siz javobgarsiz</strong></li>
                <li>Barcha AI so'rovlar oylik limit bilan cheklanadi</li>
                <li>AI so'rovlar orasida 10 soniyalik kutish muddati mavjud</li>
              </ul>
            </div>
          </Section>

          {/* 4 */}
          <Section num="4" title="Obuna rejalari va to'lov">
            <p>Platforma uchta obuna rejasini taklif qiladi:</p>
            <div className="space-y-2 mt-2">
              {[
                ["Free (Bepul)", "10 ta AI so'rov, 3 ta doska, boshlang'ich darslar, cheklangan mock testlar"],
                ["Premium", "50 ta AI so'rov, 10 ta doska, barcha darslar, to'liq mock testlar, insho tahlili"],
                ["Elite", "100 ta AI so'rov, 30 ta doska, eksklyuziv materiallar, ustuvor qo'llab-quvvatlash"],
              ].map(([name, desc]) => (
                <div key={name} className="flex gap-3 py-2 border-b border-foreground/5 last:border-0">
                  <span className="font-bold text-foreground min-w-[140px] shrink-0">{name}</span>
                  <span>{desc}</span>
                </div>
              ))}
            </div>

            <h3 className="font-bold text-foreground mt-4">4.1 Promokodlar</h3>
            <p>
              Obunalar promokodlar orqali faollashtiriladi. Har bir promokod belgilangan muddat, 
              faollashtirish cheklovi va obuna darajasiga ega.
            </p>

            <h3 className="font-bold text-foreground mt-4">4.2 Referral dasturi</h3>
            <p>
              Har bir taklif qilingan do'st uchun <strong>+5 ta AI so'rov</strong> va <strong>+1 ta doska</strong> limiti 
              qo'shiladi. Referral bonuslari har oyda qayta tiklanadi.
            </p>

            <h3 className="font-bold text-foreground mt-4">4.3 Xizmat o'zgarishlari</h3>
            <p>
              Biz obuna rejalarining tarkibi, narxi va cheklovlarini o'zgartirish huquqini saqlaymiz. 
              O'zgarishlar haqida oldindan xabar beriladi.
            </p>
          </Section>

          {/* 5 */}
          <Section num="5" title="Tayyorgarlik darslari">
            <p>
              Platforma IELTS, SAT, DTM va AP imtihonlariga bosqichma-bosqich tayyorgarlik materiallarini taqdim etadi. 
              Materiallar matnli darslar va mashq testlaridan iborat.
            </p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Boshlang'ich darslar barcha foydalanuvchilar uchun bepul</li>
              <li>Ilg'or materiallar Premium va Elite obunachilarga ochiq</li>
              <li>O'quv jarayoni avtomatik kuzatiladi va progress saqlanadi</li>
              <li>Tayyorgarlik materiallari axborot maqsadida taqdim etiladi — rasmiy imtihon natijalariga kafolat berilmaydi</li>
            </ul>
          </Section>

          {/* 6 */}
          <Section num="6" title="Doska va cloud sinxronizatsiya">
            <h3 className="font-bold text-foreground">6.1 Doska funksiyasi</h3>
            <p>
              Doska — foydalanuvchilarga o'quv materiallarini tashkil qilish, yozuvlar yozish, chizish, 
              widgetlardan foydalanish va tashqi veb-saytlarni embed qilish imkonini beruvchi interaktiv ish maydoni.
            </p>

            <h3 className="font-bold text-foreground mt-4">6.2 Cloud sinxronizatsiya</h3>
            <p>
              Doska ma'lumotlari avval qurilmangizda (localStorage), keyin bulutga sinxronizatsiya qilinadi. 
              Biz ma'lumotlarning yo'qolmasligini kafolatlashga harakat qilamiz, ammo texnik nosozliklar sababli 
              ma'lumotlar yo'qolishi mumkin — buning uchun Platforma javobgar emas.
            </p>

            <h3 className="font-bold text-foreground mt-4">6.3 Web Embed cheklovlari</h3>
            <p>
              Web Embed widgeti faqat <strong>ruxsat etilgan domenlar</strong>dagi saytlarni embed qilishga ruxsat beradi 
              (Google Docs, Canva, YouTube, Khan Academy, GeoGebra, Desmos, PhET va boshqalar). 
              Boshqa saytlar texnik jihatdan bloklangan.
            </p>

            <h3 className="font-bold text-foreground mt-4">6.4 Doska limiti</h3>
            <p>
              Oylik doska yaratish limiti obuna rejangizga bog'liq (Free: 3, Premium: 10, Elite: 30). 
              Limitlar har oy boshida qayta tiklanadi.
            </p>
          </Section>

          {/* 7 */}
          <Section num="7" title="Foydalanuvchi kontenti va intellektual mulk">
            <h3 className="font-bold text-foreground">7.1 Sizning kontentingiz</h3>
            <p>
              Siz yaratgan kontent — insholar, doska yozuvlari, AI suhbatlari — sizga tegishli bo'lib qoladi. 
              Platformadan foydalanish orqali siz EduPath ga ushbu kontentni xizmatni ta'minlash maqsadida 
              saqlash va qayta ishlash uchun cheklangan litsenziya berasiz.
            </p>

            <h3 className="font-bold text-foreground mt-4">7.2 Platforma kontenti</h3>
            <p>
              Platformaning dizayni, kodi, test materiallari, tayyorgarlik darslari va boshqa original kontenti 
              EduPath ga tegishli. Ularni ruxsatsiz nusxalash, tarqatish yoki tijorat maqsadida ishlatish taqiqlanadi.
            </p>

            <h3 className="font-bold text-foreground mt-4">7.3 Foydalanuvchi javobgarligi</h3>
            <p>
              Doska, insho va boshqa bo'limlar orqali yaratilgan barcha kontent uchun 
              <strong> foydalanuvchi to'liq javobgar</strong>. Noqonuniy, haqoratli yoki mualliflik huquqini 
              buzuvchi kontentni joylashtirish taqiqlanadi.
            </p>
          </Section>

          {/* 8 */}
          <Section num="8" title="Mualliflik huquqi va DMCA">
            <p>
              EduPath mualliflik huquqini hurmat qiladi. Platformada himoyalangan materiallarni ruxsatsiz 
              joylashtirish qat'iyan taqiqlanadi.
            </p>

            <h3 className="font-bold text-foreground mt-4">8.1 Shikoyat tartibi</h3>
            <p>Mualliflik huquqingiz buzilganini aniqlasangiz, quyidagilarni yuboring:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Himoyalangan asarning tavsifi va egalik huquqini tasdiqlovchi dalillar</li>
              <li>Buzuvchi kontentning aniq joylashuvi</li>
              <li>To'liq ism va aloqa ma'lumotlari</li>
              <li>Yozma tasdiqlash</li>
            </ul>

            <h3 className="font-bold text-foreground mt-4">8.2 Ko'rib chiqish</h3>
            <p>
              To'g'ri tuzilgan shikoyat olingandan so'ng, <strong>5 ish kuni ichida</strong> ko'rib chiqamiz. 
              Takroriy buzilishlar hisobning to'xtatilishiga olib keladi.
            </p>
          </Section>

          {/* 9 */}
          <Section num="9" title="Uchinchi tomon xizmatlari">
            <p>Platforma quyidagi tashqi xizmatlardan foydalanadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>YouTube</strong> — video darsliklar (YouTube foydalanish shartlari qo'llaniladi)</li>
              <li><strong>AI modellari</strong> — uchinchi tomon AI provayderlari orqali</li>
              <li><strong>Embed xizmatlari</strong> — GeoGebra, Desmos, PhET, Khan Academy va boshqalar</li>
            </ul>
            <p className="mt-2">
              Uchinchi tomon xizmatlarining uzluksiz ishlashi va ma'lumotlarining to'g'riligi uchun javobgar emasmiz.
            </p>
          </Section>

          {/* 10 */}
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

          {/* 11 */}
          <Section num="11" title="Xizmat mavjudligi va javobgarlik cheklovi">
            <h3 className="font-bold text-foreground">11.1 Xizmat mavjudligi</h3>
            <p>
              Platforma "boricha" va "mavjud bo'lgancha" asosida taqdim etiladi. Uzluksiz, xatosiz ishlashni kafolatlamaymiz.
            </p>

            <h3 className="font-bold text-foreground mt-4">11.2 Javobgarlik cheklovi</h3>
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

          {/* 12 */}
          <Section num="12" title="Hisobni to'xtatish va o'chirish">
            <p>
              <strong>Platforma tomonidan:</strong> Shartlar buzilgan, suiiste'mol qilingan yoki shubhali faoliyat 
              aniqlangan taqdirda hisob ogohlantirishsiz to'xtatilishi yoki o'chirilishi mumkin.
            </p>
            <p>
              <strong>Foydalanuvchi tomonidan:</strong> Istalgan vaqtda hisobingizni o'chirishni so'rashingiz mumkin. 
              Barcha shaxsiy ma'lumotlar va kontent <strong>30 kun ichida</strong> serverlardan o'chiriladi.
            </p>
          </Section>

          {/* 13 */}
          <Section num="13" title="Qo'llaniladigan qonunchilik">
            <p>Ushbu Shartlar quyidagi qonunlarga muvofiq tartibga solinadi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>O'zbekiston Respublikasining "Shaxsga doir ma'lumotlar to'g'risida"gi qonuni</li>
              <li>O'zbekiston Respublikasining Fuqarolik kodeksi</li>
              <li>O'zbekiston Respublikasining "Axborotlashtirish to'g'risida"gi qonuni</li>
              <li>O'zbekiston Respublikasining "Mualliflik huquqi va turdosh huquqlar to'g'risida"gi qonuni</li>
            </ul>
            <p className="mt-2">
              Nizolar avvalo muzokaralar orqali hal qilinadi. Natija bermaganida, 
              O'zbekiston Respublikasi sudlarida ko'rib chiqiladi.
            </p>
          </Section>

          {/* 14 */}
          <Section num="14" title="Shartlarni o'zgartirish">
            <p>
              Biz ushbu Shartlarni istalgan vaqtda o'zgartirish huquqiga egamiz. 
              Muhim o'zgarishlar haqida Platformada yoki email orqali xabar beriladi. 
              O'zgarishlardan keyin foydalanishni davom ettirsangiz, yangi Shartlarga rozilik bildirgan hisoblanasiz.
            </p>
          </Section>

          {/* 15 */}
          <Section num="15" title="Aloqa">
            <p>Shartlar yoki Platforma bo'yicha savollar uchun:</p>
            <div className="border-2 border-foreground p-4 inline-block">
              <p className="font-bold text-foreground">
                Telegram: <a href="https://t.me/akbariouz" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">@akbariouz</a>
              </p>
            </div>
          </Section>
        </motion.div>
      </div>
    </div>
  );
}