import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Copy, Check, Quote } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Props {
  articleTitle: string;
  articleUrl: string;
}

type CitationStyle = "apa" | "mla" | "chicago";

function formatDate(style: CitationStyle): string {
  const now = new Date();
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const day = now.getDate();
  const month = months[now.getMonth()];
  const year = now.getFullYear();

  switch (style) {
    case "apa":
      return `${year}, ${month} ${day}`;
    case "mla":
      return `${day} ${month.slice(0, 3)}. ${year}`;
    case "chicago":
      return `${month} ${day}, ${year}`;
  }
}

function generateCitation(
  title: string,
  url: string,
  style: CitationStyle
): string {
  const date = formatDate(style);

  switch (style) {
    case "apa":
      return `Wikipedia contributors. (${date}). ${title}. In Wikipedia, The Free Encyclopedia. Retrieved from ${url}`;
    case "mla":
      return `"${title}." Wikipedia, Wikimedia Foundation, ${date}, ${url}.`;
    case "chicago":
      return `Wikipedia. "${title}." Last modified ${date}. ${url}.`;
  }
}

export default function ResearchCitationGenerator({ articleTitle, articleUrl }: Props) {
  const [copiedStyle, setCopiedStyle] = useState<CitationStyle | null>(null);

  const styles: { key: CitationStyle; label: string; color: string }[] = [
    { key: "apa", label: "APA 7th", color: "bg-blue-brand" },
    { key: "mla", label: "MLA 9th", color: "bg-green-brand" },
    { key: "chicago", label: "Chicago 17th", color: "bg-yellow-brand" },
  ];

  const handleCopy = (style: CitationStyle) => {
    const citation = generateCitation(articleTitle, articleUrl, style);
    navigator.clipboard.writeText(citation);
    setCopiedStyle(style);
    toast.success(`${style.toUpperCase()} citation copied!`);
    setTimeout(() => setCopiedStyle(null), 2000);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="text-xs gap-1.5 border-2 border-foreground font-bold uppercase"
        >
          <Quote className="h-3.5 w-3.5" />
          Cite
        </Button>
      </DialogTrigger>
      <DialogContent className="border-2 border-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-black uppercase tracking-tight">
            Citation Generator
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {styles.map(({ key, label, color }) => {
            const citation = generateCitation(articleTitle, articleUrl, key);
            return (
              <Card key={key} className="border-2 border-foreground/20">
                <CardHeader className="pb-2 pt-3 px-4">
                  <div className="flex items-center justify-between">
                    <Badge className={`${color} text-white text-[10px]`}>
                      {label}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => handleCopy(key)}
                    >
                      {copiedStyle === key ? (
                        <>
                          <Check className="h-3 w-3" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="px-4 pb-3">
                  <p className="text-xs leading-relaxed text-foreground/80 font-mono bg-secondary p-2 rounded">
                    {citation}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
