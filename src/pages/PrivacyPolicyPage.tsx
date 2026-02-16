import { motion } from "framer-motion";
import { GraduationCap, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Link to="/auth?mode=signup">
            <Button variant="ghost" size="sm" className="mb-6">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Ro'yxatdan o'tishga qaytish
            </Button>
          </Link>

          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold">Maxfiylik siyosati</h1>
          </div>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-6">
            <p className="text-muted-foreground">Oxirgi yangilanish: 2026-yil yanvar</p>

            <p>
              EduPath ("biz") platformasiga xush kelibsiz. Biz sizning maxfiyligingizni hurmat qilamiz va shaxsiy ma'lumotlaringizni himoya qilishga intilamiz. Ushbu Maxfiylik siyosati bizning AI asosidagi ta'lim platformamizdan foydalanganingizda ma'lumotlaringizni qanday to'plashimiz, ishlatishimiz, saqlashimiz va himoya qilishimizni tushuntiradi.
            </p>

            <p>EduPath dan foydalanish orqali siz ushbu Maxfiylik siyosatiga rozilik bildirasiz.</p>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">1. Biz to'playdigan ma'lumotlar</h2>
              
              <h3 className="text-lg font-medium">1.1 Shaxsiy ma'lumotlar</h3>
              <p>Biz quyidagi ma'lumotlarni to'plashimiz mumkin:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Elektron pochta manzili</li>
                <li>To'liq ism</li>
                <li>Ta'lim tarixi va akademik ballar (SAT, IELTS, TOEFL va boshqalar)</li>
                <li>Maqsadli mamlakatlar, universitetlar va ta'lim sohalari</li>
                <li>Yosh va yashash mamlakati</li>
              </ul>

              <h3 className="text-lg font-medium">1.2 Foydalanish ma'lumotlari</h3>
              <p>Platformadagi faoliyatingiz bilan bog'liq ma'lumotlarni to'plashimiz mumkin:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Tashrif buyurilgan sahifalar va foydalanilgan funksiyalar</li>
                <li>O'quv jarayoni va kurslarni tugatish holati</li>
                <li>Sinov testlari natijalari va samaradorlik ko'rsatkichlari</li>
                <li>Eslatmalar, saqlangan kontent va AI bilan muloqotlar</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">2. Ma'lumotlaringizdan qanday foydalanamiz</h2>
              <p>Biz ma'lumotlaringizdan quyidagi maqsadlarda foydalanamiz:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Shaxsiy ta'limiy va universitetga oid tavsiyalar berish</li>
                <li>AI asosidagi tahlil va maslahat funksiyalarini ta'minlash</li>
                <li>Platforma samaradorligini va foydalanuvchi tajribasini yaxshilash</li>
                <li>Muhim xizmatga oid yangilanishlarni yetkazish</li>
              </ul>
              <p className="font-medium">
                EduPath universitetga qabul qilinish, grantlar, vizalar yoki akademik natijalarni kafolatlamaydi.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">3. AI xizmatlari</h2>
              <p>Ba'zi funksiyalar sun'iy intellekt texnologiyalari yordamida ishlaydi.</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>AI tomonidan yaratilgan javoblar faqat ta'limiy va axborot maqsadlarida taqdim etiladi</li>
                <li>AI natijalari to'liqsiz yoki noto'g'ri bo'lishi mumkin</li>
                <li>AI asosidagi kontentga tayanib qabul qilingan qarorlar uchun foydalanuvchilar o'zlari javobgar</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">4. Ma'lumotlarni almashish va oshkor qilish</h2>
              <p>Biz shaxsiy ma'lumotlarni sotmaymiz.</p>
              <p>Biz faqat quyidagi hollarda cheklangan ma'lumotlarni almashishimiz mumkin:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Xizmat ko'rsatuvchilar:</strong> bulutli hosting, tahlil yoki AI qayta ishlashni ta'minlovchi ishonchli uchinchi tomonlar</li>
                <li><strong>Qonuniy majburiyatlar:</strong> qonun yoki vakolatli organlar talab qilganda</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">5. Ma'lumotlarni saqlash va xavfsizlik</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>Ma'lumotlar xavfsiz bulutli infratuzilmada saqlanadi</li>
                <li>Ma'lumotlarni himoya qilish uchun oqilona texnik va tashkiliy choralar qo'llaniladi</li>
                <li>Hech qanday tizim to'liq xavfsiz emas va biz mutlaq xavfsizlikni kafolatlashimiz mumkin emas</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">6. Ma'lumotlarni saqlash muddati</h2>
              <p>Biz shaxsiy ma'lumotlarni faqat quyidagi maqsadlar uchun zarur bo'lgan muddatda saqlaymiz:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Xizmatlarni taqdim etish</li>
                <li>Qonuniy majburiyatlarga rioya qilish</li>
                <li>Nizolarni hal qilish</li>
              </ul>
              <p>Siz istalgan vaqtda hisobingiz va tegishli ma'lumotlarning o'chirilishini so'rashingiz mumkin.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">7. Sizning huquqlaringiz</h2>
              <p>Sizda quyidagi huquqlar mavjud:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Shaxsiy ma'lumotlaringizga kirish va ularni yangilash</li>
                <li>Ma'lumotlaringizning o'chirilishini so'rash</li>
                <li>Zarur bo'lmagan xabarlardan voz kechish</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">8. Cookie-fayllar va tahlil</h2>
              <p>
                Biz autentifikatsiya va platforma funksiyalari uchun zarur cookie-fayllardan foydalanamiz.
                Foydalanish trendlarini tushunish va xizmatlarni yaxshilash uchun tahlil vositalari ishlatilishi mumkin.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">9. Bolalar maxfiyligi</h2>
              <p>
                EduPath oliy ta'limga tayyorlanayotgan talabalar uchun mo'ljallangan.
                Mahalliy qonun bo'yicha talab qilinadigan minimal yoshdan kichik foydalanuvchilar ota-onasining roziligini olishlari kerak.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">10. Siyosatni o'zgartirish</h2>
              <p>
                Biz ushbu Maxfiylik siyosatini vaqti-vaqti bilan yangilashimiz mumkin.
                Eng so'nggi versiya har doim Platformada mavjud bo'ladi.
              </p>
              <p>EduPath dan davomiy foydalanish yangilangan siyosatni qabul qilganingizni bildiradi.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">11. Biz bilan bog'lanish</h2>
              <p>
                Ushbu Maxfiylik siyosati bo'yicha savollaringiz bo'lsa, Platformada ko'rsatilgan rasmiy aloqa ma'lumotlari orqali biz bilan bog'laning.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}