import { useState, useRef, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Play, 
  Trash2, 
  Code2, 
  Terminal,
  Loader2,
  Copy,
  Check,
  RotateCcw,
  Maximize2,
  Minimize2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Language = "javascript" | "python" | "html" | "c";

interface CodeCompilerProps {
  className?: string;
}

const LANGUAGE_CONFIG: Record<Language, { name: string; ext: string; template: string }> = {
  javascript: {
    name: "JavaScript",
    ext: "js",
    template: `// JavaScript Code
console.log("Hello, World!");

// Try some code:
const sum = (a, b) => a + b;
console.log("Sum:", sum(5, 3));
`,
  },
  python: {
    name: "Python",
    ext: "py",
    template: `# Python Code
print("Hello, World!")

# Try some code:
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print(f"Factorial of 5: {factorial(5)}")
`,
  },
  html: {
    name: "HTML/CSS/JS",
    ext: "html",
    template: `<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: Arial, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    }
    .card {
      background: white;
      padding: 2rem;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
      text-align: center;
    }
    h1 { color: #333; margin-bottom: 1rem; }
    button {
      background: #667eea;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 16px;
    }
    button:hover { background: #5a67d8; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Hello, World!</h1>
    <p id="counter">Count: 0</p>
    <button onclick="increment()">Click Me</button>
  </div>
  <script>
    let count = 0;
    function increment() {
      count++;
      document.getElementById('counter').textContent = 'Count: ' + count;
    }
  </script>
</body>
</html>`,
  },
  c: {
    name: "C",
    ext: "c",
    template: `// C Code (simulated output)
#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    
    // Example: Calculate factorial
    int n = 5;
    int result = 1;
    for (int i = 1; i <= n; i++) {
        result *= i;
    }
    printf("Factorial of %d is %d\\n", n, result);
    
    return 0;
}
`,
  },
};

export function CodeCompiler({ className }: CodeCompilerProps) {
  const [language, setLanguage] = useState<Language>("javascript");
  const [code, setCode] = useState(LANGUAGE_CONFIG.javascript.template);
  const [output, setOutput] = useState<string>("");
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [pyodide, setPyodide] = useState<any>(null);
  const [pyodideLoading, setPyodideLoading] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Load Pyodide for Python
  const loadPyodide = useCallback(async () => {
    if (pyodide) return pyodide;
    
    setPyodideLoading(true);
    try {
      // @ts-ignore
      const py = await window.loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.24.1/full/"
      });
      setPyodide(py);
      setPyodideLoading(false);
      return py;
    } catch (error) {
      console.error("Failed to load Pyodide:", error);
      setPyodideLoading(false);
      return null;
    }
  }, [pyodide]);

  // Add Pyodide script to head
  useEffect(() => {
    if (!document.querySelector('script[src*="pyodide"]')) {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/pyodide/v0.24.1/full/pyodide.js";
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    setCode(LANGUAGE_CONFIG[lang].template);
    setOutput("");
  };

  const runJavaScript = () => {
    const logs: string[] = [];
    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;
    
    console.log = (...args) => logs.push(args.map(a => 
      typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)
    ).join(" "));
    console.error = (...args) => logs.push("❌ " + args.join(" "));
    console.warn = (...args) => logs.push("⚠️ " + args.join(" "));
    
    try {
      // eslint-disable-next-line no-new-func
      const result = new Function(code)();
      if (result !== undefined) {
        logs.push(`→ ${typeof result === 'object' ? JSON.stringify(result, null, 2) : result}`);
      }
      setOutput(logs.join("\n") || "✓ Code executed successfully (no output)");
    } catch (error: any) {
      setOutput(`❌ Error: ${error.message}`);
    } finally {
      console.log = originalLog;
      console.error = originalError;
      console.warn = originalWarn;
    }
  };

  const runPython = async () => {
    let py = pyodide;
    if (!py) {
      setOutput("⏳ Loading Python runtime...");
      py = await loadPyodide();
    }
    
    if (!py) {
      setOutput("❌ Failed to load Python runtime. Please try again.");
      return;
    }

    try {
      // Capture stdout
      py.runPython(`
import sys
from io import StringIO
sys.stdout = StringIO()
      `);
      
      py.runPython(code);
      
      const stdout = py.runPython("sys.stdout.getvalue()");
      setOutput(stdout || "✓ Code executed successfully (no output)");
    } catch (error: any) {
      setOutput(`❌ Error: ${error.message}`);
    }
  };

  const runHTML = () => {
    if (iframeRef.current) {
      const iframe = iframeRef.current;
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(code);
        doc.close();
      }
      setOutput("✓ HTML rendered in preview below");
    }
  };

  const runC = () => {
    // Simulate C output by parsing printf statements
    const printfRegex = /printf\s*\(\s*"([^"]*)"\s*(?:,\s*([^)]+))?\s*\)/g;
    const outputs: string[] = [];
    
    let match;
    while ((match = printfRegex.exec(code)) !== null) {
      let format = match[1];
      const args = match[2]?.split(",").map(a => a.trim()) || [];
      
      // Simple format string replacement
      let argIndex = 0;
      format = format.replace(/%[difs]/g, () => {
        const arg = args[argIndex++];
        if (arg) {
          // Try to evaluate simple expressions
          try {
            // eslint-disable-next-line no-new-func
            const value = new Function(`return ${arg}`)();
            return String(value);
          } catch {
            return arg;
          }
        }
        return "";
      });
      
      format = format.replace(/\\n/g, "\n");
      outputs.push(format);
    }
    
    if (outputs.length > 0) {
      setOutput(outputs.join(""));
    } else {
      setOutput("⚠️ C code simulation: Only printf statements are parsed.\nFor full C compilation, use an online C compiler.");
    }
  };

  const runCode = async () => {
    setIsRunning(true);
    setOutput("");
    
    try {
      switch (language) {
        case "javascript":
          runJavaScript();
          break;
        case "python":
          await runPython();
          break;
        case "html":
          runHTML();
          break;
        case "c":
          runC();
          break;
      }
    } finally {
      setIsRunning(false);
    }
  };

  const copyCode = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Code copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const resetCode = () => {
    setCode(LANGUAGE_CONFIG[language].template);
    setOutput("");
  };

  return (
    <Card className={cn("overflow-hidden", isExpanded && "fixed inset-4 z-50", className)}>
      <CardHeader className="pb-3 bg-muted/30">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Code2 className="h-5 w-5" />
            Code Compiler
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        
        {/* Language Tabs */}
        <div className="flex gap-1 mt-2">
          {(Object.keys(LANGUAGE_CONFIG) as Language[]).map((lang) => (
            <Button
              key={lang}
              variant={language === lang ? "default" : "outline"}
              size="sm"
              onClick={() => handleLanguageChange(lang)}
              className="text-xs"
            >
              {LANGUAGE_CONFIG[lang].name}
            </Button>
          ))}
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <div className={cn("grid", isExpanded ? "grid-cols-2 h-[calc(100vh-12rem)]" : "grid-cols-1")}>
          {/* Code Editor */}
          <div className="border-r">
            <div className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b">
              <Badge variant="outline" className="text-xs">
                {LANGUAGE_CONFIG[language].name}
              </Badge>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={copyCode}>
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={resetCode}>
                  <RotateCcw className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setCode("")}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
            <Textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={cn(
                "font-mono text-sm rounded-none border-0 resize-none focus-visible:ring-0",
                isExpanded ? "h-[calc(100%-2.5rem)]" : "min-h-[200px]"
              )}
              placeholder="Write your code here..."
              spellCheck={false}
            />
          </div>
          
          {/* Output Panel */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between px-3 py-2 bg-muted/50 border-b">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4" />
                <span className="text-sm font-medium">Output</span>
                {pyodideLoading && language === "python" && (
                  <Badge variant="secondary" className="text-xs gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Loading Python...
                  </Badge>
                )}
              </div>
              <Button 
                onClick={runCode} 
                disabled={isRunning || !code.trim()}
                size="sm"
                className="gap-2"
              >
                {isRunning ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Run
              </Button>
            </div>
            
            <ScrollArea className={cn(isExpanded ? "h-[calc(100%-2.5rem)]" : "h-[200px]")}>
              <pre className="p-3 font-mono text-sm whitespace-pre-wrap">
                {output || <span className="text-muted-foreground">Click "Run" to execute your code</span>}
              </pre>
            </ScrollArea>
            
            {/* HTML Preview */}
            {language === "html" && (
              <div className="border-t">
                <div className="px-3 py-2 bg-muted/50 border-b">
                  <span className="text-sm font-medium">Preview</span>
                </div>
                <iframe
                  ref={iframeRef}
                  className={cn("w-full bg-white", isExpanded ? "h-[300px]" : "h-[150px]")}
                  sandbox="allow-scripts"
                  title="HTML Preview"
                />
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
