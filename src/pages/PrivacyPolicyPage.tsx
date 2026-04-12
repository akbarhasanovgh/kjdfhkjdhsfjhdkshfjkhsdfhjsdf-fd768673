import { motion } from "framer-motion";

import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSEO } from "@/hooks/useSEO";
import edupathLogo from "@/assets/edupath-logo.png";
import { cn } from "@/lib/utils";
import { ArrowLeft, Shield } from "@phosphor-icons/react";

export default function PrivacyPolicyPage() {
  useSEO({
    title: "Maxfiylik siyosati — EduPath",
    description: "EduPath platformasi maxfiylik siyosati. Shaxsiy ma'lumotlaringiz qanday to'planishi, ishlatilishi va himoya qilishini bilib oling.",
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
                Maxfiylik siyosati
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
              Ushbu Maxfiylik siyosati EduPath platformasi ("Platforma", "biz") sizning shaxsiy 
              ma'lumotlaringizni qanday to'plashi, ishlatishi, saqlashi va himoya qilishini tushuntiradi. 
              Platformadan foydalanish orqali siz ushbu siyosatga rozilik bildirasiz.
            </p>
          </div>

          {/* 1 */}
          <Section num="1" title="To'planadigan ma'lumotlar">
            <h3 className="font-bold text-foreground">1.1 Ro'yxatdan o'tish</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>To'liq ism</li>
              <li>Elektron pochta manzili</li>
              <li>Parol (shifrlangan holda saqlanadi — hech kim ko'ra olmaydi)</li>
            </ul>

            <h3 className="font-bold text-foreground mt-4">1.2 Profil ma'lumotlari (ixtiyoriy)</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Yosh, mamlakat, sinf darajasi</li>
              <li>Ta'lim sohasi va maqsadli mamlakatlar</li>
              <li>SAT, IELTS, TOEFL ballari</li>
              <li>Qo'shimcha faoliyatlar ro'yxati</li>
              <li>Profil rasmi (avatar)</li>
            </ul>
            <p className="text-xs text-muted-foreground">
              Profil ma'lumotlari AI tavsiyalarini shaxsiylashtirish uchun ishlatiladi. 
              Kiritilmasa ham platformaning asosiy funksiyalari ishlaydi.
            </p>

            <h3 className="font-bold text-foreground mt-4">1.3 Foydalanish ma'lumotlari</h3>
            <p>Platforma faoliyatingiz davomida avtomatik qayd etiladi:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>IELTS/SAT/DTM/AP tayyorgarlik darslari va progress</li>
              <li>Mock test natijalari va samaradorlik ko'rsatkichlari</li>
              <li>AI Maslahatchi va AI Tutor suhbat tarixi</li>
              <li>Doska (whiteboard) ma'lumotlari — cloud sinxronizatsiya</li>
              <li>Insholar va insho tahlili natijalari</li>
              <li>Kurslarni ko'rish jarayoni (Study Hub)</li>
              <li>Saqlangan universitetlar va tanlovlar</li>
            </ul>

            <h3 className="font-bold text-foreground mt-4">1.4 Qurilma va texnik ma'lumotlar</h3>
            <div className="border-l-4 border-accent pl-4 py-2 bg-accent/5">
              <p className="font-bold text-foreground text-sm">Suiiste'molning oldini olish maqsadida:</p>
              <ul className="list-disc pl-6 space-y-1 mt-2">
                <li><strong>Qurilma barmoq izi</strong> — brauzer xususiyatlaridan hosil qilingan anonim identifikator</li>
                <li><strong>IP manzil</strong> — tarmoq manzili</li>
                <li><strong>User Agent</strong> — brauzer turi va versiyasi</li>
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                Bu ma'lumotlar faqat soxta hisoblarni aniqlash uchun ishlatiladi va shaxsingiz bilan bog'lanmaydi.
              </p>
            </div>
          </Section>

          {/* 2 */}
          <Section num="2" title="Ma'lumotlardan foydalanish maqsadlari">
            <div className="space-y-2">
              {[
                ["Hisobni yaratish va boshqarish", "Ism, email, parol"],
                ["AI tavsiyalarini shaxsiylashtirish", "Profil, test ballari, faoliyatlar"],
                ["Tayyorgarlik jarayonini kuzatish", "IELTS/SAT/DTM/AP darslari, test natijalari"],
                ["Doska ma'lumotlarini sinxronizatsiya", "Board kontenti, widgetlar"],
                ["Insho tahlili", "Insho matni, AI natijasi"],
                ["Suiiste'molning oldini olish", "Qurilma barmoq izi, IP"],
                ["Platformani takomillashtirish", "Anonim foydalanish statistikasi"],
              ].map(([purpose, data]) => (
                <div key={purpose} className="flex gap-3 py-2 border-b border-foreground/5 last:border-0">
                  <span className="font-bold text-foreground min-w-[200px] shrink-0">{purpose}</span>
                  <span>{data}</span>
                </div>
              ))}
            </div>
            <p className="font-bold text-foreground mt-4">
              Biz ma'lumotlaringizdan reklama yoki marketing maqsadlarida foydalanmaymiz.
            </p>
          </Section>

          {/* 3 */}
          <Section num="3" title="AI xizmatlarida ma'lumotlardan foydalanish">
            <p>Platformadagi AI funksiyalari (AI Maslahatchi, AI Tutor, Insho tahlili, Qo'shimcha faoliyat tahlili) dan foydalanganingizda:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Profil ma'lumotlaringiz va yozgan so'rovingiz AI modeliga yuboriladi</li>
              <li>AI javoblari qayta ishlash uchun ishonchli uchinchi tomon provayderlariga uzatiladi</li>
              <li>AI suhbat tarixi faqat siz uchun ko'rinadi</li>
              <li>Barcha AI so'rovlar oylik limit bilan cheklanadi (Free: 10, Premium: 50, Elite: 100)</li>
            </ul>
            <div className="border-2 border-foreground/10 p-4 bg-secondary/30 mt-2">
              <p className="text-xs">
                <strong>Muhim:</strong> AI tavsiyalari faqat ma'lumot berish maqsadida taqdim etiladi va 
                professional maslahat o'rnini bosmaydi. AI javoblarining to'g'riligiga kafolat berilmaydi.
              </p>
            </div>
          </Section>

          {/* 4 */}
          <Section num="4" title="Ma'lumotlarni almashish">
            <div className="border-2 border-accent p-4 bg-accent/5">
              <p className="font-black text-foreground uppercase text-sm">
                Biz shaxsiy ma'lumotlaringizni sotmaymiz, ijaraga bermaymiz yoki tijorat maqsadida uchinchi tomonlarga bermaymiz.
              </p>
            </div>
            <p className="mt-3">Ma'lumotlar faqat quyidagi hollarda almashilishi mumkin:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Texnik xizmat ko'rsatuvchilar:</strong> Bulutli hosting, ma'lumotlar bazasi va AI qayta ishlash. 
                Ular faqat xizmatni ta'minlash uchun zarur darajada kirish huquqiga ega.
              </li>
              <li>
                <strong>Qonuniy talab:</strong> O'zbekiston Respublikasi qonunchiligi yoki vakolatli davlat organlari talab qilgan hollarda.
              </li>
            </ul>
          </Section>

          {/* 5 */}
          <Section num="5" title="Ma'lumotlarni saqlash va xavfsizlik">
            <h3 className="font-bold text-foreground">5.1 Saqlash</h3>
            <p>Ma'lumotlar xavfsiz bulutli infratuzilmada saqlanadi. Serverlar jismonan O'zbekiston hududida joylashmasligi mumkin.</p>

            <h3 className="font-bold text-foreground mt-4">5.2 Xavfsizlik choralari</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Parollar bir tomonlama shifrlangan (bcrypt) — hech kim ko'ra olmaydi</li>
              <li>Barcha ma'lumotlar HTTPS (TLS) orqali shifrlangan kanalda uzatiladi</li>
              <li>Row Level Security (RLS) — har bir foydalanuvchi faqat o'z ma'lumotlarini ko'radi</li>
              <li>Email tasdiqlash tizimi: 60 soniya kutish, soatiga 3 ta cheklov</li>
              <li>Oqib chiqqan parollarni aniqlash (HIBP) tekshiruvi faol</li>
              <li>AI so'rovlarda 10 soniyalik rate limit</li>
            </ul>

            <h3 className="font-bold text-foreground mt-4">5.3 Kafolat</h3>
            <p>
              Biz oqilona texnik va tashkiliy himoya choralarini qo'llaymiz, ammo hech qanday tizim 100% xavfsiz emas.
            </p>
          </Section>

          {/* 6 */}
          <Section num="6" title="Saqlash muddati">
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Hisob ma'lumotlari:</strong> hisob faol bo'lgan butun muddat</li>
              <li><strong>Tayyorgarlik progressi:</strong> hisob faol bo'lgan muddat</li>
              <li><strong>Doska ma'lumotlari:</strong> hisob faol bo'lgan muddat (cloud sinxronizatsiya)</li>
              <li><strong>Qurilma identifikatsiyasi:</strong> suiiste'mol maqsadida cheksiz</li>
              <li><strong>Anonim statistika:</strong> cheksiz</li>
            </ul>
            <p className="mt-2">
              Hisob o'chirilganda barcha shaxsiy ma'lumotlar <strong>30 kun ichida</strong> serverlardan o'chiriladi.
            </p>
          </Section>

          {/* 7 */}
          <Section num="7" title="Sizning huquqlaringiz">
            <p>O'zbekiston Respublikasining "Shaxsga doir ma'lumotlar to'g'risida"gi qonuniga muvofiq:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Kirish:</strong> qanday ma'lumotlaringiz saqlanayotganini bilish</li>
              <li><strong>Tuzatish:</strong> noto'g'ri ma'lumotlarni o'zgartirish</li>
              <li><strong>O'chirish:</strong> hisob va barcha ma'lumotlarning o'chirilishini so'rash</li>
              <li><strong>Cheklash:</strong> ma'lumotlarni qayta ishlashni cheklash</li>
              <li><strong>E'tiroz:</strong> ma'lum maqsadlarda ishlatilishiga e'tiroz bildirish</li>
            </ul>
            <p>So'rovlarga <strong>15 ish kuni</strong> ichida javob beramiz.</p>
          </Section>

          {/* 8 */}
          <Section num="8" title="Cookie va mahalliy saqlash">
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Autentifikatsiya tokenlari:</strong> tizimga kirish holatini saqlash (zaruriy)</li>
              <li><strong>localStorage:</strong> mavzu sozlamalari, doska ma'lumotlari, til afzalliklari</li>
              <li><strong>IndexedDB:</strong> doska chizmalari va widgetlar (oflayn ishlash uchun)</li>
            </ul>
            <p className="font-bold text-foreground">
              Reklama yoki kuzatish maqsadidagi cookie-fayllardan foydalanmaymiz.
            </p>
          </Section>

          {/* 9 */}
          <Section num="9" title="Foydalanuvchi yaratgan kontent">
            <p>Doska (whiteboard), insho va boshqa foydalanuvchi kontenti uchun:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Foydalanuvchi o'zi yaratgan barcha kontent uchun <strong>to'liq javobgar</strong></li>
              <li>Mualliflik huquqini buzuvchi kontent uchun DMCA tartibida shikoyat qilish mumkin</li>
              <li>Noqonuniy yoki zararli kontent aniqlansa, hisob ogohlantirish yoki to'xtatilishi mumkin</li>
            </ul>
          </Section>

          {/* 10 */}
          <Section num="10" title="Voyaga yetmaganlar">
            <p>
              Platforma asosan 14–18 yosh orasidagi o'quvchilar uchun mo'ljallangan. 
              <strong> 16 yoshdan kichik</strong> foydalanuvchilar faqat ota-onasi yoki qonuniy vasiysi roziligiga 
              ega bo'lgan holda foydalanishlari mumkin.
            </p>
            <p>
              16 yoshdan kichik shaxs ota-ona roziligisiz aniqlansa, hisob va ma'lumotlari darhol o'chiriladi.
            </p>
          </Section>

          {/* 11 */}
          <Section num="11" title="Siyosatni o'zgartirish">
            <p>
              Biz ushbu siyosatni istalgan vaqtda yangilash huquqiga egamiz. 
              Muhim o'zgarishlar haqida Platformada yoki email orqali xabar beriladi. 
              O'zgarishlardan keyin foydalanishni davom ettirsangiz, yangi siyosatga rozilik bildirgan hisoblanasiz.
            </p>
          </Section>

          {/* 12 */}
          <Section num="12" title="Aloqa">
            <p>Ma'lumotlaringiz bilan bog'liq savollar uchun:</p>
            <div className="border-2 border-foreground p-4 inline-block">
              <p className="font-bold text-foreground">
                Telegram: <a href="https://t.me/akbariouz" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">@akbariouz</a>
              </p>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Javobimizdan qoniqmasangiz, O'zbekiston Respublikasining shaxsiy ma'lumotlarni himoya qilish 
              bo'yicha vakolatli organiga murojaat qilish huquqingiz bor.
            </p>
          </Section>
        </motion.div>
      </div>
    </div>
  );
}