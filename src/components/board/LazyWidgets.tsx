import { lazy, Suspense, ComponentType } from 'react';
import { WidgetType } from '@/types/board';
import { Loader2 } from 'lucide-react';

// Lazy-load all 22 widgets — only the active ones get bundled at runtime
const LazyYouTube = lazy(() => import('@/components/board/widgets/YouTubeWidget').then(m => ({ default: m.YouTubeWidget })));
const LazyNotes = lazy(() => import('@/components/board/widgets/NotesWidget').then(m => ({ default: m.NotesWidget })));
const LazyTasks = lazy(() => import('@/components/board/widgets/TasksWidget').then(m => ({ default: m.TasksWidget })));
const LazyStickyNote = lazy(() => import('@/components/board/widgets/StickyNoteWidget').then(m => ({ default: m.StickyNoteWidget })));
const LazyTextLabel = lazy(() => import('@/components/board/widgets/TextLabelWidget').then(m => ({ default: m.TextLabelWidget })));
const LazyPomodoro = lazy(() => import('@/components/board/widgets/PomodoroWidget').then(m => ({ default: m.PomodoroWidget })));
const LazyFocus = lazy(() => import('@/components/board/widgets/FocusWidget').then(m => ({ default: m.FocusWidget })));
const LazySATTest = lazy(() => import('@/components/board/widgets/SATTestWidget').then(m => ({ default: m.SATTestWidget })));
const LazyPdfViewer = lazy(() => import('@/components/board/widgets/PdfViewerWidget').then(m => ({ default: m.PdfViewerWidget })));

const LazyPeriodicTable = lazy(() => import('@/components/board/widgets/PeriodicTableWidget').then(m => ({ default: m.PeriodicTableWidget })));
const LazyDictionary = lazy(() => import('@/components/board/widgets/DictionaryWidget').then(m => ({ default: m.DictionaryWidget })));
const LazyFlashcard = lazy(() => import('@/components/board/widgets/FlashcardWidget').then(m => ({ default: m.FlashcardWidget })));
const LazyMolViewer = lazy(() => import('@/components/board/widgets/MolViewerWidget').then(m => ({ default: m.MolViewerWidget })));
const LazyMolView = lazy(() => import('@/components/board/widgets/MolViewWidget').then(m => ({ default: m.MolViewWidget })));
const LazyCourse = lazy(() => import('@/components/board/widgets/CourseWidget').then(m => ({ default: m.CourseWidget })));
const LazyBook = lazy(() => import('@/components/board/widgets/BookWidget').then(m => ({ default: m.BookWidget })));
const LazyPhET = lazy(() => import('@/components/board/widgets/PhETWidget').then(m => ({ default: m.PhETWidget })));
const LazyStories = lazy(() => import('@/components/board/widgets/StoriesWidget').then(m => ({ default: m.StoriesWidget })));
const LazyVocabSAT = lazy(() => import('@/components/board/widgets/VocabSetWidget').then(m => ({ default: m.VocabSATWidget })));
const LazyVocabIELTS = lazy(() => import('@/components/board/widgets/VocabSetWidget').then(m => ({ default: m.VocabIELTSWidget })));
const LazyVocabRevision = lazy(() => import('@/components/board/widgets/VocabRevisionWidget').then(m => ({ default: m.VocabRevisionWidget })));

export const LAZY_WIDGET_COMPONENTS: Partial<Record<WidgetType, ComponentType<{ widgetId: string }>>> = {
  'youtube': LazyYouTube,
  'notes': LazyNotes,
  'tasks': LazyTasks,
  'sticky-note': LazyStickyNote,
  'text': LazyTextLabel,
  'pomodoro': LazyPomodoro,
  'focus': LazyFocus,
  'sat-test': LazySATTest,
  'pdf': LazyPdfViewer,
  'phet': LazyPhET,
  'periodic-table': LazyPeriodicTable,
  'dictionary': LazyDictionary,
  'flashcards': LazyFlashcard,
  'molviewer': LazyMolViewer,
  'molview': LazyMolView,
  'course': LazyCourse,
  'book': LazyBook,
  'stories': LazyStories,
  'vocab-sat': LazyVocabSAT,
  'vocab-ielts': LazyVocabIELTS,
  'vocab-revision': LazyVocabRevision,
};

export function WidgetFallback() {
  return (
    <div className="flex items-center justify-center w-full h-full bg-background/50">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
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
