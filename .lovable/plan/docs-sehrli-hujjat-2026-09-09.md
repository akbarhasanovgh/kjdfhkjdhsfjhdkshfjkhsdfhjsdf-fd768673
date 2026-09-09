# Docs — sehrli hujjat

Yangi bo'lim: o'quvchi darslik yoki konspektni yuklaydi, u tirik hujjatga aylanadi. Har bir jumla bosiladi, tushuntiriladi va matematik/fizik joylar interaktiv grafikka aylanadi.

## Nega bu og'riqni yechadi

Bizning o'quvchi darslikni o'qiydi, lekin tushunmaydi va so'raydigan odam yo'q. ChatGPT'ga tashlash — kontekst yo'qoladi, javob ingliz tilida, formula rasm bo'lib qoladi. Docs esa hujjatning o'zida, o'zbek tilida, o'sha joyning yonida javob beradi.

## Birinchi versiya (V1) — nima quriladi

1. **Yuklash**: PDF yoki matn qo'yish. Hujjat sahifalarga va abzatslarga bo'linadi.
2. **O'qish ko'rinishi**: chapda hujjat, o'ngda yordam paneli. Toza, oq, bizning uslub (hairline border, rounded-2xl, ko'k urg'u).
3. **Bosilgan jumla**: istalgan jumlani tanlash → "Tushuntir", "Misol ber", "Grafik chiz" tugmalari. Javob o'sha jumla yonida chiqadi, o'zbekcha, oddiy matn.
4. **Grafik sehri (asosiy fokus)**: hujjatdagi funksiya/tenglama topilsa, u interaktiv grafikka aylanadi — kattalashtirish, nuqta ko'rish, parametrni slider bilan o'zgartirish. Masalan `y = ax² + bx + c` da a ni surganda parabola jonli o'zgaradi.
5. **Xotira**: har bir hujjat va uning izohlari saqlanadi, keyin ochganda hammasi joyida.

Keyingi bosqichlar (hozir emas): avtomatik test, flashkartaga aylantirish, ovozli dars, doskaga ulash.

## Arxitektura (texnik)

- **Ma'lumot**: `docs` (hujjat, egasi, sarlavha, sahifa soni) va `doc_blocks` (abzats matni, tartib, sahifa) va `doc_notes` (tanlangan blokka bog'langan AI javobi, turi: explain/example/graph). RLS: faqat egasi. Har bir jadvalga GRANT.
- **Fayl**: private storage bucket `docs`, 20MB cheklov, signed URL.
- **Parsing**: PDF matni brauzerda `pdfjs-dist` bilan olinadi (allaqachon PdfViewerWidget'da bor) — server xarajati nol.
- **AI**: mavjud `supabase/functions/_shared/aiGateway.ts` orqali. Tushuntirish uchun tez/arzon model, faqat tanlangan blok + qo'shni 1-2 blok kontekst sifatida yuboriladi (butun hujjat emas — bu narxni 10-20 barobar tushiradi). Javoblar `doc_notes` ga keshlanadi: bir xil blokka ikkinchi marta so'ralsa AI chaqirilmaydi.
- **Grafik**: AI faqat qisqa JSON qaytaradi (`{expressions, sliders, range}`), chizishni brauzer bajaradi (yengil plotting kutubxonasi). Rasm generatsiya qilinmaydi — arzon va tez.
- **Formula**: KaTeX, `\(\)` / `\[\]` (bizdagi standart). Javoblar plain text, markdown yo'q.

## Fayllar

- `src/pages/docs/DocsPage.tsx` — hujjatlar ro'yxati + yuklash
- `src/pages/docs/DocViewPage.tsx` — o'qish ko'rinishi
- `src/components/docs/DocBlock.tsx`, `InsightPanel.tsx`, `GraphCard.tsx`
- `src/hooks/useDocs.ts`
- `supabase/functions/doc-insight/index.ts`
- Sidebar'ga "Docs" (O'rganish bo'limida), App.tsx marshrutlari

## Bosqichma-bosqich yetkazish

1. Baza + yuklash + hujjatni o'qish ko'rinishi (AI'siz)
2. Jumla tanlash + tushuntirish + keshlash
3. Interaktiv grafik
4. Sayqallash: mobil ko'rinish, tezlik, bo'sh holatlar
