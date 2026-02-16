import { motion } from "framer-motion";
import { GraduationCap, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function TermsOfServicePage() {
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
            <h1 className="text-3xl font-bold">Foydalanish shartlari (Ommaviy oferta)</h1>
          </div>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-6">
            <p className="text-muted-foreground">Oxirgi yangilanish: 2026-yil yanvar</p>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">1. Shartlarni qabul qilish</h2>
              <p>
                EduPath platformasiga ("Platforma") kirish yoki undan foydalanish orqali siz ushbu Foydalanish shartlarini ("Shartlar") qabul qilgan hisoblanasiz.
                Agar siz ushbu Shartlarga rozi bo'lmasangiz, Platformadan foydalanmasligingiz kerak.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">2. Xizmat tavsifi</h2>
              <p>EduPath — sun'iy intellektga asoslangan ta'limiy va axborot platformasi bo'lib, quyidagilarni taqdim etadi:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Universitetlar va grantlar haqida ma'lumot va tavsiyalar</li>
                <li>O'quv kurslari, sinov testlari va o'quv materiallari</li>
                <li>AI yordamida maslahat va tahlil vositalari</li>
                <li>Samaradorlik vositalari: daftarlar, vazifalar ro'yxati va odat kuzatuvchisi</li>
                <li>Ta'limiy bellashuvlar va interaktiv viktorinalar</li>
              </ul>
              <p>Barcha xizmatlar faqat ta'limiy va axborot maqsadlarida taqdim etiladi.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">3. Muhim ogohlantirish</h2>
              <div className="bg-muted/50 p-4 rounded-lg border">
                <p className="font-medium">EduPath hech qanday universitet, kollej yoki ta'lim muassasasi bilan aloqador emas.</p>
                <p className="mt-2">Biz quyidagilarni kafolatlamaymiz:</p>
                <ul className="list-disc pl-6 space-y-1 mt-2">
                  <li>biror muassasaga qabul qilinish;</li>
                  <li>grantlar, vizalar yoki akademik natijalar.</li>
                </ul>
                <p className="mt-2">Foydalanuvchilar yakuniy qarorlar uchun rasmiy universitet manbalariga va malakali maslahatchilarga murojaat qilishlari kerak.</p>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">4. Foydalanuvchi hisoblari</h2>
              
              <h3 className="text-lg font-medium">4.1 Ro'yxatdan o'tish</h3>
              <p>
                Ba'zi funksiyalardan foydalanish uchun ism, elektron pochta va parol ko'rsatgan holda hisob yaratishingiz kerak. Siz to'g'ri va dolzarb ma'lumotlarni taqdim etishga rozilik bildirasiz.
              </p>

              <h3 className="text-lg font-medium">4.2 Hisob xavfsizligi</h3>
              <p>
                Siz hisobingiz ma'lumotlarini himoya qilish va hisobingiz ostidagi barcha harakatlar uchun javobgarsiz.
                Sizning beparvoligingiz tufayli ruxsatsiz kirish uchun biz javobgar emasmiz.
              </p>

              <h3 className="text-lg font-medium">4.3 Yosh talablari</h3>
              <p>
                Amaldagi qonun bo'yicha talab qilinadigan minimal yoshdan kichik foydalanuvchilar ota-onasining roziligini olishlari kerak.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">5. Obuna rejalari</h2>
              <p>EduPath turli xil funksiyalar va cheklovlarga ega Free, Premium va Elite obuna rejalarini taklif qiladi.</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Obuna to'lovlari raqamli ta'lim xizmatlari uchun olinadi</li>
                <li>To'lovlar qaytarilmaydi, qonun talab qilgan hollar bundan mustasno</li>
                <li>Biz oqilona ogohlantirish bilan narxlar va reja funksiyalarini o'zgartirish huquqini saqlab qolamiz</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">6. Maqbul foydalanish</h2>
              <p>Siz quyidagilarni qilmaslikka rozilik bildirasiz:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Platformadan noqonuniy maqsadlarda foydalanish</li>
                <li>Hisob ma'lumotlarini boshqalar bilan baham ko'rish</li>
                <li>Foydalanish cheklovlari yoki xavfsizlik choralarini chetlab o'tish</li>
                <li>Noqonuniy, zararli yoki haqoratli kontent yuklash</li>
                <li>Boshqa foydalanuvchilarni ta'qib qilish yoki ekspluatatsiya qilish</li>
                <li>Ruxsatsiz avtomatik vositalardan foydalanish</li>
                <li>Manba kodini teskari muhandislik qilish yoki ajratib olishga urinish</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">7. Intellektual mulk</h2>
              <p>
                Foydalanuvchi yaratgan kontentdan tashqari barcha Platforma kontenti EduPath yoki uning litsenziarlariga tegishli.
              </p>
              <p>
                Foydalanuvchi yaratgan kontent (eslatmalar, kiritilgan ma'lumotlar, yuklangan fayllar) foydalanuvchiga tegishli bo'lib qoladi.
                Platformadan foydalanish orqali siz EduPath-ga bunday kontentni faqat xizmatni ta'minlash maqsadida saqlash, qayta ishlash va ko'rsatish uchun cheklangan litsenziya berasiz.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">8. AI funksiyalari haqida ogohlantirish</h2>
              <p>AI yordamidagi funksiyalar faqat yo'l-yo'riq va tavsiyalar beradi.</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>AI natijalari professional maslahat emas</li>
                <li>Javoblar noto'g'ri yoki to'liqsiz bo'lishi mumkin</li>
                <li>Foydalanuvchilar muhim ma'lumotlarni mustaqil tekshirishlari kerak</li>
                <li>AI inson fikrlarini to'ldirishi kerak, o'rnini bosmasligi kerak</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">9. Xizmat mavjudligi</h2>
              <p>Platforma "boricha" va "mavjud bo'lgancha" asosida taqdim etiladi.</p>
              <p>
                Biz uzluksiz yoki xatosiz ishlashni kafolatlamaymiz va texnik muammolar, texnik xizmat ko'rsatish yoki uchinchi tomon xizmatlari sababli yuzaga kelgan uzilishlar uchun javobgar emasmiz.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">10. Javobgarlikni cheklash</h2>
              <p>
                Qonun ruxsat bergan eng katta darajada, EduPath quyidagilarga aloqador bilvosita, tasodifiy yoki oqibatli zararlar uchun javobgar bo'lmaydi:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>universitetga arizalar</li>
                <li>grant qarorlari</li>
                <li>akademik natijalar</li>
                <li>AI tomonidan yaratilgan ma'lumotlarga tayanish</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">11. Hisobni to'xtatish</h2>
              <p>
                Biz ushbu Shartlarni buzish yoki suiiste'mol qilish shubhasi bo'lgan taqdirda kirishni to'xtatish yoki bekor qilish huquqiga egamiz.
              </p>
              <p>
                Foydalanuvchilar istalgan vaqtda hisoblarini o'chirishlari mumkin. Hisob bekor qilingandan so'ng, Platformaga kirish darhol to'xtatiladi.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">12. Shartlarni o'zgartirish</h2>
              <p>
                Biz ushbu Shartlarni vaqti-vaqti bilan yangilashimiz mumkin.
                Platformadan davomiy foydalanish yangilangan Shartlarni qabul qilganingizni bildiradi.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">13. Qo'llaniladigan qonun</h2>
              <p>
                Ushbu Shartlar O'zbekiston Respublikasi qonunlari bilan tartibga solinadi.
                Nizolar avval yaxshi niyat bilan muzokaralar orqali hal qilinishi kerak.
              </p>
            </section>

            <section className="space-y-4">
              <h2 className="text-xl font-semibold">14. Aloqa</h2>
              <p>
                Ushbu Shartlar bo'yicha savollaringiz bo'lsa, Platformada ko'rsatilgan rasmiy aloqa ma'lumotlari orqali biz bilan bog'laning.
              </p>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}