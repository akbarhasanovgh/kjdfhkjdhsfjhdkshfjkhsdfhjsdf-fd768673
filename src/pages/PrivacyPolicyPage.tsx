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
            <p className="text-muted-foreground">Kuchga kirgan sana: 2026-yil 1-yanvar</p>

            <p>
              Ushbu Maxfiylik siyosati EduPath platformasi (keyingi o'rinlarda — "Platforma", "biz") sizning shaxsiy 
              ma'lumotlaringizni qanday to'plashi, ishlatishi, saqlashi va himoya qilishini batafsil tushuntiradi. 
              Platformadan foydalanish orqali siz ushbu siyosatga rozilik bildirasiz.
            </p>

            {/* ============ 1. TO'PLANADIGAN MA'LUMOTLAR ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">1. Qanday ma'lumotlar to'planadi</h2>
              
              <h3 className="text-lg font-medium">1.1 Ro'yxatdan o'tish ma'lumotlari</h3>
              <p>Hisob yaratishda quyidagi ma'lumotlar to'planadi:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>To'liq ism</li>
                <li>Elektron pochta manzili</li>
                <li>Parol (shifrlangan holda saqlanadi)</li>
              </ul>

              <h3 className="text-lg font-medium">1.2 Profil ma'lumotlari</h3>
              <p>Siz ixtiyoriy ravishda quyidagilarni kiritishingiz mumkin:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Yosh va yashash mamlakati</li>
                <li>Sinf darajasi</li>
                <li>Ta'lim sohasi va maqsadli mamlakatlar</li>
                <li>SAT, IELTS, TOEFL ballari</li>
                <li>Qo'shimcha faoliyatlar ro'yxati</li>
                <li>Profil rasmi</li>
              </ul>
              <p className="text-sm text-muted-foreground">
                Ushbu ma'lumotlar AI tavsiyalarining sifatini oshirish maqsadida ishlatiladi. Ular kiritilmasa ham 
                Platformaning asosiy funksiyalaridan foydalanish mumkin.
              </p>

              <h3 className="text-lg font-medium">1.3 Foydalanish ma'lumotlari</h3>
              <p>Platforma faoliyatingiz davomida avtomatik ravishda quyidagilar qayd etiladi:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Tashrif buyurilgan sahifalar va foydalanilgan funksiyalar</li>
                <li>Kurslarni ko'rish va tugatish jarayoni</li>
                <li>Sinov test natijalari va samaradorlik ko'rsatkichlari</li>
                <li>AI Ustoz bilan suhbat tarixi</li>
                <li>Daftar eslatmalari va saqlangan kontentlar</li>
                <li>Bellashuv (battle) natijalari va statistikasi</li>
                <li>Lug'at qidiruv tarixi</li>
              </ul>

              <h3 className="text-lg font-medium">1.4 Qurilma va texnik ma'lumotlar</h3>
              <div className="bg-yellow-brand/10 p-4 rounded-lg border border-yellow-brand/30">
                <p className="font-bold">Qurilma identifikatsiyasi haqida:</p>
                <p className="mt-2">
                  Suiiste'molning oldini olish maqsadida Platforma quyidagi texnik ma'lumotlarni to'playdi:
                </p>
                <ul className="list-disc pl-6 space-y-2 mt-2">
                  <li><strong>Qurilma "barmoq izi" (device fingerprint)</strong> — brauzer va qurilma xususiyatlari asosida hosil qilingan anonim identifikator</li>
                  <li><strong>IP manzil</strong> — tarmoq manzili</li>
                  <li><strong>Brauzer ma'lumotlari (User Agent)</strong> — brauzer turi va versiyasi</li>
                </ul>
                <p className="mt-2 text-sm">
                  Ushbu ma'lumotlar faqat bir shaxsning ko'p sonli soxta hisoblar yaratishini aniqlash maqsadida 
                  ishlatiladi va shaxsiy ma'lumotlaringiz bilan bog'lanmaydi.
                </p>
              </div>
            </section>

            {/* ============ 2. MAQSAD ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">2. Ma'lumotlardan foydalanish maqsadlari</h2>
              <p>Sizning ma'lumotlaringiz quyidagi maqsadlarda ishlatiladi:</p>
              
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 pr-4 font-semibold">Maqsad</th>
                      <th className="text-left py-2 font-semibold">Ishlatiluvchi ma'lumotlar</th>
                    </tr>
                  </thead>
                  <tbody className="space-y-2">
                    <tr className="border-b">
                      <td className="py-2 pr-4">Hisobingizni yaratish va boshqarish</td>
                      <td className="py-2">Ism, email, parol</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-2 pr-4">AI tavsiyalarini shaxsiylashtirish</td>
                      <td className="py-2">Profil ma'lumotlari, test ballari, faoliyatlar</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-2 pr-4">O'quv jarayonini kuzatish</td>
                      <td className="py-2">Kurs va test natijalari</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-2 pr-4">Suiiste'molning oldini olish</td>
                      <td className="py-2">Qurilma barmoq izi, IP manzil</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-2 pr-4">Platformani takomillashtirish</td>
                      <td className="py-2">Foydalanish statistikasi (anonim)</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-2 pr-4">Xizmatga oid muhim xabarlar</td>
                      <td className="py-2">Elektron pochta</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="font-medium mt-4">
                Biz sizning ma'lumotlaringizdan reklama yoki marketing maqsadlarida <strong>foydalanmaymiz</strong>.
              </p>
            </section>

            {/* ============ 3. AI VA MA'LUMOTLAR ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">3. AI xizmatlarida ma'lumotlardan foydalanish</h2>
              <p>AI funksiyalaridan foydalanganingizda:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Sizning profil ma'lumotlaringiz va yozgan xabaringiz AI modeliga yuboriladi</li>
                <li>Qo'shimcha faoliyat tahlilida faoliyatingiz va profil ma'lumotlaringiz tahlil uchun uzatiladi</li>
                <li>AI javoblari Platforma serverlarida saqlanmaydi (faqat suhbat tarixi siz uchun ko'rinadi)</li>
              </ul>

              <div className="bg-muted/50 p-4 rounded-lg border">
                <p className="font-bold">AI modellari haqida:</p>
                <p className="mt-2">
                  Platforma uchinchi tomon AI modellaridan foydalanadi. Sizning so'rovlaringiz qayta ishlash uchun 
                  ushbu xizmat ko'rsatuvchilarga uzatiladi. Biz faqat ishonchli va xavfsizlik siyosatiga ega 
                  provayderlar bilan ishlaymiz.
                </p>
              </div>
            </section>

            {/* ============ 4. MA'LUMOTLARNI ALMASHISH ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">4. Ma'lumotlarni almashish</h2>
              
              <p className="font-bold text-lg">Biz shaxsiy ma'lumotlaringizni sotmaymiz, ijaraga bermaymiz yoki tijorat maqsadida uchinchi tomonlarga bermaymiz.</p>
              
              <p>Ma'lumotlar faqat quyidagi hollarda almashilishi mumkin:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  <strong>Texnik xizmat ko'rsatuvchilar:</strong> Bulutli hosting, ma'lumotlar bazasi va AI qayta ishlash 
                  xizmatlari. Ular sizning ma'lumotlaringizga faqat xizmatni ta'minlash uchun zarur bo'lgan darajada kirish huquqiga ega
                </li>
                <li>
                  <strong>Qonuniy talab:</strong> O'zbekiston Respublikasi qonunchiligi yoki vakolatli davlat organlari 
                  talab qilgan hollarda
                </li>
              </ul>
            </section>

            {/* ============ 5. SAQLASH VA XAVFSIZLIK ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">5. Ma'lumotlarni saqlash va xavfsizlik</h2>
              
              <h3 className="text-lg font-medium">5.1 Saqlash joyi</h3>
              <p>
                Ma'lumotlar xavfsiz bulutli infratuzilmada saqlanadi. Serverlar jismonan O'zbekiston hududida 
                joylashmasligi mumkin.
              </p>

              <h3 className="text-lg font-medium">5.2 Xavfsizlik choralari</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li>Parollar shifrlangan holda saqlanadi (hech kim, shu jumladan biz ham sizning parolingizni ko'ra olmaymiz)</li>
                <li>Barcha ma'lumotlar HTTPS orqali shifrlangan kanalda uzatiladi</li>
                <li>Foydalanuvchi ma'lumotlariga kirish Row Level Security (RLS) siyosatlari bilan cheklanadi</li>
                <li>Har bir foydalanuvchi faqat o'z ma'lumotlarini ko'rishi va tahrirlashi mumkin</li>
              </ul>

              <h3 className="text-lg font-medium">5.3 Xavfsizlik kafolati</h3>
              <p>
                Biz oqilona texnik va tashkiliy himoya choralarini qo'llaymiz, ammo hech qanday tizim 100% xavfsiz emas. 
                Biz mutlaq xavfsizlikni kafolatlashimiz mumkin emas.
              </p>
            </section>

            {/* ============ 6. SAQLASH MUDDATI ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">6. Ma'lumotlarni saqlash muddati</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Hisob ma'lumotlari:</strong> hisobingiz faol bo'lgan butun muddat davomida</li>
                <li><strong>O'quv jarayoni:</strong> hisobingiz faol bo'lgan muddat davomida</li>
                <li><strong>Qurilma identifikatsiyasi:</strong> suiiste'molni aniqlash maqsadida cheksiz muddatga</li>
                <li><strong>Foydalanish statistikasi:</strong> anonim holga keltirilgandan so'ng cheksiz</li>
              </ul>
              <p>
                Hisob o'chirilganda barcha shaxsiy ma'lumotlar 30 kun ichida serverlardan o'chiriladi. 
                Qonuniy majburiyatlar bilan bog'liq ma'lumotlar qonun talab qilgan muddatga saqlanishi mumkin.
              </p>
            </section>

            {/* ============ 7. HUQUQLAR ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">7. Sizning huquqlaringiz</h2>
              <p>O'zbekiston Respublikasining "Shaxsga doir ma'lumotlar to'g'risida"gi qonuniga muvofiq sizda quyidagi huquqlar mavjud:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Kirish huquqi:</strong> qanday ma'lumotlaringiz saqlanayotganini bilish</li>
                <li><strong>Tuzatish huquqi:</strong> noto'g'ri ma'lumotlarni tuzatishni so'rash</li>
                <li><strong>O'chirish huquqi:</strong> hisobingiz va barcha ma'lumotlaringizning o'chirilishini so'rash</li>
                <li><strong>Cheklash huquqi:</strong> ma'lumotlaringizni qayta ishlashni cheklashni so'rash</li>
                <li><strong>E'tiroz huquqi:</strong> ma'lumotlaringizning ma'lum maqsadlarda ishlatilishiga e'tiroz bildirish</li>
              </ul>
              <p>
                Ushbu huquqlardan foydalanish uchun Platformadagi rasmiy aloqa kanallari orqali murojaat qiling. 
                Biz so'rovlarga 15 ish kuni ichida javob beramiz.
              </p>
            </section>

            {/* ============ 8. COOKIE ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">8. Cookie-fayllar va mahalliy saqlash</h2>
              <p>Platforma quyidagi texnologiyalardan foydalanadi:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Autentifikatsiya cookie-fayllari:</strong> tizimga kirish holatini saqlash uchun (zaruriy)</li>
                <li><strong>Mahalliy saqlash (localStorage):</strong> mavzu sozlamalari va foydalanuvchi afzalliklarini saqlash uchun</li>
              </ul>
              <p>
                Biz reklama yoki kuzatish maqsadidagi cookie-fayllardan <strong>foydalanmaymiz</strong>.
              </p>
            </section>

            {/* ============ 9. BOLALAR ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">9. Voyaga yetmaganlar maxfiyligi</h2>
              <p>
                Platforma asosan 14-18 yosh orasidagi o'quvchilar uchun mo'ljallangan. 
                16 yoshdan kichik foydalanuvchilar faqat ota-onasi yoki qonuniy vasiysi roziligiga ega bo'lgan holda 
                Platformadan foydalanishlari mumkin.
              </p>
              <p>
                Agar biz 16 yoshdan kichik shaxs ota-ona roziligisiz ro'yxatdan o'tganini aniqsak, 
                uning hisobi va ma'lumotlari zudlik bilan o'chiriladi.
              </p>
            </section>

            {/* ============ 10. O'ZGARISHLAR ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">10. Siyosatni o'zgartirish</h2>
              <p>
                Biz ushbu Maxfiylik siyosatini istalgan vaqtda yangilash huquqiga egamiz. 
                Muhim o'zgarishlar haqida Platformada yoki elektron pochta orqali xabar beriladi. 
                O'zgarishlardan keyin Platformadan foydalanishni davom ettirsangiz, yangi siyosatga rozilik 
                bildirgan hisoblanasiz.
              </p>
            </section>

            {/* ============ 11. ALOQA ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">11. Aloqa va shikoyatlar</h2>
              <p>
                Ma'lumotlaringiz bilan bog'liq savollar, so'rovlar yoki shikoyatlar uchun quyidagi kanal orqali murojaat qiling:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Telegram: <a href="https://t.me/akbariouz" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">@akbariouz</a></li>
              </ul>
              <p>
                Agar javobimizdan qoniqmasangiz, O'zbekiston Respublikasining shaxsiy ma'lumotlarni himoya qilish 
                bo'yicha vakolatli organiga murojaat qilish huquqingiz bor.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}