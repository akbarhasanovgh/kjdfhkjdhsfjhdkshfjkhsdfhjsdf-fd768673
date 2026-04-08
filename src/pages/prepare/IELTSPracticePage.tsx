import { useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, BookOpen, Headphones, PenLine, Mic,
  ChevronRight, Monitor, FileText, GraduationCap,
  Play, Target, Sparkles, Clock
} from "lucide-react";

type TabMode = "practice" | "learn";

const practiceSections = [
  {
    key: "reading",
    title: "Reading",
    icon: BookOpen,
    description: "Academic passage o'qish va savollarni yechish",
    topics: [
      { title: "True / False / Not Given", desc: "Ma'lumotni aniqlash va tahlil qilish" },
      { title: "Matching Headings", desc: "Paragraf sarlavhalarini moslashtirish" },
      { title: "Summary Completion", desc: "Xulosa to'ldirish mashqlari" },
      { title: "Multiple Choice", desc: "To'g'ri javobni tanlash" },
      { title: "Sentence Completion", desc: "Gap to'ldirish mashqlari" },
      { title: "Matching Information", desc: "Ma'lumotni paragrafga moslashtirish" },
    ],
  },
  {
    key: "listening",
    title: "Listening",
    icon: Headphones,
    description: "Audio tinglash va savollarni yechish",
    topics: [
      { title: "Section 1 — Kundalik suhbat", desc: "Ikki kishi orasidagi dialog" },
      { title: "Section 2 — Monolog", desc: "Kundalik mavzuda monolog" },
      { title: "Section 3 — Akademik dialog", desc: "O'quv muhitidagi suhbat" },
      { title: "Section 4 — Akademik leksiya", desc: "Universitetdagi ma'ruza" },
      { title: "Note Completion", desc: "Eslatma to'ldirish mashqlari" },
      { title: "Map / Diagram Labeling", desc: "Xarita va diagramma belgilash" },
    ],
  },
  {
    key: "writing",
    title: "Writing",
    icon: PenLine,
    description: "Task 1 va Task 2 yozish mashqlari",
    topics: [
      { title: "Task 1 — Line Graph", desc: "Chiziqli grafik tavsifi" },
      { title: "Task 1 — Bar Chart", desc: "Ustunli diagramma tavsifi" },
      { title: "Task 1 — Pie Chart", desc: "Doira diagrammasi tavsifi" },
      { title: "Task 1 — Table", desc: "Jadval ma'lumotlari tavsifi" },
      { title: "Task 1 — Process / Map", desc: "Jarayon yoki xarita tavsifi" },
      { title: "Task 2 — Opinion Essay", desc: "Fikr bildirish insho" },
      { title: "Task 2 — Discussion Essay", desc: "Munozara insho" },
      { title: "Task 2 — Problem/Solution", desc: "Muammo va yechim insho" },
    ],
  },
  {
    key: "speaking",
    title: "Speaking",
    icon: Mic,
    description: "Part 1-3 gaplashish mashqlari",
    topics: [
      { title: "Part 1 — Introduction", desc: "O'zingiz haqida savol-javob" },
      { title: "Part 2 — Cue Card", desc: "2 daqiqa mavzu bo'yicha gapirish" },
      { title: "Part 3 — Discussion", desc: "Chuqur muhokama va dalillash" },
      { title: "Fluency mashqlari", desc: "Ravon gapirish usullari" },
      { title: "Pronunciation", desc: "Talaffuz va intonatsiya" },
    ],
  },
];

const learnSections = [
  {
    key: "reading",
    title: "Reading Strategies",
    icon: BookOpen,
    description: "O'qish strategiyalari va texnikalari",
    resources: [
      { title: "Skimming va Scanning texnikasi", type: "lesson" },
      { title: "Vaqtni boshqarish — 20 daqiqa qoidasi", type: "lesson" },
      { title: "Savol turlariga yondashuv", type: "lesson" },
    ],
  },
  {
    key: "listening",
    title: "Listening Skills",
    icon: Headphones,
    description: "Tinglash ko'nikmalari va usullari",
    resources: [
      { title: "Predictive listening texnikasi", type: "lesson" },
      { title: "Spelling va raqamlarni yozish", type: "lesson" },
      { title: "Signal so'zlarni tanish", type: "lesson" },
    ],
  },
  {
    key: "writing",
    title: "Writing Mastery",
    icon: PenLine,
    description: "Yozish mahoratini oshirish",
    resources: [
      { title: "Band 7+ uchun vocabulary", type: "lesson" },
      { title: "Task Achievement — nima baholanadi?", type: "lesson" },
      { title: "Coherence va Cohesion qoidalari", type: "lesson" },
    ],
  },
  {
    key: "speaking",
    title: "Speaking Confidence",
    icon: Mic,
    description: "Og'zaki nutqni rivojlantirish",
    resources: [
      { title: "Idiomatic expressions", type: "lesson" },
      { title: "Filler words va ularni kamaytirish", type: "lesson" },
      { title: "Complex sentences og'zaki nutqda", type: "lesson" },
    ],
  },
];

