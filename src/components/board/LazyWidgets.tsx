import { lazy, Suspense, ComponentType } from 'react';
import { WidgetType } from '@/types/board';
import { SpinnerGap } from "@phosphor-icons/react";

// Lazy-load all 22 widgets — only the active ones get bundled at runtime
const LazyYouTube = lazy(() => import('@/components/board/widgets/YouTubeWidget').then(m => ({ default: m.YouTubeWidget })));
const LazyNotes = lazy(() => import('@/components/board/widgets/NotesWidget').then(m => ({ default: m.NotesWidget })));
const LazyTasks = lazy(() => import('@/components/board/widgets/TasksWidget').then(m => ({ default: m.TasksWidget })));
const LazyStickyNote = lazy(() => import('@/components/board/widgets/StickyNoteWidget').then(m => ({ default: m.StickyNoteWidget })));
const LazyTextLabel = lazy(() => import('@/components/board/widgets/TextLabelWidget').then(m => ({ default: m.TextLabelWidget })));
const LazyPomodoro = lazy(() => import('@/components/board/widgets/PomodoroWidget').then(m => ({ default: m.PomodoroWidget })));
const LazySATTest = lazy(() => import('@/components/board/widgets/SATTestWidget').then(m => ({ default: m.SATTestWidget })));
const LazyPdfViewer = lazy(() => import('@/components/board/widgets/PdfViewerWidget').then(m => ({ default: m.PdfViewerWidget })));
const LazyAISearch = lazy(() => import('@/components/board/widgets/AISearchWidget').then(m => ({ default: m.AISearchWidget })));
const LazyAITutor = lazy(() => import('@/components/board/widgets/AITutorWidget').then(m => ({ default: m.AITutorWidget })));
const LazyWikipedia = lazy(() => import('@/components/board/widgets/WikipediaWidget').then(m => ({ default: m.WikipediaWidget })));
const LazyPhET = lazy(() => import('@/components/board/widgets/PhETWidget').then(m => ({ default: m.PhETWidget })));
const LazyPeriodicTable = lazy(() => import('@/components/board/widgets/PeriodicTableWidget').then(m => ({ default: m.PeriodicTableWidget })));
const LazyDictionary = lazy(() => import('@/components/board/widgets/DictionaryWidget').then(m => ({ default: m.DictionaryWidget })));
const LazyFlashcard = lazy(() => import('@/components/board/widgets/FlashcardWidget').then(m => ({ default: m.FlashcardWidget })));
const LazyGeoGebra = lazy(() => import('@/components/board/widgets/GeoGebraWidget').then(m => ({ default: m.GeoGebraWidget })));
const LazyDesmos = lazy(() => import('@/components/board/widgets/DesmosWidget').then(m => ({ default: m.DesmosWidget })));
const LazyKhanAcademy = lazy(() => import('@/components/board/widgets/KhanAcademyWidget').then(m => ({ default: m.KhanAcademyWidget })));
const LazyWebEmbed = lazy(() => import('@/components/board/widgets/WebEmbedWidget').then(m => ({ default: m.WebEmbedWidget })));
const LazyEssay = lazy(() => import('@/components/board/widgets/EssayWidget').then(m => ({ default: m.EssayWidget })));
const LazySymbolab = lazy(() => import('@/components/board/widgets/SymbolabWidget').then(m => ({ default: m.SymbolabWidget })));
const LazyOPhysics = lazy(() => import('@/components/board/widgets/OPhysicsWidget').then(m => ({ default: m.OPhysicsWidget })));
const LazyMolViewer = lazy(() => import('@/components/board/widgets/MolViewerWidget').then(m => ({ default: m.MolViewerWidget })));
const LazyMolView = lazy(() => import('@/components/board/widgets/MolViewWidget').then(m => ({ default: m.MolViewWidget })));
const LazyCourse = lazy(() => import('@/components/board/widgets/CourseWidget').then(m => ({ default: m.CourseWidget })));

export const LAZY_WIDGET_COMPONENTS: Record<WidgetType, ComponentType<{ widgetId: string }>> = {
  'youtube': LazyYouTube,
  'notes': LazyNotes,
  'tasks': LazyTasks,
  'sticky-note': LazyStickyNote,
  'text': LazyTextLabel,
  'pomodoro': LazyPomodoro,
  'sat-test': LazySATTest,
  'pdf': LazyPdfViewer,
  'ai-search': LazyAISearch,
  'ai-tutor': LazyAITutor,
  'wikipedia': LazyWikipedia,
  'phet': LazyPhET,
  'periodic-table': LazyPeriodicTable,
  'dictionary': LazyDictionary,
  'flashcards': LazyFlashcard,
  'geogebra': LazyGeoGebra,
  'desmos': LazyDesmos,
  'khan-academy': LazyKhanAcademy,
  'web-embed': LazyWebEmbed,
  'essay': LazyEssay,
  'symbolab': LazySymbolab,
  'ophysics': LazyOPhysics,
  'molviewer': LazyMolViewer,
  'molview': LazyMolView,
  'course': LazyCourse,
};

export function WidgetFallback() {
  return (
    <div className="flex items-center justify-center w-full h-full bg-background/50">
      <SpinnerGap className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

export function LazyWidgetWrapper({ type, widgetId }: { type: WidgetType; widgetId: string }) {
  const Component = LAZY_WIDGET_COMPONENTS[type];
  if (!Component) return null;
  return (
    <Suspense fallback={<WidgetFallback />}>
      <Component widgetId={widgetId} />
    </Suspense>
  );
}
