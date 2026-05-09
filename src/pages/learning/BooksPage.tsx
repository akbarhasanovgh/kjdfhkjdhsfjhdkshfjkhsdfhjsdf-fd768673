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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-16">
        {/* Header — Apple/editorial restraint, no icon chip, no border */}
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 sm:mb-16"
        >
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.04em] text-foreground">
            Kitoblar
          </h1>
          <p className="mt-3 text-[15px] sm:text-base text-muted-foreground max-w-xl leading-relaxed">
            Saralangan PDF kitoblar to'plami. O'qing, matnni belgilang, notanish so'zlarni bir bosishda lug'atingizga saqlang — barchasi brauzerda.
          </p>
        </motion.header>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-[3/4] rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
            {books.map((book, i) => (
              <motion.div
                key={book.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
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
                        <BookOpen className="h-12 w-12 text-foreground/20" strokeWidth={1.5} />
                      </div>
                    )}
                  </div>

                  {/* Meta — generous spacing, editorial typography */}
                  <div className="mt-5 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors duration-300">
                        {book.title}
                      </h3>
                      {book.author && (
                        <p className="text-[13px] text-muted-foreground mt-1.5 truncate">
                          {book.author}
                        </p>
                      )}
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-primary transition-all duration-300"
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
