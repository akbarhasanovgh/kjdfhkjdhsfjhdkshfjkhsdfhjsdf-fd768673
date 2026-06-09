import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpen, ArrowUpRight } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { usePublishedBooks } from "@/hooks/useBooks";
import { useSEO } from "@/hooks/useSEO";
import { Skeleton } from "@/components/ui/skeleton";
import { BookPdfThumb } from "@/components/learning/BookPdfThumb";

export default function BooksPage() {
  const { data: books, isLoading } = usePublishedBooks();
  useSEO({
    title: "Kitoblar — EduPath",
    description: "Bilim ombori — saralangan kitoblarni o'qing va so'zlarini lug'atga saqlang.",
  });

  return (
    <SidebarLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-16">
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-8 sm:gap-y-10">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-[3/4] rounded-xl" />
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : !books || books.length === 0 ? (
          <div className="text-center py-32">
            <BookOpen className="h-8 w-8 text-muted-foreground/40 mx-auto mb-4" strokeWidth={1.5} />
            <p className="text-muted-foreground text-sm">Hozircha kitob qo'shilmagan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-5 gap-y-8 sm:gap-y-10">
            {books.map((book, i) => (
              <motion.div
                key={book.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                className={i % 2 === 1 ? "sm:translate-y-0 translate-y-6" : ""}
              >
                <Link to={`/learning/books/${book.id}`} className="group block">
                  {/* Cover — taller 3:4, soft shadow, lifts on hover */}
                  <div className="aspect-[3/4] rounded-xl overflow-hidden bg-muted relative shadow-[0_4px_20px_-8px_hsl(var(--foreground)/0.15)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:shadow-[0_20px_50px_-12px_hsl(var(--foreground)/0.25)] group-hover:-translate-y-1.5">
                    {book.cover_image_url ? (
                      <img
                        src={book.cover_image_url}
                        alt={book.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                      />
                    ) : book.pdf_url ? (
                      <BookPdfThumb pdfUrl={book.pdf_url} alt={book.title} />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-primary/15 via-primary/5 to-transparent flex items-center justify-center">
                        <BookOpen className="h-10 w-10 text-foreground/20" strokeWidth={1.5} />
                      </div>
                    )}
                  </div>

                  {/* Meta */}
                  <div className="mt-3.5 flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[13px] sm:text-[14px] font-semibold tracking-[-0.01em] text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors duration-300">
                        {book.title}
                      </h3>
                      {book.author && (
                        <p className="text-[11px] sm:text-[12px] text-muted-foreground mt-1 truncate">
                          {book.author}
                        </p>
                      )}
                    </div>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-primary transition-all duration-300"
                      strokeWidth={2}
                    />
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
