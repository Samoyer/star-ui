import { useEffect, useMemo, useState } from "react";
import { Check, Copy, LoaderCircle } from "lucide-react";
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
  plain: "text-[#c9cedb]",
  keyword: "text-[#b4a7f5]",
  string: "text-[#9fd8b0]",
  comment: "text-[#6b7388] italic",
  type: "text-[#8cc8f0]",
  number: "text-[#e8c87a]",
};

const sourceCache = new Map<string, string>();

export interface CodeViewerProps {
  usageCode: string;
  loadSource: () => Promise<string>;
  fileName: string;
  className?: string;
}

export function CodeViewer({ usageCode, loadSource, fileName, className }: CodeViewerProps) {
  const [mode, setMode] = useState<"usage" | "source">("usage");
  const [copied, setCopied] = useState(false);
  const [sourceCode, setSourceCode] = useState<string>(() => sourceCache.get(fileName) ?? "");
  const [loadingSource, setLoadingSource] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const cached = sourceCache.get(fileName);
    if (cached) {
      setSourceCode(cached);
      setLoadingSource(false);
      return;
    }
    if (mode !== "source") {
      setSourceCode("");
      return;
    }
    setLoadingSource(true);
    loadSource()
      .then((src) => {
        sourceCache.set(fileName, src);
        if (!cancelled) {
          setSourceCode(src);
          setLoadingSource(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSourceCode("// 源码加载失败，请重试");
          setLoadingSource(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [fileName, loadSource, mode]);

  const activeCode = mode === "usage" ? usageCode : sourceCode;
  const tokens = useMemo(() => tokenize(activeCode), [activeCode]);

  const handleCopy = async () => {
    try {
      let textToCopy = activeCode;
      if (mode === "source" && !textToCopy) {
        textToCopy = sourceCache.get(fileName) ?? (await loadSource());
        sourceCache.set(fileName, textToCopy);
        setSourceCode(textToCopy);
      }
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-[var(--star-radius)] border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg)_70%,black)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--star-hairline)] px-4 py-0">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setMode("usage")}
            className={cn(
              "cursor-pointer py-3 text-[12px] font-medium transition-colors duration-150",
              mode === "usage"
                ? "text-[var(--star-text)] shadow-[inset_0_-1px_0_var(--star-text)]"
                : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
            )}
          >
            用法示例
          </button>
          <button
            type="button"
            onClick={() => setMode("source")}
            className={cn(
              "cursor-pointer py-3 text-[12px] font-medium transition-colors duration-150",
              mode === "source"
                ? "text-[var(--star-text)] shadow-[inset_0_-1px_0_var(--star-text)]"
                : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
            )}
          >
            完整源码
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-star-mono hidden text-[12px] text-[var(--star-text-faint)] sm:inline">
            {fileName}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--star-radius-control)] border border-[var(--star-hairline-strong)] px-2.5 text-[12px] font-medium text-[var(--star-text)] transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--star-text)_6%,transparent)]"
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
        {mode === "source" && loadingSource ? (
          <div className="flex items-center gap-2 py-6 text-[var(--star-text-muted)]">
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>正在加载组件源码...</span>
          </div>
        ) : (
          <code>
            {tokens.map((tok, index) => (
              <span key={index} className={TOKEN_CLASSES[tok.type]}>
                {tok.value}
              </span>
            ))}
          </code>
        )}
      </pre>
    </div>
  );
}
