import React, { useMemo } from "react";
import { Terminal } from "lucide-react";
import { cn } from "@/lib/cn";
import { StarCopyButton } from "./star-button-group";
import type { StarSurfaceStyle } from "./star-provider";

export type TokenType =
  | "plain"
  | "keyword"
  | "string"
  | "comment"
  | "type"
  | "number"
  | "flag"
  | "prompt";

export interface HighlightToken {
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
  "do",
  "switch",
  "case",
  "break",
  "continue",
  "new",
  "typeof",
  "instanceof",
  "in",
  "of",
  "as",
  "type",
  "interface",
  "extends",
  "implements",
  "async",
  "await",
  "try",
  "catch",
  "finally",
  "throw",
  "true",
  "false",
  "null",
  "undefined",
  "void",
  "pnpm",
  "npm",
  "npx",
  "git",
  "cd",
  "mkdir",
  "curl",
  "echo",
  "cat",
]);

const HASH_COMMENT_LANGS = new Set(["sh", "bash", "zsh", "shell", "py", "python", "yaml", "yml", "toml"]);

const CODE_TOKEN_REGEX =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b0x[0-9A-Fa-f]+\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;

const SHELL_TOKEN_REGEX =
  /(#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|(?:^|\s)(?:--?[A-Za-z][A-Za-z0-9_-]*)|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$-]*\b)/g;

export function tokenizeCode(code: string, language: string, variant: "code" | "terminal"): HighlightToken[] {
  const isShell = variant === "terminal" || HASH_COMMENT_LANGS.has(language.toLowerCase());
  const regex = isShell ? SHELL_TOKEN_REGEX : CODE_TOKEN_REGEX;
  const tokens: HighlightToken[] = [];
  let lastIndex = 0;

  for (const match of code.matchAll(regex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push({ type: "plain", value: code.slice(lastIndex, start) });
    }
    const text = match[0];
    let type: TokenType = "plain";
    if (isShell && text.startsWith("#")) {
      type = "comment";
    } else if (!isShell && (text.startsWith("//") || text.startsWith("/*"))) {
      type = "comment";
    } else if (text.startsWith('"') || text.startsWith("'") || text.startsWith("`")) {
      type = "string";
    } else if (isShell && /^\s*--?[A-Za-z]/.test(text)) {
      const leadingSpace = text.match(/^\s*/)?.[0] ?? "";
      if (leadingSpace) {
        tokens.push({ type: "plain", value: leadingSpace });
      }
      tokens.push({ type: "flag", value: text.slice(leadingSpace.length) });
      lastIndex = start + text.length;
      continue;
    } else if (/^\d/.test(text)) {
      type = "number";
    } else if (KEYWORDS.has(text)) {
      type = "keyword";
    } else if (!isShell && /^[A-Z]/.test(text)) {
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

export function splitTokensIntoLines(tokens: HighlightToken[], variant: "code" | "terminal"): HighlightToken[][] {
  const lines: HighlightToken[][] = [[]];
  for (const token of tokens) {
    if (!token.value.includes("\n")) {
      lines[lines.length - 1].push(token);
      continue;
    }
    const parts = token.value.split("\n");
    parts.forEach((part, idx) => {
      if (idx > 0) {
        lines.push([]);
      }
      if (part.length > 0) {
        lines[lines.length - 1].push({ type: token.type, value: part });
      }
    });
  }

  if (variant === "terminal") {
    return lines.map((lineTokens) => {
      const first = lineTokens[0];
      if (!first || first.type !== "plain") return lineTokens;
      const promptMatch = first.value.match(/^(\s*[$>❯]\s+)/);
      if (!promptMatch) return lineTokens;
      const promptText = promptMatch[1];
      const remainder = first.value.slice(promptText.length);
      const next: HighlightToken[] = [{ type: "prompt", value: promptText }];
      if (remainder) {
        next.push({ type: "plain", value: remainder });
      }
      return [...next, ...lineTokens.slice(1)];
    });
  }

  return lines;
}

export const TOKEN_CLASSES: Record<TokenType, string> = {
  plain: "text-[#c9cedb] forced-colors:text-[CanvasText]",
  keyword: "text-[#b4a7f5] forced-colors:text-[CanvasText]",
  string: "text-[#9fd8b0] forced-colors:text-[CanvasText]",
  comment: "text-[#6b7388] italic forced-colors:text-[GrayText]",
  type: "text-[#8cc8f0] forced-colors:text-[CanvasText]",
  number: "text-[#e8c87a] forced-colors:text-[CanvasText]",
  flag: "text-[#9ecbff] forced-colors:text-[CanvasText]",
  prompt: "text-[var(--star-accent)] select-none forced-colors:text-[Highlight]",
};

export interface StarChartCodeProps {
  code: string;
  language?: string;
  fileName?: string;
  variant?: "code" | "terminal";
  showLineNumbers?: boolean;
  highlightLines?: number[];
  copyable?: boolean;
  wrap?: boolean;
  maxHeight?: number | string;
  surface?: StarSurfaceStyle;
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  bodyOverride?: React.ReactNode;
  className?: string;
}

export function StarChartCode({
  code,
  language = "tsx",
  fileName,
  variant = "code",
  showLineNumbers = true,
  highlightLines,
  copyable = true,
  wrap = false,
  maxHeight = 380,
  surface,
  headerLeft,
  headerRight,
  bodyOverride,
  className,
}: StarChartCodeProps) {
  const isTerminal = variant === "terminal";
  const effectiveLineNumbers = isTerminal ? false : showLineNumbers;
  const trimmedCode = useMemo(() => code.replace(/\n$/, ""), [code]);

  const lines = useMemo(() => {
    const tokens = tokenizeCode(trimmedCode, language, variant);
    return splitTokensIntoLines(tokens, variant);
  }, [language, trimmedCode, variant]);

  const highlightedSet = useMemo(
    () => new Set<number>(highlightLines ?? []),
    [highlightLines],
  );

  const maxHeightValue = typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight;

  return (
    <div
      data-surface={surface}
      className={cn(
        "star-surface-panel min-w-0 overflow-hidden rounded-[var(--star-radius)] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--star-hairline)] bg-[var(--star-surface)] px-3.5 py-2 forced-colors:border-[CanvasText]">
        <div className="flex min-w-0 items-center gap-2.5">
          {headerLeft}
          {isTerminal ? (
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[color-mix(in_oklab,var(--star-danger)_72%,transparent)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[color-mix(in_oklab,var(--star-warning)_72%,transparent)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[color-mix(in_oklab,var(--star-success)_72%,transparent)]" />
            </div>
          ) : null}

          {isTerminal ? (
            <span className="inline-flex min-w-0 items-center gap-1.5 font-star-mono text-[12px] text-[var(--star-text-muted)]">
              <Terminal className="h-3.5 w-3.5 shrink-0 text-[var(--star-accent)]" aria-hidden="true" />
              <span className="truncate">{fileName ?? "terminal"}</span>
            </span>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              {fileName ? (
                <span className="font-star-mono truncate text-[12px] text-[var(--star-text-muted)]">
                  {fileName}
                </span>
              ) : null}
              <span className="font-star-mono shrink-0 rounded-[var(--star-radius-xs)] border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-text)_4%,transparent)] px-1.5 py-0.5 text-[10.5px] uppercase tracking-wider text-[var(--star-text-faint)]">
                {language}
              </span>
            </div>
          )}
        </div>

        {headerRight || copyable ? (
          <div className="flex shrink-0 items-center gap-2">
            {headerRight}
            {copyable ? (
              <StarCopyButton
                value={trimmedCode}
                size="sm"
                variant="celestial"
                label="复制"
                copiedLabel="已复制"
                className="h-7 px-2 text-[12px]"
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Code viewport */}
      {bodyOverride != null ? (
        <div
          style={{ maxHeight: maxHeightValue }}
          className="star-scroll-area font-star-mono overflow-auto bg-[color-mix(in_oklab,var(--star-bg)_68%,transparent)] px-4 py-3 text-[13px] leading-[1.65] forced-colors:bg-[Canvas]"
        >
          {bodyOverride}
        </div>
      ) : (
        <pre
          style={{ maxHeight: maxHeightValue }}
          className={cn(
            "star-scroll-area font-star-mono m-0 bg-[color-mix(in_oklab,var(--star-bg)_68%,transparent)] py-3 text-[13px] leading-[1.65] forced-colors:bg-[Canvas]",
            wrap
              ? "overflow-x-hidden overflow-y-auto whitespace-pre-wrap break-words"
              : "overflow-auto",
          )}
        >
          <code className={cn("block", wrap ? "w-full min-w-0" : "min-w-max")}>
            {lines.map((lineTokens, idx) => {
              const lineNumber = idx + 1;
              const isHighlighted = highlightedSet.has(lineNumber);

              return (
                <div
                  key={lineNumber}
                  data-highlighted={isHighlighted ? "true" : undefined}
                  className={cn(
                    "flex px-4",
                    isHighlighted &&
                      "bg-[color-mix(in_oklab,var(--star-accent)_12%,transparent)] shadow-[inset_2px_0_0_var(--star-accent)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
                  )}
                >
                  {effectiveLineNumbers ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mr-4 inline-block w-7 shrink-0 text-right select-none",
                        isHighlighted
                          ? "text-[var(--star-accent)]"
                          : "text-[var(--star-text-faint)]",
                      )}
                    >
                      {lineNumber}
                    </span>
                  ) : null}

                  <span
                    className={cn(
                      "flex-1",
                      wrap ? "min-w-0 whitespace-pre-wrap break-words" : "whitespace-pre",
                    )}
                  >
                    {lineTokens.length === 0 ? "\u00A0" : null}
                    {lineTokens.map((tok, tokIdx) => (
                      <span key={tokIdx} className={TOKEN_CLASSES[tok.type]}>
                        {tok.value}
                      </span>
                    ))}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      )}
    </div>
  );
}

export interface StarKbdProps extends React.HTMLAttributes<HTMLElement> {
  keys?: string[];
  children?: React.ReactNode;
  size?: "sm" | "md";
  className?: string;
}

const KBD_SIZE_CLASSES: Record<"sm" | "md", string> = {
  sm: "h-5 min-w-5 px-1.5 text-[11px]",
  md: "h-6 min-w-6 px-2 text-[12px]",
};

export function StarKbd({
  keys,
  children,
  size = "sm",
  className,
  ...rest
}: StarKbdProps) {
  const keycapClass = cn(
    "font-star-mono inline-flex items-center justify-center rounded-[var(--star-radius-sm)] border border-[var(--star-border-strong)] bg-[color-mix(in_oklab,var(--star-surface-elevated)_92%,var(--star-text)_8%)] font-medium leading-none text-[var(--star-text)] shadow-[inset_0_-1px_0_var(--star-border-strong)] select-none forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
    KBD_SIZE_CLASSES[size],
  );

  if (keys && keys.length > 0) {
    return (
      <span className={cn("inline-flex items-center gap-1", className)}>
        {keys.map((key, idx) => (
          <React.Fragment key={`${key}-${idx}`}>
            {idx > 0 ? (
              <span
                aria-hidden="true"
                className="font-star-mono text-[10.5px] text-[var(--star-text-faint)]"
              >
                +
              </span>
            ) : null}
            <kbd className={keycapClass} {...(idx === 0 ? rest : undefined)}>
              {key}
            </kbd>
          </React.Fragment>
        ))}
      </span>
    );
  }

  return (
    <kbd className={cn(keycapClass, className)} {...rest}>
      {children}
    </kbd>
  );
}
