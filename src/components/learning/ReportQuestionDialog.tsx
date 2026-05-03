import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Flag, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { NormalizedQuestion } from "@/hooks/usePineSAT";

interface ReportQuestionDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  question: NormalizedQuestion;
  examType: string;
  source?: string;
}

const QUICK_REASONS = [
  "Matematik formula noto'g'ri ko'rsatilmoqda",
  "Rasm/diagramma yo'q yoki buzilgan",
  "Variantlar takrorlangan yoki yo'q",
  "To'g'ri javob noto'g'ri",
  "Matn buzuq yoki tushunarsiz",
];

export function ReportQuestionDialog({ open, onOpenChange, question, examType, source = "collegeboard" }: ReportQuestionDialogProps) {
  const { user } = useAuth();
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!user) {
      toast.error("Avval tizimga kiring");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("question_reports").insert({
      user_id: user.id,
      question_id: question.id,
      source,
      exam_type: examType,
      domain: question.domain,
      skill: question.skill,
      reason: reason.trim() || null,
      question_snapshot: {
        question_text: question.question_text,
        passage_text: question.passage_text,
        options: question.options,
        correct_answer: question.correct_answer,
        explanation: question.explanation,
        svg_content: question.svg_content,
        difficulty: question.difficulty,
      },
    });
    setSubmitting(false);
    if (error) {
      toast.error("Xatolik: " + error.message);
      return;
    }
    toast.success("Rahmat! Hisobotingiz yuborildi.");
    setReason("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-rose-500" />
            Savol haqida hisobot
          </DialogTitle>
          <DialogDescription>
            Nima noto'g'ri? Ixtiyoriy izoh qoldiring yoki shunchaki yuboring.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason((cur) => (cur ? cur + "\n" + r : r))}
                className="text-[11px] px-2.5 py-1 rounded-full bg-secondary hover:bg-secondary/70 border border-border/60 transition-colors"
              >
                {r}
              </button>
            ))}
          </div>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Qo'shimcha izoh (ixtiyoriy)..."
            rows={4}
            maxLength={1000}
            className="rounded-2xl"
          />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => onOpenChange(false)} className="rounded-full">
              Bekor qilish
            </Button>
            <Button onClick={submit} disabled={submitting} className="rounded-full bg-rose-500 hover:bg-rose-500/90 text-white">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Yuborish"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
