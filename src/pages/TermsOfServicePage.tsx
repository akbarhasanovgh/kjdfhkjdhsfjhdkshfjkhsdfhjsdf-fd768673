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
            <h1 className="text-3xl font-bold">Foydalanish shartlari</h1>
          </div>

          <div className="prose prose-neutral dark:prose-invert max-w-none space-y-6">
            <p className="text-muted-foreground">Kuchga kirgan sana: 2026-yil 1-yanvar</p>

            <p>
              Ushbu hujjat EduPath platformasi (keyingi o'rinlarda — "Platforma") va siz — foydalanuvchi o'rtasidagi 
              huquqiy munosabatlarni tartibga soladi. Platformadan foydalanishni boshlash orqali siz ushbu shartlarni 
              to'liq o'qib chiqqaningizni va ularga rozilik bildirganingizni tasdiqlaysiz.
            </p>

            {/* ============ 1. PLATFORMA HAQIDA ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">1. Platforma nima va nima emas</h2>
              <p>
                EduPath — O'zbekistondagi o'quvchilarga chet el universitetlariga hujjat topshirish jarayonida 
                yordam berishga mo'ljallangan sun'iy intellektga asoslangan ta'lim platformasi.
              </p>
              <p>Platforma quyidagi xizmatlarni taqdim etadi:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Universitetlar va grantlar ma'lumotlar bazasi va qidiruv tizimi</li>
                <li>AI Ustoz — sun'iy intellekt yordamida shaxsiy maslahat</li>
                <li>SAT, IELTS, TOEFL bo'yicha mashq testlari va sinov imtihonlari</li>
                <li>Video darsliklar (YouTube orqali joylashtirilgan kurslar)</li>
                <li>Qo'shimcha faoliyat g'oyalari va AI tahlili</li>
                <li>Inglizcha lug'at (tashqi API orqali)</li>
                <li>Tadqiqot vositasi (Wikipedia API orqali)</li>
                <li>Insho yozish va AI tahlil</li>
                <li>SAT bellashuv tizimi (raqobatli viktorinalar)</li>
              </ul>

              <div className="bg-destructive/10 p-4 rounded-lg border border-destructive/30">
                <p className="font-bold text-destructive">MUHIM OGOHLANTIRISH:</p>
                <ul className="list-disc pl-6 space-y-2 mt-2">
                  <li>EduPath hech qanday universitet, kollej yoki ta'lim muassasasi bilan <strong>rasmiy aloqador emas</strong></li>
                  <li>Platforma universitetga <strong>qabul qilinishni kafolatlamaydi</strong></li>
                  <li>Grantlar, vizalar yoki akademik natijalar uchun <strong>hech qanday kafolat berilmaydi</strong></li>
                  <li>Platformadagi barcha ma'lumotlar <strong>faqat axborot maqsadida</strong> taqdim etiladi</li>
                  <li>Yakuniy qarorlar uchun <strong>rasmiy universitet manbalari</strong> va malakali maslahatchilarga murojaat qiling</li>
                </ul>
              </div>
            </section>

            {/* ============ 2. HISOB VA RO'YXATDAN O'TISH ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">2. Hisob yaratish va autentifikatsiya</h2>
              
              <h3 className="text-lg font-medium">2.1 Ro'yxatdan o'tish tartibi</h3>
              <p>
                Platformaning asosiy funksiyalaridan foydalanish uchun elektron pochta va parol orqali hisob yaratishingiz kerak. 
                Ro'yxatdan o'tish jarayonida elektron pochtangizga yuborilgan 6 raqamli tasdiqlash kodi orqali email manzilingiz 
                tasdiqlanadi.
              </p>

              <h3 className="text-lg font-medium">2.2 Ma'lumotlar to'g'riligi</h3>
              <p>
                Siz ro'yxatdan o'tishda to'g'ri va dolzarb ma'lumotlarni kiritishga majbursiz. Noto'g'ri ma'lumotlar kiritilishi 
                natijasida AI tavsiyalarining sifati pasayishi mumkin — buning uchun Platforma javobgar emas.
              </p>

              <h3 className="text-lg font-medium">2.3 Hisob xavfsizligi</h3>
              <p>
                Siz parolingiz va hisobingiz xavfsizligi uchun to'liq javobgarsiz. Hisobingiz ostida amalga oshirilgan barcha 
                harakatlar sizning harakatlaringiz deb hisoblanadi. Ruxsatsiz kirishni sezgan zahoti bizga xabar bering.
              </p>
              <p>
                Bir hisob ma'lumotlarini bir nechta shaxs bilan baham ko'rish <strong>qat'iyan taqiqlanadi</strong>.
              </p>

              <h3 className="text-lg font-medium">2.4 Yosh cheklovi</h3>
              <p>
                Platforma asosan oliy ta'limga tayyorlanayotgan o'quvchilar uchun mo'ljallangan. 
                16 yoshdan kichik foydalanuvchilar ota-onasi yoki qonuniy vasiysi roziligiga ega bo'lishlari kerak.
              </p>
            </section>

            {/* ============ 3. AI XIZMATLARI ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">3. Sun'iy intellekt (AI) xizmatlari</h2>
              
              <p>Platformada quyidagi AI funksiyalar mavjud:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>AI Ustoz</strong> — universitetga qabul, test tayyorgarligi va qo'shimcha faoliyat bo'yicha suhbat</li>
                <li><strong>Qo'shimcha faoliyat tahlili</strong> — faoliyatingizni tahlil qilish va mos universitetlarni tavsiya qilish</li>
                <li><strong>Insho tahlili</strong> — yozma ishlarni ko'rib chiqish va fikr bildirish</li>
              </ul>

              <div className="bg-yellow-brand/10 p-4 rounded-lg border border-yellow-brand/30">
                <p className="font-bold">AI cheklovlari haqida:</p>
                <ul className="list-disc pl-6 space-y-2 mt-2">
                  <li>AI javoblari <strong>professional maslahat o'rnini bosmaydi</strong></li>
                  <li>AI noto'g'ri, eskirgan yoki to'liqsiz ma'lumot berishi mumkin</li>
                  <li>Universitetlar haqidagi ma'lumotlar vaqt o'tishi bilan o'zgarishi mumkin — <strong>doimo rasmiy manbalardan tekshiring</strong></li>
                  <li>AI tavsiyalariga tayanib qabul qilingan qarorlar uchun <strong>faqat siz javobgarsiz</strong></li>
                  <li>AI javoblarining sifati kiritilgan ma'lumotlarga bog'liq</li>
                </ul>
              </div>
            </section>

            {/* ============ 4. OBUNA REJALARI ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">4. Obuna rejalari va to'lov</h2>
              
              <p>Platforma uchta obuna rejasini taklif qiladi:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Free (Bepul)</strong> — cheklangan AI so'rovlar, asosiy funksiyalar</li>
                <li><strong>Premium</strong> — ko'proq AI so'rovlar, qo'shimcha faoliyat tahlili, insho tahlili</li>
                <li><strong>Elite</strong> — barcha funksiyalarga to'liq kirish, eng yuqori limitlar</li>
              </ul>

              <h3 className="text-lg font-medium">4.1 Promokodlar</h3>
              <p>
                Obunalar promokodlar orqali faollashtiriladi. Har bir promokod belgilangan muddat, 
                faollashtirish cheklovi va obuna darajasiga ega. Promokod shartlari foydalanish vaqtida ko'rsatiladi.
              </p>

              <h3 className="text-lg font-medium">4.2 Xizmat o'zgarishlari</h3>
              <p>
                Biz obuna rejalarining tarkibi, narxi va cheklovlarini o'zgartirish huquqini saqlab qolamiz. 
                O'zgarishlar haqida oldindan xabar beriladi. Amaldagi obuna muddati tugagunga qadar joriy shartlar saqlanadi.
              </p>
            </section>

            {/* ============ 5. TASHQI XIZMATLAR ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">5. Uchinchi tomon xizmatlari</h2>
              <p>Platforma quyidagi tashqi xizmatlardan foydalanadi:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>YouTube</strong> — video darsliklar YouTube platformasida joylashtirilgan. YouTube ning o'z Foydalanish shartlari va Maxfiylik siyosati qo'llaniladi</li>
                <li><strong>Wikipedia API</strong> — tadqiqot vositasi Wikipedia ma'lumotlarini ko'rsatadi. Ma'lumotlarning to'g'riligi uchun Wikipedia javobgar</li>
                <li><strong>Free Dictionary API</strong> — inglizcha lug'at tashqi API orqali ishlaydi</li>
                <li><strong>AI modellari</strong> — sun'iy intellekt funksiyalari uchinchi tomon AI modellari orqali ta'minlanadi</li>
              </ul>
              <p>
                Biz uchinchi tomon xizmatlarining uzluksiz ishlashi, ma'lumotlarining to'g'riligi yoki 
                ularning maxfiylik siyosatlari uchun javobgar emasmiz.
              </p>
            </section>

            {/* ============ 6. FOYDALANUVCHI KONTENTI ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">6. Foydalanuvchi kontenti va intellektual mulk</h2>
              
              <h3 className="text-lg font-medium">6.1 Sizning kontentingiz</h3>
              <p>
                Siz yaratgan kontent — insholar, AI suhbatlari, saqlangan tadqiqotlar — sizga tegishli bo'lib qoladi. 
                Platformadan foydalanish orqali siz EduPath ga ushbu kontentni xizmatni ta'minlash maqsadida saqlash va 
                qayta ishlash uchun cheklangan litsenziya berasiz.
              </p>

              <h3 className="text-lg font-medium">6.2 Platforma kontenti</h3>
              <p>
                Platformaning dizayni, kodi, test materiallari va boshqa original kontenti EduPath ga tegishli. 
                Ularni ruxsatsiz nusxalash, tarqatish yoki tijorat maqsadida ishlatish taqiqlanadi.
              </p>

              <h3 className="text-lg font-medium">6.3 Ma'lumotlar bazasi kontenti</h3>
              <p>
                Universitetlar, grantlar va qo'shimcha faoliyat haqidagi ma'lumotlar ommaviy manbalardan olingan va 
                axborot maqsadida taqdim etilgan. Ularning to'liqligi va dolzarbligi kafolatlanmaydi.
              </p>
            </section>

            {/* ============ 7. DOSKA (BOARD) SIYOSATI ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">7. Doska (Board) va Web Embed siyosati</h2>

              <h3 className="text-lg font-medium">7.1 Doska funksiyasi</h3>
              <p>
                Doska — foydalanuvchilarga o'quv materiallarini tashkil qilish, yozuvlar yozish, widgetlardan foydalanish 
                va tashqi veb-saytlarni embed qilish imkonini beruvchi interaktiv ish maydoni.
              </p>

              <h3 className="text-lg font-medium">7.2 Web Embed cheklovlari</h3>
              <p>
                Xavfsizlik maqsadida Web Embed widgeti faqat <strong>ruxsat etilgan domenlar ro'yxati</strong>dagi 
                saytlarni embed qilishga imkon beradi. Ruxsat etilgan saytlar:
              </p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Google Docs, Sheets, Slides, Drive</li>
                <li>Canva, Notion, Figma</li>
                <li>YouTube, Wikipedia</li>
                <li>Khan Academy, GeoGebra, Desmos, PhET</li>
                <li>Quizlet, CodePen, Scratch</li>
              </ul>
              <p>
                Boshqa saytlarni embed qilish <strong>texnik jihatdan bloklangan</strong>. 
                Ruxsat etilgan saytlar ro'yxati Platforma tomonidan yangilanishi mumkin.
              </p>

              <h3 className="text-lg font-medium">7.3 Foydalanuvchi javobgarligi</h3>
              <p>
                Doska orqali yaratilgan barcha kontent (yozuvlar, sticky note-lar, embed qilingan sahifalar) uchun 
                <strong> foydalanuvchi to'liq javobgar</strong>. Noqonuniy, haqoratli yoki mualliflik huquqini buzuvchi 
                kontentni joylashtirish taqiqlanadi.
              </p>
            </section>

            {/* ============ 8. DMCA VA MUALLIFLIK HUQUQI ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">8. Mualliflik huquqi va DMCA siyosati</h2>

              <h3 className="text-lg font-medium">8.1 Mualliflik huquqiga hurmat</h3>
              <p>
                EduPath mualliflik huquqini hurmat qiladi. Platformada mualliflik huquqi bilan himoyalangan 
                materiallarni ruxsatsiz joylashtirish, tarqatish yoki ko'paytirish qat'iyan taqiqlanadi.
              </p>

              <h3 className="text-lg font-medium">8.2 Huquq buzilishi haqida xabar berish</h3>
              <p>
                Agar siz mualliflik huquqingiz buzilganini aniqlasangiz, quyidagi ma'lumotlarni bizga yuboring:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Himoyalangan asarning tavsifi va unga egalik huquqingizni tasdiqlovchi dalillar</li>
                <li>Platformadagi buzuvchi kontentning aniq joylashuvi (URL yoki sahifa nomi)</li>
                <li>Sizning to'liq ism-sharifingiz va aloqa ma'lumotlaringiz</li>
                <li>Yozma tasdiqlash: "Ushbu materialdan foydalanish mualliflik huquqi egasi tomonidan ruxsat etilmagan"</li>
              </ul>

              <h3 className="text-lg font-medium">8.3 Jarayon</h3>
              <p>
                To'g'ri tuzilgan shikoyat olingandan so'ng, biz <strong>5 ish kuni ichida</strong> buzuvchi kontentni 
                ko'rib chiqamiz va zarur hollarda olib tashlaymiz. Takroriy buzilishlar hisobning to'xtatilishiga olib kelishi mumkin.
              </p>

              <h3 className="text-lg font-medium">8.4 PDF va hujjat yuklash</h3>
              <p>
                Foydalanuvchilar Doskaga yuklagan PDF va boshqa hujjatlar uchun to'liq javobgar. 
                Mualliflik huquqi bilan himoyalangan kitoblar, testlar yoki boshqa materiallarni 
                ruxsatsiz yuklash <strong>qat'iyan taqiqlanadi</strong> va hisobning o'chirilishiga sabab bo'lishi mumkin.
              </p>
            </section>

            {/* ============ 9. TAQIQLANGAN HARAKATLAR ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">9. Taqiqlangan harakatlar</h2>
              <p>Quyidagi harakatlar qat'iyan taqiqlanadi:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Platformadan noqonuniy maqsadlarda foydalanish</li>
                <li>Hisob ma'lumotlarini boshqalar bilan baham ko'rish yoki sotish</li>
                <li>Foydalanish cheklovlarini sun'iy ravishda chetlab o'tish (masalan, bir nechta hisob yaratish)</li>
                <li>Platformaga avtomatik so'rovlar yuborish (bot, scraper va boshqalar)</li>
                <li>Test javoblarini ommaviy tarqatish</li>
                <li>Boshqa foydalanuvchilarni aldash yoki noto'g'ri ma'lumot tarqatish</li>
                <li>Platformaning xavfsizlik tizimlarini buzishga urinish</li>
              </ul>
            </section>

            {/* ============ 10. XIZMAT MAVJUDLIGI ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">10. Xizmat mavjudligi va javobgarlik cheklovi</h2>
              
              <h3 className="text-lg font-medium">10.1 Xizmat mavjudligi</h3>
              <p>
                Platforma "boricha" va "mavjud bo'lgancha" asosida taqdim etiladi. Biz uzluksiz, xatosiz ishlashni 
                kafolatlamaymiz. Texnik xizmat ko'rsatish, yangilanishlar yoki tashqi omillar sababli vaqtinchalik 
                uzilishlar bo'lishi mumkin.
              </p>

              <h3 className="text-lg font-medium">10.2 Javobgarlik cheklovi</h3>
              <p>Qonun ruxsat bergan eng katta darajada, EduPath quyidagilar uchun javobgar emas:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>AI tavsiyalariga asoslangan qarorlar natijalari</li>
                <li>Universitetga qabul qilinmaslik yoki grant olinmaslik</li>
                <li>Eskirgan yoki noto'g'ri ma'lumotlar sababli yuzaga kelgan muammolar</li>
                <li>Uchinchi tomon xizmatlarining ishlamay qolishi</li>
                <li>Foydalanuvchining beparvoligi sababli hisobga ruxsatsiz kirish</li>
                <li>Test natijalari va akademik ko'rsatkichlar</li>
                <li>Foydalanuvchi tomonidan Doska orqali joylashtirilgan kontent</li>
                <li>Embed qilingan tashqi saytlar kontenti</li>
              </ul>
            </section>

            {/* ============ 11. HISOB TO'XTATISH ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">11. Hisobni to'xtatish va o'chirish</h2>
              <p>
                <strong>Platforma tomonidan:</strong> Ushbu Shartlar buzilgan, suiiste'mol qilingan, mualliflik huquqi 
                buzilgan yoki shubhali faoliyat aniqlangan taqdirda hisobingiz ogohlantirishsiz to'xtatilishi yoki o'chirilishi mumkin.
              </p>
              <p>
                <strong>Foydalanuvchi tomonidan:</strong> Siz istalgan vaqtda hisobingizni o'chirishni so'rashingiz mumkin. 
                Hisob o'chirilgandan so'ng, barcha shaxsiy ma'lumotlar va kontent 30 kun ichida serverlardan o'chiriladi.
              </p>
            </section>

            {/* ============ 12. QONUN ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">12. Qo'llaniladigan qonunchilik</h2>
              <p>
                Ushbu Shartlar O'zbekiston Respublikasining amaldagi qonunchiligiga muvofiq tartibga solinadi va talqin qilinadi, 
                jumladan:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>O'zbekiston Respublikasining "Shaxsga doir ma'lumotlar to'g'risida"gi qonuni</li>
                <li>O'zbekiston Respublikasining Fuqarolik kodeksi</li>
                <li>O'zbekiston Respublikasining "Axborotlashtirish to'g'risida"gi qonuni</li>
                <li>O'zbekiston Respublikasining "Mualliflik huquqi va turdosh huquqlar to'g'risida"gi qonuni</li>
              </ul>
              <p>
                Nizolar avvalo muzokaralar orqali hal qilinadi. Muzokaralar natija bermaganida, 
                O'zbekiston Respublikasi sudlarida ko'rib chiqiladi.
              </p>
            </section>

            {/* ============ 13. O'ZGARISHLAR ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">13. Shartlarni o'zgartirish</h2>
              <p>
                Biz ushbu Shartlarni istalgan vaqtda o'zgartirish huquqiga egamiz. Muhim o'zgarishlar haqida 
                Platformada yoki elektron pochta orqali xabar beriladi. Yangilangan Shartlar e'lon qilingan kundan 
                boshlab kuchga kiradi. O'zgarishlardan keyin Platformadan foydalanishni davom ettirsangiz, yangi 
                Shartlarga rozilik bildirgan hisoblanasiz.
              </p>
            </section>

            {/* ============ 14. ALOQA ============ */}
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">14. Aloqa</h2>
              <p>
                Ushbu Shartlar yoki Platforma bo'yicha savollar va shikoyatlar uchun quyidagi kanal orqali murojaat qiling:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Telegram: <a href="https://t.me/akbariouz" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">@akbariouz</a></li>
              </ul>
            </section>
          </div>
        </motion.div>
      </div>
    </div>
  );
}