import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import DOMPurify from "dompurify";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import {
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  List,
  Quote,
  ChevronDown,
  Palette,
  Type,
  ToggleLeft,
} from "lucide-react";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const COLORS = [
  { name: "Default", value: "" },
  { name: "Red", value: "#ef4444" },
  { name: "Orange", value: "#f97316" },
  { name: "Yellow", value: "#eab308" },
  { name: "Green", value: "#22c55e" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Purple", value: "#a855f7" },
  { name: "Pink", value: "#ec4899" },
];

// Configure DOMPurify to allow safe formatting tags only
const ALLOWED_TAGS = ['b', 'i', 'u', 'strong', 'em', 'h1', 'h2', 'h3', 'p', 'br', 'ul', 'ol', 'li', 'blockquote', 'details', 'summary', 'div', 'span', 'font'];
const ALLOWED_ATTR = ['class', 'style', 'color', 'open'];

export function RichTextEditor({ value, onChange, placeholder, className }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);

  // Sanitize HTML content to prevent XSS attacks
  const sanitizedValue = useMemo(() => {
    return DOMPurify.sanitize(value, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
      ALLOW_DATA_ATTR: false,
    });
  }, [value]);

  const execCommand = useCallback((command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    updateContent();
  }, []);

  const updateContent = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleHeading = (level: 1 | 2) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const selectedText = range.toString();

    if (selectedText) {
      const heading = document.createElement(level === 1 ? 'h1' : 'h2');
      heading.textContent = selectedText;
      heading.className = level === 1 ? 'text-2xl font-bold my-2' : 'text-xl font-semibold my-2';
      range.deleteContents();
      range.insertNode(heading);
      updateContent();
    } else {
      execCommand('formatBlock', level === 1 ? 'h1' : 'h2');
    }
  };

  const handleBulletList = () => {
    execCommand('insertUnorderedList');
  };

  const handleQuote = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const selectedText = range.toString();

    if (selectedText) {
      const blockquote = document.createElement('blockquote');
      blockquote.textContent = selectedText;
      blockquote.className = 'border-l-4 border-primary pl-4 italic my-2 text-muted-foreground';
      range.deleteContents();
      range.insertNode(blockquote);
      updateContent();
    } else {
      execCommand('formatBlock', 'blockquote');
    }
  };

  const handleToggle = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    const selectedText = range.toString() || 'Toggle content';

    const details = document.createElement('details');
    details.className = 'my-2 p-2 bg-muted rounded-lg';
    
    const summary = document.createElement('summary');
    summary.className = 'cursor-pointer font-medium';
    summary.textContent = 'Click to expand';
    
    const content = document.createElement('div');
    content.className = 'mt-2 pl-4';
    content.textContent = selectedText;

    details.appendChild(summary);
    details.appendChild(content);

    range.deleteContents();
    range.insertNode(details);
    updateContent();
  };

  const handleColorChange = (color: string) => {
    if (color) {
      execCommand('foreColor', color);
    } else {
      execCommand('removeFormat');
    }
    setShowColorPicker(false);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
    updateContent();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Handle keyboard shortcuts
    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'b':
          e.preventDefault();
          execCommand('bold');
          break;
        case 'i':
          e.preventDefault();
          execCommand('italic');
          break;
        case 'u':
          e.preventDefault();
          execCommand('underline');
          break;
      }
    }
  };

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Toolbar */}
      <div className="flex items-center gap-1 p-2 border-b bg-muted/30 flex-wrap">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => execCommand('bold')}
          title="Bold (Ctrl+B)"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => execCommand('italic')}
          title="Italic (Ctrl+I)"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => execCommand('underline')}
          title="Underline (Ctrl+U)"
        >
          <Underline className="h-4 w-4" />
        </Button>

        <Separator orientation="vertical" className="h-6 mx-1" />

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => handleHeading(1)}
          title="Heading 1"
        >
          <Heading1 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => handleHeading(2)}
          title="Heading 2"
        >
          <Heading2 className="h-4 w-4" />
        </Button>

        <Separator orientation="vertical" className="h-6 mx-1" />

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={handleBulletList}
          title="Bulleted List"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={handleQuote}
          title="Quote"
        >
          <Quote className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={handleToggle}
          title="Toggle/Collapsible"
        >
          <ToggleLeft className="h-4 w-4" />
        </Button>

        <Separator orientation="vertical" className="h-6 mx-1" />

        <Popover open={showColorPicker} onOpenChange={setShowColorPicker}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1"
              title="Text Color"
            >
              <Palette className="h-4 w-4" />
              <ChevronDown className="h-3 w-3" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2" align="start">
            <div className="grid grid-cols-4 gap-1">
              {COLORS.map((color) => (
                <button
                  key={color.name}
                  className={`w-8 h-8 rounded-md border-2 hover:scale-110 transition-transform ${
                    color.value ? '' : 'bg-gradient-to-br from-gray-100 to-gray-300 dark:from-gray-700 dark:to-gray-500'
                  }`}
                  style={{ backgroundColor: color.value || undefined }}
                  onClick={() => handleColorChange(color.value)}
                  title={color.name}
                />
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => execCommand('removeFormat')}
          title="Formatlashni tozalash"
        >
          <Type className="h-4 w-4" />
        </Button>
      </div>

      {/* Editor */}
      <EditorSurface
        editorRef={editorRef}
        sanitizedValue={sanitizedValue}
        onInput={updateContent}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
      />

      <style>{`
        [contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: hsl(var(--muted-foreground));
          pointer-events: none;
        }
        [contenteditable] h1 {
          font-size: 1.5rem;
          font-weight: bold;
          margin: 0.5rem 0;
        }
        [contenteditable] h2 {
          font-size: 1.25rem;
          font-weight: 600;
          margin: 0.5rem 0;
        }
        [contenteditable] ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin: 0.5rem 0;
        }
        [contenteditable] blockquote {
          border-left: 4px solid hsl(var(--primary));
          padding-left: 1rem;
          font-style: italic;
          margin: 0.5rem 0;
          color: hsl(var(--muted-foreground));
        }
        [contenteditable] details {
          margin: 0.5rem 0;
          padding: 0.5rem;
          background: hsl(var(--muted));
          border-radius: 0.5rem;
        }
        [contenteditable] details summary {
          cursor: pointer;
          font-weight: 500;
        }
        [contenteditable] details > div {
          margin-top: 0.5rem;
          padding-left: 1rem;
        }
      `}</style>
    </div>
  );
}

interface EditorSurfaceProps {
  editorRef: React.RefObject<HTMLDivElement>;
  sanitizedValue: string;
  onInput: () => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  placeholder?: string;
}

// Uncontrolled contentEditable surface — innerHTML is only synced when the
// external value diverges from the DOM. Prevents cursor jumping to start
// (the "reverse / nonsense typing" bug) on every keystroke.
function EditorSurface({ editorRef, sanitizedValue, onInput, onPaste, onKeyDown, placeholder }: EditorSurfaceProps) {
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== sanitizedValue) {
      el.innerHTML = sanitizedValue;
    }
  }, [sanitizedValue, editorRef]);

  return (
    <div
      ref={editorRef}
      contentEditable
      dir="ltr"
      className="flex-1 p-4 outline-none overflow-auto prose prose-sm dark:prose-invert max-w-none text-left"
      onInput={onInput}
      onPaste={onPaste}
      onKeyDown={onKeyDown}
      data-placeholder={placeholder}
      style={{ minHeight: "200px", direction: "ltr", unicodeBidi: "plaintext" }}
      suppressContentEditableWarning
    />
  );
}
