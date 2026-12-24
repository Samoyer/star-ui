import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/cn";

type TokenType = "plain" | "keyword" | "string" | "comment" | "type" | "number";

interface HighlightToken {
  type: TokenType;
  value: string;
}

const KEYWORDS = new Set([
  "import",
  "export",
  "from",
  "default",
  "const",
  "let",
  "var",
  "function",
  "return",
  "if",
  "else",
  "for",
  "while",
  "switch",
  "case",
  "break",
  "continue",
  "new",
  "typeof",
  "instanceof",
  "as",
  "type",
  "interface",
  "extends",
  "true",
  "false",
  "null",
  "undefined",
  "void",
]);

const TOKEN_REGEX =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;

function tokenize(code: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let lastIndex = 0;

  for (const match of code.matchAll(TOKEN_REGEX)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: "plain", value: code.slice(lastIndex, start) });
    }
    const text = match[0];
    let type: TokenType = "plain";
    if (text.startsWith("//") || text.startsWith("/*")) {
      type = "comment";
    } else if (text.startsWith('"') || text.startsWith("'") || text.startsWith("`")) {
      type = "string";
    } else if (/^\d/.test(text)) {
      type = "number";
    } else if (KEYWORDS.has(text)) {
      type = "keyword";
    } else if (/^[A-Z]/.test(text)) {
      type = "type";
    }
    tokens.push({ type, value: text });
    lastIndex = start + text.length;
  }

  if (lastIndex < code.length) {
    tokens.push({ type: "plain", value: code.slice(lastIndex) });
  }
  return tokens;
}

const TOKEN_CLASSES: Record<TokenType, string> = {
  plain: "text-[#dbe4ff]",
  keyword: "text-[#c4b5fd]",
  string: "text-[#86efac]",
  comment: "text-[#7c8db0] italic",
  type: "text-[#7dd3fc]",
  number: "text-[#fcd34d]",
};

export interface CodeViewerProps {
  usageCode: string;
  sourceCode: string;
  fileName: string;
  className?: string;
}

export function CodeViewer({ usageCode, sourceCode, fileName, className }: CodeViewerProps) {
  const [mode, setMode] = useState<"usage" | "source">("usage");
  const [copied, setCopied] = useState(false);

  const activeCode = mode === "usage" ? usageCode : sourceCode;
  const tokens = useMemo(() => tokenize(activeCode), [activeCode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-border)] bg-[color-mix(in_oklab,var(--star-bg)_92%,black_8%)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--star-border)] px-3.5 py-2.5">
        <div className="flex items-center gap-1 rounded-lg border border-[var(--star-border)] bg-[var(--star-surface)] p-0.5">
          <button
            type="button"
            onClick={() => setMode("usage")}
            className={cn(
              "cursor-pointer rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors duration-150",
              mode === "usage"
                ? "bg-[color-mix(in_oklab,var(--star-accent)_24%,var(--star-surface-elevated))] text-[var(--star-text)]"
                : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
            )}
          >
            用法示例
          </button>
          <button
            type="button"
            onClick={() => setMode("source")}
            className={cn(
              "cursor-pointer rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors duration-150",
              mode === "source"
                ? "bg-[color-mix(in_oklab,var(--star-accent)_24%,var(--star-surface-elevated))] text-[var(--star-text)]"
                : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
            )}
          >
            完整源码
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-star-mono hidden text-[13px] text-[var(--star-text-muted)] sm:inline">
            {fileName}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--star-border)] bg-[var(--star-surface)] px-2.5 py-1 text-[13px] font-medium text-[var(--star-text)] transition-[border-color,background-color] duration-150 hover:border-[var(--star-border-strong)] hover:bg-[var(--star-surface-elevated)]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                <span>已复制</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>复制代码</span>
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="font-star-mono max-h-[380px] overflow-auto p-4 text-[13px] leading-relaxed">
        <code>
          {tokens.map((tok, index) => (
            <span key={index} className={TOKEN_CLASSES[tok.type]}>
              {tok.value}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