export default function IELTSPracticePage() {
  const [activeTab, setActiveTab] = useState<TabMode>("practice");
  const [selectedSection, setSelectedSection] = useState<string>("reading");

  const sections = activeTab === "practice" ? practiceSections : learnSections;
  const currentSection = sections.find((s) => s.key === selectedSection) || sections[0];

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-foreground text-background">
          <div className="container mx-auto px-4 py-6 sm:py-8">
            <Link
              to="/prepare"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide opacity-70 hover:opacity-100 mb-4 transition-opacity"
            >
              <ArrowLeft className="w-4 h-4" />
              Barcha imtihonlar
            </Link>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-background/20 border border-background/30 flex items-center justify-center">
                <Monitor className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                  IELTS Tayyorgarlik
                </h1>
                <p className="text-sm opacity-70">
                  Cambridge uslubida mashq qiling va strategiyalarni o'rganing
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 mt-5 text-xs font-bold opacity-60">
              <div className="flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" />
                <span>Cambridge uslubida</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Real vaqt limiti</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI baholash</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="border-b-2 border-foreground/10">
          <div className="container mx-auto px-4 flex gap-0">
            {[
              { key: "practice" as const, label: "Practice", icon: FileText },
              { key: "learn" as const, label: "O'rganish", icon: GraduationCap },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setSelectedSection("reading");
                  }}
                  className={cn(
                    "px-5 py-3.5 text-xs font-bold uppercase tracking-wide flex items-center gap-2 border-b-2 -mb-[2px] transition-colors",
                    activeTab === tab.key
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Sidebar */}
            <div className="lg:w-72 shrink-0">
              <div className="border-2 border-foreground sticky top-20">
                <div className="bg-foreground text-background px-4 py-3">
                  <h3 className="text-xs font-black uppercase tracking-[0.15em]">
                    Bo'limlar
                  </h3>
                </div>
                <div className="divide-y-2 divide-foreground/10">
                  {sections.map((section) => {
                    const Icon = section.icon;
                    return (
                      <button
                        key={section.key}
                        onClick={() => setSelectedSection(section.key)}
                        className={cn(
                          "w-full text-left px-4 py-3 flex items-center gap-3 transition-colors duration-200",
                          currentSection?.key === section.key
                            ? "bg-foreground text-background font-black"
                            : "hover:bg-secondary"
                        )}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="text-sm font-bold">{section.title}</span>
                        <ChevronRight className="w-4 h-4 ml-auto opacity-50" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {activeTab === "practice" ? (
                <PracticeContent section={currentSection as typeof practiceSections[0]} />
              ) : (
                <LearnContent section={currentSection as typeof learnSections[0]} />
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function PracticeContent({ section }: { section: typeof practiceSections[0] }) {
  const Icon = section.icon;

  return (
    <motion.div
      key={section.key}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Section Header */}
      <div className="border-2 border-foreground p-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wide">{section.title}</h2>
            <p className="text-[11px] text-muted-foreground">{section.description}</p>
          </div>
        </div>
      </div>

      {/* Topics */}
      <div className="space-y-2">
        {section.topics.map((topic, i) => (
          <motion.div
            key={topic.title}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
          >
            <div
              className={cn(
                "flex items-center gap-4 p-4 border-2 border-foreground/10",
                "hover:border-foreground hover:bg-secondary/50 transition-all group cursor-pointer"
              )}
            >
              <div className="w-8 h-8 bg-secondary flex items-center justify-center text-xs font-black shrink-0">
                {i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold group-hover:text-primary transition-colors">
                  {topic.title}
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">{topic.desc}</p>
              </div>
              <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0 shrink-0">
                Tez kunda
              </Badge>
              <ChevronRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity shrink-0" />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-8 border-2 border-dashed border-foreground/20 p-8 text-center">
        <Sparkles className="w-8 h-8 mx-auto mb-3 opacity-30" />
        <h3 className="text-sm font-black uppercase mb-1">Mashqlar tez kunda qo'shiladi</h3>
        <p className="text-[11px] text-muted-foreground">
          Real IELTS imtihon savollariga o'xshash interaktiv mashqlar tayyorlanmoqda
        </p>
      </div>
    </motion.div>
  );
}

function LearnContent({ section }: { section: typeof learnSections[0] }) {
  const Icon = section.icon;

  return (
    <motion.div
      key={section.key}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {/* Section Header */}
      <div className="border-2 border-foreground p-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-foreground text-background flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-black uppercase tracking-wide">{section.title}</h2>
            <p className="text-[11px] text-muted-foreground">{section.description}</p>
          </div>
        </div>
      </div>

      {/* Resources */}
      <div className="space-y-2">
        {section.resources.map((res, i) => (
          <motion.div
            key={res.title}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
          >
            <div
              className={cn(
                "flex items-center gap-4 p-4 border-2 border-foreground/10",
                "hover:border-foreground hover:bg-secondary/50 transition-all group cursor-pointer"
              )}
            >
              <div className="w-8 h-8 bg-secondary flex items-center justify-center text-xs font-black shrink-0">
                {i + 1}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold group-hover:text-primary transition-colors">
                  {res.title}
                </h4>
              </div>
              <Badge variant="outline" className="text-[10px] rounded-none px-1.5 py-0 shrink-0">
                {res.type === "video" ? (
                  <><Play className="w-3 h-3 mr-1" />Video</>
                ) : (
                  "Dars"
                )}
              </Badge>
              <ChevronRight className="w-4 h-4 opacity-30 group-hover:opacity-100 transition-opacity shrink-0" />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-8 border-2 border-dashed border-foreground/20 p-8 text-center">
        <GraduationCap className="w-8 h-8 mx-auto mb-3 opacity-30" />
        <h3 className="text-sm font-black uppercase mb-1">Ko'proq materiallar tez kunda</h3>
        <p className="text-[11px] text-muted-foreground">
          Video darslar, YouTube kurslar va interaktiv mashqlar qo'shilmoqda
        </p>
      </div>
    </motion.div>
  );
}
