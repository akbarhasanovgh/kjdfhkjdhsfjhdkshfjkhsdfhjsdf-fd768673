import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useBooks, useBook, useReadingProgress, useUpdateReadingProgress } from "@/hooks/useBooks";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { Book, BookOpen, Search, ChevronLeft, ChevronRight, X, Maximize2 } from "lucide-react";

function BookReader({ bookId, onClose }: { bookId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const { data: book } = useBook(bookId);
  const { data: progress } = useReadingProgress(bookId);
  const updateProgress = useUpdateReadingProgress();
  const [currentPage, setCurrentPage] = useState(progress?.current_page || 1);
  const [totalPages, setTotalPages] = useState(progress?.total_pages || 100);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const goToPage = (page: number) => {
    if (page < 1) page = 1;
    if (page > totalPages) page = totalPages;
    setCurrentPage(page);
    updateProgress.mutate({ bookId, currentPage: page, totalPages });
  };

  if (!book) return null;

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className={`${isFullscreen ? "max-w-[95vw] h-[95vh]" : "max-w-4xl h-[80vh]"} flex flex-col p-0`}>
        <DialogHeader className="p-3 sm:p-4 border-b shrink-0">
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="text-sm sm:text-lg truncate">{book.title}</DialogTitle>
            <div className="flex items-center gap-1 sm:gap-2">
              <Button variant="ghost" size="icon" onClick={() => setIsFullscreen(!isFullscreen)} className="h-8 w-8 sm:h-10 sm:w-10">
                <Maximize2 className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 sm:h-10 sm:w-10">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden bg-muted">
          <iframe
            src={`${book.pdf_url}#page=${currentPage}`}
            className="w-full h-full"
            title={book.title}
          />
        </div>

        <div className="p-3 sm:p-4 border-t shrink-0">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="text-xs sm:text-sm"
            >
              <ChevronLeft className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">{t("common.previous")}</span>
            </Button>

            <div className="flex items-center gap-1 sm:gap-2">
              <span className="text-xs sm:text-sm text-muted-foreground hidden sm:inline">{t("books.page")}</span>
              <Input
                type="number"
                value={currentPage}
                onChange={(e) => goToPage(parseInt(e.target.value) || 1)}
                className="w-12 sm:w-16 text-center text-xs sm:text-sm h-8 sm:h-10"
                min={1}
                max={totalPages}
              />
              <span className="text-xs sm:text-sm text-muted-foreground">/</span>
              <Input
                type="number"
                value={totalPages}
                onChange={(e) => setTotalPages(parseInt(e.target.value) || 100)}
                className="w-12 sm:w-16 text-center text-xs sm:text-sm h-8 sm:h-10"
                min={1}
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="text-xs sm:text-sm"
            >
              <span className="hidden sm:inline">{t("common.next")}</span>
              <ChevronRight className="h-4 w-4 sm:ml-1" />
            </Button>
          </div>

          <Progress value={(currentPage / totalPages) * 100} className="mt-2 sm:mt-3 h-1.5 sm:h-2" />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function BooksPage() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const { data: books, isLoading } = useBooks();

  const filteredBooks = books?.filter((book) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query) ||
      book.category?.toLowerCase().includes(query)
    );
  });

  return (
    <SidebarLayout>
      <div className="p-4 sm:p-6 max-w-6xl mx-auto">
        <div className="flex flex-col gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
              <Book className="h-6 w-6 sm:h-8 sm:w-8 shrink-0" />
              {t("books.title")}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              {t("books.subtitle")}
            </p>
          </div>
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("books.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-11 sm:h-10"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="aspect-[3/4] animate-pulse bg-muted" />
            ))}
          </div>
        ) : filteredBooks && filteredBooks.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredBooks.map((book, i) => (
              <motion.div
                key={book.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
              >
                <Card
                  className="cursor-pointer hover:border-primary/50 transition-colors overflow-hidden group active:scale-[0.98]"
                  onClick={() => setSelectedBookId(book.id)}
                >
                  <div className="aspect-[3/4] bg-muted relative overflow-hidden">
                    {book.cover_image ? (
                      <img
                        src={book.cover_image}
                        alt={book.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BookOpen className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 sm:p-4">
                      <Button size="sm" className="w-full text-xs sm:text-sm">
                        {t("books.readNow")}
                      </Button>
                    </div>
                  </div>
                  <CardContent className="p-3 sm:p-4">
                    <h3 className="font-semibold text-sm sm:text-base line-clamp-1">{book.title}</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground truncate">{book.author}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 sm:py-16 text-muted-foreground">
            <Book className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 opacity-50" />
            <p className="text-sm sm:text-base">{t("books.noBooks")}</p>
          </div>
        )}
      </div>

      {selectedBookId && (
        <BookReader bookId={selectedBookId} onClose={() => setSelectedBookId(null)} />
      )}
    </SidebarLayout>
  );
}
