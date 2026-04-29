import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpen, ArrowRight } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { usePublishedBooks } from "@/hooks/useBooks";
import { useSEO } from "@/hooks/useSEO";
import { Skeleton } from "@/components/ui/skeleton";
import { BookPdfThumb } from "@/components/learning/BookPdfThumb";

export default function BooksPage() {
  const { data: books, isLoading } = usePublishedBooks();
  useSEO({ title: "Kitoblar — EduPath", description: "Bilim ombori — saralangan kitoblarni o'qing va so'zlarini lug'atga saqlang." });

  return (
    <SidebarLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <header className="mb-10">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3 mb-3"
          >
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.04em]">Kitoblar</h1>
              <p className="text-sm text-muted-foreground mt-0.5">Tanlangan kitoblar — o'qing, belgilang, lug'atga qo'shing.</p>
            </div>
          </motion.div>
        </header>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] rounded-2xl" />
            ))}
          </div>
        ) : !books || books.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground text-sm">
            Hozircha kitob qo'shilmagan.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {books.map((book, i) => (
              <motion.div
                key={book.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link
                  to={`/learning/books/${book.id}`}
                  className="group block"
                >
                  <div className="aspect-[2/3] rounded-2xl overflow-hidden bg-muted relative shadow-sm transition-all duration-300 group-hover:shadow-xl group-hover:-translate-y-1">
                    {book.cover_image_url ? (
                      <img
                        src={book.cover_image_url}
                        alt={book.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : book.pdf_url ? (
                      <BookPdfThumb pdfUrl={book.pdf_url} alt={book.title} />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-amber-500/20 via-orange-400/15 to-rose-500/20 flex items-center justify-center">
                        <BookOpen className="h-10 w-10 text-foreground/30" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="flex items-center justify-end text-white text-xs font-medium">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-sm font-semibold tracking-tight line-clamp-2 group-hover:text-primary transition-colors">
                      {book.title}
                    </h3>
                    {book.author && (
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{book.author}</p>
                    )}
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
