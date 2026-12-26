import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Columns2, FileCode2, Rows2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { StarButton } from "./star-button";
import { StarCopyButton } from "./star-button-group";
import { tokenizeCode, TOKEN_CLASSES } from "./star-chart-code";
import { useStarMotion, type StarSurfaceStyle } from "./star-provider";

export type SpectrumDiffViewMode = "split" | "unified";
export type SpectrumDiffPalette = "doppler" | "classic";

export interface SpectrumDiffLine {
  type: "context" | "add" | "del";
  content: string;
  oldLineNumber?: number;
  newLineNumber?: number;
}

export interface SpectrumDiffHunk {
  id: string;
  kind: "diff" | "collapse";
  lines: SpectrumDiffLine[];
  oldStart?: number;
  newStart?: number;
}

export interface SpectrumDiffViewerProps {
  original: string;
  modified: string;
  fileName?: string;
  language?: string;
  viewMode?: SpectrumDiffViewMode;
  defaultViewMode?: SpectrumDiffViewMode;
  onViewModeChange?: (mode: SpectrumDiffViewMode) => void;
  palette?: SpectrumDiffPalette;
  defaultPalette?: SpectrumDiffPalette;
  onPaletteChange?: (palette: SpectrumDiffPalette) => void;
  showMinimap?: boolean;
  contextLines?: number;
  copyable?: boolean;
  maxHeight?: number | string;
  showLineNumbers?: boolean;
  showHeader?: boolean;
  surface?: StarSurfaceStyle;
  className?: string;
}

interface SplitRow {
  kind: "context" | "change";
  oldLine?: SpectrumDiffLine;
  newLine?: SpectrumDiffLine;
  oldMask?: Uint8Array;
  newMask?: Uint8Array;
}

const MAX_LCS_CELLS = 200_000;
const MAX_INLINE_CELLS = 20_000;

function splitSourceLines(source: string): string[] {
  if (source.length === 0) return [];
  const normalized = source.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  if (lines.length > 1 && lines[lines.length - 1] === "") {
    lines.pop();
  }
  return lines;
}

/**
 * Computes a line-level diff between `original` and `modified` using LCS
 * with common prefix/suffix trimming and an O(N) safe fallback when
 * `origLines.length * modLines.length > 200_000`.
 */
export function computeLineDiff(original: string, modified: string): SpectrumDiffLine[] {
  const origLines = splitSourceLines(original);
  const modLines = splitSourceLines(modified);

  if (origLines.length === 0 && modLines.length === 0) {
    return [];
  }

  let prefix = 0;
  const minLen = Math.min(origLines.length, modLines.length);
  while (prefix < minLen && origLines[prefix] === modLines[prefix]) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    origLines[origLines.length - 1 - suffix] === modLines[modLines.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const result: SpectrumDiffLine[] = [];

  for (let i = 0; i < prefix; i += 1) {
    result.push({
      type: "context",
      content: origLines[i],
      oldLineNumber: i + 1,
      newLineNumber: i + 1,
    });
  }

  const midOrigEnd = origLines.length - suffix;
  const midModEnd = modLines.length - suffix;
  const midOrigLen = midOrigEnd - prefix;
  const midModLen = midModEnd - prefix;

  if (midOrigLen === 0) {
    for (let j = prefix; j < midModEnd; j += 1) {
      result.push({
        type: "add",
        content: modLines[j],
        newLineNumber: j + 1,
      });
    }
  } else if (midModLen === 0) {
    for (let i = prefix; i < midOrigEnd; i += 1) {
      result.push({
        type: "del",
        content: origLines[i],
        oldLineNumber: i + 1,
      });
    }
  } else if (origLines.length * modLines.length > MAX_LCS_CELLS || midOrigLen * midModLen > MAX_LCS_CELLS) {
    // O(N) safe fallback for very large inputs
    for (let i = prefix; i < midOrigEnd; i += 1) {
      result.push({
        type: "del",
        content: origLines[i],
        oldLineNumber: i + 1,
      });
    }
    for (let j = prefix; j < midModEnd; j += 1) {
      result.push({
        type: "add",
        content: modLines[j],
        newLineNumber: j + 1,
      });
    }
  } else {
    const m = midOrigLen;
    const n = midModLen;
    const cols = n + 1;
    const dp = new Int32Array((m + 1) * cols);

    for (let i = m - 1; i >= 0; i -= 1) {
      const origLine = origLines[prefix + i];
      const rowOffset = i * cols;
      const nextRowOffset = (i + 1) * cols;
      for (let j = n - 1; j >= 0; j -= 1) {
        if (origLine === modLines[prefix + j]) {
          dp[rowOffset + j] = dp[nextRowOffset + j + 1] + 1;
        } else {
          const down = dp[nextRowOffset + j];
          const right = dp[rowOffset + j + 1];
          dp[rowOffset + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (origLines[prefix + i] === modLines[prefix + j]) {
        result.push({
          type: "context",
          content: origLines[prefix + i],
          oldLineNumber: prefix + i + 1,
          newLineNumber: prefix + j + 1,
        });
        i += 1;
        j += 1;
      } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
        result.push({
          type: "del",
          content: origLines[prefix + i],
          oldLineNumber: prefix + i + 1,
        });
        i += 1;
      } else {
        result.push({
          type: "add",
          content: modLines[prefix + j],
          newLineNumber: prefix + j + 1,
        });
        j += 1;
      }
    }
    while (i < m) {
      result.push({
        type: "del",
        content: origLines[prefix + i],
        oldLineNumber: prefix + i + 1,
      });
      i += 1;
    }
    while (j < n) {
      result.push({
        type: "add",
        content: modLines[prefix + j],
        newLineNumber: prefix + j + 1,
      });
      j += 1;
    }
  }

  for (let k = 0; k < suffix; k += 1) {
    const oldIdx = origLines.length - suffix + k;
    const newIdx = modLines.length - suffix + k;
    result.push({
      type: "context",
      content: origLines[oldIdx],
      oldLineNumber: oldIdx + 1,
      newLineNumber: newIdx + 1,
    });
  }

  return result;
}

function tokenizeInline(line: string): string[] {
  return line.match(/(\s+|[\w$]+|[^\s\w$]+)/g) ?? [];
}

/**
 * Returns per-character highlight masks (1 = changed, 0 = unchanged)
 * for a paired deleted/added line.
 */
function computeInlineMasks(
  oldText: string,
  newText: string,
): { oldMask: Uint8Array; newMask: Uint8Array } {
  const oldMask = new Uint8Array(oldText.length);
  const newMask = new Uint8Array(newText.length);

  const aTokens = tokenizeInline(oldText);
  const bTokens = tokenizeInline(newText);

  if (aTokens.length === 0 && bTokens.length === 0) {
    return { oldMask, newMask };
  }

  let prefix = 0;
  const minLen = Math.min(aTokens.length, bTokens.length);
  while (prefix < minLen && aTokens[prefix] === bTokens[prefix]) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    aTokens[aTokens.length - 1 - suffix] === bTokens[bTokens.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const aOffsets: number[] = [];
  let cursor = 0;
  for (const tok of aTokens) {
    aOffsets.push(cursor);
    cursor += tok.length;
  }
  const bOffsets: number[] = [];
  cursor = 0;
  for (const tok of bTokens) {
    bOffsets.push(cursor);
    cursor += tok.length;
  }

  const markRange = (mask: Uint8Array, start: number, len: number) => {
    for (let p = start; p < start + len; p += 1) {
      mask[p] = 1;
    }
  };

  const aMidLen = aTokens.length - suffix - prefix;
  const bMidLen = bTokens.length - suffix - prefix;

  if (aMidLen === 0) {
    for (let j = prefix; j < bTokens.length - suffix; j += 1) {
      markRange(newMask, bOffsets[j], bTokens[j].length);
    }
    return { oldMask, newMask };
  }
  if (bMidLen === 0) {
    for (let i = prefix; i < aTokens.length - suffix; i += 1) {
      markRange(oldMask, aOffsets[i], aTokens[i].length);
    }
    return { oldMask, newMask };
  }

  if (aMidLen * bMidLen > MAX_INLINE_CELLS) {
    for (let i = prefix; i < aTokens.length - suffix; i += 1) {
      markRange(oldMask, aOffsets[i], aTokens[i].length);
    }
    for (let j = prefix; j < bTokens.length - suffix; j += 1) {
      markRange(newMask, bOffsets[j], bTokens[j].length);
    }
    return { oldMask, newMask };
  }

  const cols = bMidLen + 1;
  const dp = new Int32Array((aMidLen + 1) * cols);

  for (let i = aMidLen - 1; i >= 0; i -= 1) {
    const aTok = aTokens[prefix + i];
    const row = i * cols;
    const nextRow = (i + 1) * cols;
    for (let j = bMidLen - 1; j >= 0; j -= 1) {
      if (aTok === bTokens[prefix + j]) {
        dp[row + j] = dp[nextRow + j + 1] + 1;
      } else {
        const down = dp[nextRow + j];
        const right = dp[row + j + 1];
        dp[row + j] = down >= right ? down : right;
      }
    }
  }

  let i = 0;
  let j = 0;
  while (i < aMidLen && j < bMidLen) {
    if (aTokens[prefix + i] === bTokens[prefix + j]) {
      i += 1;
      j += 1;
    } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
      const idx = prefix + i;
      markRange(oldMask, aOffsets[idx], aTokens[idx].length);
      i += 1;
    } else {
      const idx = prefix + j;
      markRange(newMask, bOffsets[idx], bTokens[idx].length);
      j += 1;
    }
  }
  while (i < aMidLen) {
    const idx = prefix + i;
    markRange(oldMask, aOffsets[idx], aTokens[idx].length);
    i += 1;
  }
  while (j < bMidLen) {
    const idx = prefix + j;
    markRange(newMask, bOffsets[idx], bTokens[idx].length);
    j += 1;
  }

  return { oldMask, newMask };
}

function buildHunks(lines: SpectrumDiffLine[], contextLines: number): SpectrumDiffHunk[] {
  if (lines.length === 0) return [];
  const hasChanges = lines.some((line) => line.type !== "context");
  if (!hasChanges) {
    return [
      {
        id: "hunk-0",
        kind: "diff",
        lines,
        oldStart: lines[0]?.oldLineNumber,
        newStart: lines[0]?.newLineNumber,
      },
    ];
  }

  const keep = new Uint8Array(lines.length);
  const ctx = Math.max(0, Math.floor(contextLines));

  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].type !== "context") {
      const start = Math.max(0, i - ctx);
      const end = Math.min(lines.length - 1, i + ctx);
      for (let k = start; k <= end; k += 1) {
        keep[k] = 1;
      }
    }
  }

  const hunks: SpectrumDiffHunk[] = [];
  let idx = 0;
  let hunkIndex = 0;

  while (idx < lines.length) {
    const isKeep = keep[idx] === 1;
    const start = idx;
    while (idx < lines.length && (keep[idx] === 1) === isKeep) {
      idx += 1;
    }
    const slice = lines.slice(start, idx);
    hunks.push({
      id: `${isKeep ? "diff" : "collapse"}-${hunkIndex}`,
      kind: isKeep ? "diff" : "collapse",
      lines: slice,
      oldStart: slice[0]?.oldLineNumber,
      newStart: slice[0]?.newLineNumber,
    });
    hunkIndex += 1;
  }

  return hunks;
}

function buildInlineMasksMap(lines: SpectrumDiffLine[]): Map<SpectrumDiffLine, Uint8Array> {
  const masks = new Map<SpectrumDiffLine, Uint8Array>();
  let idx = 0;
  while (idx < lines.length) {
    if (lines[idx].type === "del") {
      const delRun: SpectrumDiffLine[] = [];
      while (idx < lines.length && lines[idx].type === "del") {
        delRun.push(lines[idx]);
        idx += 1;
      }
      const addRun: SpectrumDiffLine[] = [];
      while (idx < lines.length && lines[idx].type === "add") {
        addRun.push(lines[idx]);
        idx += 1;
      }
      const pairCount = Math.min(delRun.length, addRun.length);
      for (let p = 0; p < pairCount; p += 1) {
        const { oldMask, newMask } = computeInlineMasks(delRun[p].content, addRun[p].content);
        masks.set(delRun[p], oldMask);
        masks.set(addRun[p], newMask);
      }
    } else {
      idx += 1;
    }
  }
  return masks;
}

function buildSplitRows(
  lines: SpectrumDiffLine[],
  masksMap: Map<SpectrumDiffLine, Uint8Array>,
): SplitRow[] {
  const rows: SplitRow[] = [];
  let idx = 0;

  while (idx < lines.length) {
    const current = lines[idx];
    if (current.type === "context") {
      rows.push({ kind: "context", oldLine: current, newLine: current });
      idx += 1;
    } else if (current.type === "del") {
      const delRun: SpectrumDiffLine[] = [];
      while (idx < lines.length && lines[idx].type === "del") {
        delRun.push(lines[idx]);
        idx += 1;
      }
      const addRun: SpectrumDiffLine[] = [];
      while (idx < lines.length && lines[idx].type === "add") {
        addRun.push(lines[idx]);
        idx += 1;
      }
      const maxLen = Math.max(delRun.length, addRun.length);
      for (let p = 0; p < maxLen; p += 1) {
        const oldLine = delRun[p];
        const newLine = addRun[p];
        rows.push({
          kind: "change",
          oldLine,
          newLine,
          oldMask: oldLine ? masksMap.get(oldLine) : undefined,
          newMask: newLine ? masksMap.get(newLine) : undefined,
        });
      }
    } else {
      rows.push({
        kind: "change",
        newLine: current,
        newMask: masksMap.get(current),
      });
      idx += 1;
    }
  }

  return rows;
}

function renderHighlightedLine(
  content: string,
  language: string,
  lineType: SpectrumDiffLine["type"],
  palette: SpectrumDiffPalette,
  mask?: Uint8Array,
): React.ReactNode {
  if (content.length === 0) {
    return "\u00A0";
  }

  const tokens = tokenizeCode(content, language, "code");
  const isDoppler = palette === "doppler";
  const strongClass =
    lineType === "add"
      ? cn(
          "rounded-[2px] forced-colors:outline forced-colors:outline-1 forced-colors:outline-[Highlight]",
          isDoppler ? "bg-[var(--star-doppler-blue-strong)]" : "bg-[var(--star-diff-add-strong)]",
        )
      : lineType === "del"
        ? cn(
            "rounded-[2px] forced-colors:outline forced-colors:outline-1 forced-colors:outline-[CanvasText]",
            isDoppler ? "bg-[var(--star-doppler-red-strong)]" : "bg-[var(--star-diff-del-strong)]",
          )
        : "";

  const nodes: React.ReactNode[] = [];
  let charPos = 0;

  for (let t = 0; t < tokens.length; t += 1) {
    const tok = tokens[t];
    const tokenClass = TOKEN_CLASSES[tok.type];
    if (!mask || lineType === "context") {
      nodes.push(
        <span key={t} className={tokenClass}>
          {tok.value}
        </span>,
      );
      charPos += tok.value.length;
      continue;
    }

    let segStart = 0;
    while (segStart < tok.value.length) {
      const flagged = mask[charPos + segStart] === 1;
      let segEnd = segStart + 1;
      while (segEnd < tok.value.length && (mask[charPos + segEnd] === 1) === flagged) {
        segEnd += 1;
      }
      const slice = tok.value.slice(segStart, segEnd);
      nodes.push(
        <span key={`${t}-${segStart}`} className={cn(tokenClass, flagged && strongClass)}>
          {slice}
        </span>,
      );
      segStart = segEnd;
    }
    charPos += tok.value.length;
  }

  return nodes;
}

export function SpectrumDiffViewer({
  original,
  modified,
  fileName,
  language = "tsx",
  viewMode: controlledViewMode,
  defaultViewMode = "unified",
  onViewModeChange,
  palette: controlledPalette,
  defaultPalette = "doppler",
  onPaletteChange,
  showMinimap = true,
  contextLines = 3,
  copyable = true,
  maxHeight = 460,
  showLineNumbers = true,
  showHeader = true,
  surface,
  className,
}: SpectrumDiffViewerProps) {
  const { isReduced } = useStarMotion();
  const [internalViewMode, setInternalViewMode] = useState<SpectrumDiffViewMode>(defaultViewMode);
  const [internalPalette, setInternalPalette] = useState<SpectrumDiffPalette>(defaultPalette);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const viewportRef = React.useRef<HTMLDivElement | null>(null);
  const hunkRefs = React.useRef<Map<string, HTMLElement>>(new Map());
  const scrollTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const isControlledMode = controlledViewMode !== undefined;
  const viewMode = isControlledMode ? controlledViewMode : internalViewMode;

  const isControlledPalette = controlledPalette !== undefined;
  const activePalette = isControlledPalette ? controlledPalette : internalPalette;
  const isDoppler = activePalette === "doppler";

  const setViewMode = (next: SpectrumDiffViewMode) => {
    if (!isControlledMode) {
      setInternalViewMode(next);
    }
    onViewModeChange?.(next);
  };

  const togglePalette = () => {
    const next: SpectrumDiffPalette = activePalette === "doppler" ? "classic" : "doppler";
    if (!isControlledPalette) {
      setInternalPalette(next);
    }
    onPaletteChange?.(next);
  };

  const setHunkRef = React.useCallback((id: string, node: HTMLElement | null) => {
    if (node) {
      hunkRefs.current.set(id, node);
    } else {
      hunkRefs.current.delete(id);
    }
  }, []);

  const diffLines = useMemo(() => computeLineDiff(original, modified), [original, modified]);
  const masksMap = useMemo(() => buildInlineMasksMap(diffLines), [diffLines]);
  const hunks = useMemo(() => buildHunks(diffLines, contextLines), [diffLines, contextLines]);

  const minimapBands = useMemo(() => {
    const total = diffLines.length;
    if (total === 0) return [];
    const bands: Array<{
      hunkId: string;
      kind: SpectrumDiffHunk["kind"];
      topPct: number;
      heightPct: number;
      added: number;
      deleted: number;
      dominant: "add" | "del" | "mixed";
    }> = [];
    let offset = 0;
    for (const hunk of hunks) {
      let added = 0;
      let deleted = 0;
      for (const line of hunk.lines) {
        if (line.type === "add") added += 1;
        else if (line.type === "del") deleted += 1;
      }
      if (added > 0 || deleted > 0) {
        const topPct = (offset / total) * 100;
        const rawHeightPct = (hunk.lines.length / total) * 100;
        const heightPct = Math.max(4, Math.min(100 - topPct, rawHeightPct));
        const dominant = added > 0 && deleted > 0 ? "mixed" : added > 0 ? "add" : "del";
        bands.push({
          hunkId: hunk.id,
          kind: hunk.kind,
          topPct,
          heightPct,
          added,
          deleted,
          dominant,
        });
      }
      offset += hunk.lines.length;
    }
    return bands;
  }, [diffLines.length, hunks]);

  const stats = useMemo(() => {
    let added = 0;
    let deleted = 0;
    for (const line of diffLines) {
      if (line.type === "add") added += 1;
      else if (line.type === "del") deleted += 1;
    }
    return { added, deleted };
  }, [diffLines]);

  const expandHunk = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const jumpToHunk = (hunkId: string, kind: SpectrumDiffHunk["kind"]) => {
    const shouldExpand = kind === "collapse" && !expandedIds.has(hunkId);
    if (shouldExpand) {
      expandHunk(hunkId);
    }

    const performScroll = () => {
      const target = hunkRefs.current.get(hunkId);
      const viewport = viewportRef.current;
      const behavior: ScrollBehavior = isReduced ? "auto" : "smooth";
      if (target && typeof target.scrollIntoView === "function") {
        target.scrollIntoView({ behavior, block: "nearest" });
      } else if (target && viewport && typeof viewport.scrollTo === "function") {
        viewport.scrollTo({ top: target.offsetTop, behavior });
      } else if (target && viewport) {
        viewport.scrollTop = target.offsetTop;
      }
    };

    if (shouldExpand) {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      scrollTimerRef.current = window.setTimeout(() => {
        scrollTimerRef.current = null;
        performScroll();
      }, 0);
    } else {
      performScroll();
    }
  };

  const maxHeightValue = typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight;
  const trimmedModified = useMemo(() => modified.replace(/\n$/, ""), [modified]);

  return (
    <div
      data-view-mode={viewMode}
      data-palette={activePalette}
      data-surface={surface}
      className={cn(
        "star-surface-panel w-full min-w-0 max-w-full overflow-hidden rounded-[var(--star-radius)] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
        className,
      )}
    >
      {showHeader ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--star-hairline)] bg-[var(--star-surface)] px-3.5 py-2 forced-colors:border-[CanvasText]">
          <div className="flex min-w-0 items-center gap-2">
            <FileCode2
              className="h-3.5 w-3.5 shrink-0 text-[var(--star-accent)] forced-colors:text-[CanvasText]"
              aria-hidden="true"
            />
            {fileName ? (
              <span className="font-star-mono truncate text-[12px] text-[var(--star-text)]">
                {fileName}
              </span>
            ) : null}
            <span className="font-star-mono shrink-0 rounded-[6px] border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-text)_4%,transparent)] px-1.5 py-0.5 text-[10.5px] uppercase tracking-wider text-[var(--star-text-faint)]">
              {language}
            </span>
            <div
              className="font-star-mono inline-flex shrink-0 items-center gap-1.5 text-[11px] tabular-nums"
              aria-label={`新增 ${stats.added} 行，删除 ${stats.deleted} 行`}
            >
              {stats.added === 0 && stats.deleted === 0 ? (
                <span className="rounded-[var(--star-radius-sm)] border border-[var(--star-hairline)] bg-[var(--star-surface-elevated)] px-1.5 py-0.5 text-[var(--star-text-muted)]">
                  无变更
                </span>
              ) : (
                <>
                  <span
                    className={cn(
                      "rounded-[var(--star-radius-sm)] border px-1.5 py-0.5 forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
                      isDoppler
                        ? "border-[color-mix(in_oklab,var(--star-doppler-blue)_38%,transparent)] bg-[var(--star-doppler-blue-bg)] text-[var(--star-doppler-blue)]"
                        : "border-[color-mix(in_oklab,var(--star-success)_35%,transparent)] bg-[var(--star-diff-add-bg)] text-[var(--star-success)]",
                    )}
                  >
                    +{stats.added}
                  </span>
                  <span
                    className={cn(
                      "rounded-[var(--star-radius-sm)] border px-1.5 py-0.5 forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]",
                      isDoppler
                        ? "border-[color-mix(in_oklab,var(--star-doppler-red)_38%,transparent)] bg-[var(--star-doppler-red-bg)] text-[var(--star-doppler-red)]"
                        : "border-[color-mix(in_oklab,var(--star-danger)_35%,transparent)] bg-[var(--star-diff-del-bg)] text-[var(--star-danger)]",
                    )}
                  >
                    -{stats.deleted}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-pressed={isDoppler}
              aria-label={isDoppler ? "切换为经典谱配色（当前：多普勒谱）" : "切换为多普勒谱配色（当前：经典谱）"}
              onClick={togglePalette}
              className={cn(
                "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_85%,transparent)] px-2 text-[11px] font-medium whitespace-nowrap",
                !isReduced && "transition-colors duration-150",
                "hover:border-[var(--star-border-strong)] hover:text-[var(--star-text)]",
                isDoppler
                  ? "text-[var(--star-doppler-blue)]"
                  : "text-[var(--star-text-muted)]",
                "forced-colors:border-[ButtonText] forced-colors:text-[ButtonText]",
              )}
            >
              <span aria-hidden="true" className="inline-flex items-center gap-0.5">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    isDoppler ? "bg-[var(--star-doppler-blue)]" : "bg-[var(--star-success)]",
                  )}
                />
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    isDoppler ? "bg-[var(--star-doppler-red)]" : "bg-[var(--star-danger)]",
                  )}
                />
              </span>
              <span>{isDoppler ? "多普勒谱" : "经典谱"}</span>
            </button>

            <div
              role="group"
              aria-label="差异视图模式"
              className="inline-flex items-center rounded-[var(--star-radius-control)] border border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg-elevated)_85%,transparent)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={viewMode === "unified"}
                onClick={() => setViewMode("unified")}
                className={cn(
                  "inline-flex h-6 cursor-pointer items-center gap-1 rounded-[calc(var(--star-radius-control)-2px)] px-2 text-[11.5px] font-medium",
                  !isReduced && "transition-colors duration-150",
                  viewMode === "unified"
                    ? "bg-[color-mix(in_oklab,var(--star-accent)_22%,transparent)] text-[var(--star-text)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                    : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                )}
              >
                <Rows2 className="h-3 w-3" aria-hidden="true" />
                <span>Unified</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "split"}
                onClick={() => setViewMode("split")}
                className={cn(
                  "inline-flex h-6 cursor-pointer items-center gap-1 rounded-[calc(var(--star-radius-control)-2px)] px-2 text-[11.5px] font-medium",
                  !isReduced && "transition-colors duration-150",
                  viewMode === "split"
                    ? "bg-[color-mix(in_oklab,var(--star-accent)_22%,transparent)] text-[var(--star-text)] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                    : "text-[var(--star-text-muted)] hover:text-[var(--star-text)]",
                )}
              >
                <Columns2 className="h-3 w-3" aria-hidden="true" />
                <span>Split</span>
              </button>
            </div>

            {copyable ? (
              <StarCopyButton
                value={trimmedModified}
                size="sm"
                variant="celestial"
                label="复制新代码"
                copiedLabel="已复制"
                className="h-7 px-2 text-[12px]"
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Scrollable diff viewport + Spectral Barcode Minimap */}
      <div className="relative flex min-w-0 items-stretch">
        <div
          ref={viewportRef}
          style={{
            maxHeight: maxHeightValue,
            scrollbarWidth: "thin",
            scrollbarColor: "var(--star-border-strong) transparent",
          }}
          className="star-scroll-area min-w-0 flex-1 overflow-x-auto overflow-y-auto bg-[color-mix(in_oklab,var(--star-bg)_68%,transparent)] font-star-mono text-[12.5px] leading-[1.65] forced-colors:bg-[Canvas]"
        >
          {diffLines.length === 0 ? (
            <div className="px-4 py-6 text-center font-sans text-xs text-[var(--star-text-muted)]">
              暂无代码内容可比对
            </div>
          ) : viewMode === "unified" ? (
            <div className="min-w-max py-1.5">
              {hunks.map((hunk) => {
                const isCollapsed = hunk.kind === "collapse" && !expandedIds.has(hunk.id);
                if (isCollapsed) {
                  return (
                    <div
                      key={hunk.id}
                      ref={(node) => setHunkRef(hunk.id, node)}
                      className="my-1 border-y border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-accent)_6%,transparent)] px-3 py-1"
                    >
                      <StarButton
                        variant="celestial"
                        size="sm"
                        onClick={() => expandHunk(hunk.id)}
                        leftIcon={<ChevronRight className="h-3.5 w-3.5 text-[var(--star-accent)]" aria-hidden="true" />}
                        className="h-6 px-2 font-star-mono text-[11.5px] text-[var(--star-text-muted)] hover:text-[var(--star-text)]"
                      >
                        展开 {hunk.lines.length} 行未变更
                      </StarButton>
                    </div>
                  );
                }

                return (
                  <div key={hunk.id} ref={(node) => setHunkRef(hunk.id, node)} data-hunk-id={hunk.id}>
                    {hunk.kind === "collapse" ? (
                      <div className="border-y border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-accent)_4%,transparent)] px-4 py-0.5 text-[11px] text-[var(--star-text-faint)]">
                        <ChevronDown className="mr-1 inline h-3 w-3 align-text-bottom" aria-hidden="true" />
                        已展开 {hunk.lines.length} 行未变更上下文
                      </div>
                    ) : null}
                    {hunk.lines.map((line, lineIdx) => {
                      const isAdd = line.type === "add";
                      const isDel = line.type === "del";
                      const mask = masksMap.get(line);
                      return (
                        <div
                          key={`${hunk.id}-${lineIdx}`}
                          data-diff-type={line.type}
                          data-diff={line.type}
                          data-palette={activePalette}
                          className={cn(
                            "star-diff-line flex items-stretch px-2",
                            isAdd &&
                              (isDoppler
                                ? "star-diff-line-add bg-[var(--star-doppler-blue-bg)] shadow-[inset_2px_0_0_var(--star-doppler-blue)]"
                                : "star-diff-line-add bg-[var(--star-diff-add-bg)] shadow-[inset_2px_0_0_var(--star-success)]"),
                            isDel &&
                              (isDoppler
                                ? "star-diff-line-del bg-[var(--star-doppler-red-bg)] shadow-[inset_2px_0_0_var(--star-doppler-red)]"
                                : "star-diff-line-del bg-[var(--star-diff-del-bg)] shadow-[inset_2px_0_0_var(--star-danger)]"),
                          )}
                        >
                          {showLineNumbers ? (
                            <>
                              <span
                                aria-hidden="true"
                                className="w-9 shrink-0 pr-2 text-right text-[var(--star-text-faint)] select-none"
                              >
                                {line.oldLineNumber ?? ""}
                              </span>
                              <span
                                aria-hidden="true"
                                className="w-9 shrink-0 pr-2 text-right text-[var(--star-text-faint)] select-none"
                              >
                                {line.newLineNumber ?? ""}
                              </span>
                            </>
                          ) : null}
                          <span
                            aria-hidden="true"
                            className={cn(
                              "w-5 shrink-0 text-center font-semibold select-none",
                              isAdd &&
                                cn(
                                  isDoppler ? "text-[var(--star-doppler-blue)]" : "text-[var(--star-success)]",
                                  "forced-colors:text-[CanvasText]",
                                ),
                              isDel &&
                                cn(
                                  isDoppler ? "text-[var(--star-doppler-red)]" : "text-[var(--star-danger)]",
                                  "forced-colors:text-[CanvasText]",
                                ),
                              !isAdd && !isDel && "text-transparent",
                            )}
                          >
                            {isAdd ? "+" : isDel ? "-" : " "}
                          </span>
                          <span className="sr-only">
                            {isAdd ? "新增：" : isDel ? "删除：" : ""}
                          </span>
                          <span className="flex-1 pr-4 whitespace-pre">
                            {renderHighlightedLine(line.content, language, line.type, activePalette, mask)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="min-w-[640px] py-1.5">
              {hunks.map((hunk) => {
                const isCollapsed = hunk.kind === "collapse" && !expandedIds.has(hunk.id);
                if (isCollapsed) {
                  return (
                    <div
                      key={hunk.id}
                      ref={(node) => setHunkRef(hunk.id, node)}
                      className="my-1 border-y border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-accent)_6%,transparent)] px-3 py-1"
                    >
                      <StarButton
                        variant="celestial"
                        size="sm"
                        onClick={() => expandHunk(hunk.id)}
                        leftIcon={<ChevronRight className="h-3.5 w-3.5 text-[var(--star-accent)]" aria-hidden="true" />}
                        className="h-6 px-2 font-star-mono text-[11.5px] text-[var(--star-text-muted)] hover:text-[var(--star-text)]"
                      >
                        展开 {hunk.lines.length} 行未变更
                      </StarButton>
                    </div>
                  );
                }

                const splitRows = buildSplitRows(hunk.lines, masksMap);
                return (
                  <div key={hunk.id} ref={(node) => setHunkRef(hunk.id, node)} data-hunk-id={hunk.id}>
                    {hunk.kind === "collapse" ? (
                      <div className="border-y border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-accent)_4%,transparent)] px-4 py-0.5 text-[11px] text-[var(--star-text-faint)]">
                        <ChevronDown className="mr-1 inline h-3 w-3 align-text-bottom" aria-hidden="true" />
                        已展开 {hunk.lines.length} 行未变更上下文
                      </div>
                    ) : null}
                    {splitRows.map((row, rowIdx) => (
                      <div
                        key={`${hunk.id}-split-${rowIdx}`}
                        className="grid grid-cols-2 divide-x divide-[var(--star-hairline)]"
                      >
                        {/* Left (Original) */}
                        <div
                          data-diff-type={row.oldLine?.type}
                          data-diff={row.oldLine?.type}
                          data-palette={activePalette}
                          className={cn(
                            "star-diff-line flex min-w-0 items-stretch px-2",
                            row.oldLine?.type === "del" &&
                              (isDoppler
                                ? "star-diff-line-del bg-[var(--star-doppler-red-bg)] shadow-[inset_2px_0_0_var(--star-doppler-red)]"
                                : "star-diff-line-del bg-[var(--star-diff-del-bg)] shadow-[inset_2px_0_0_var(--star-danger)]"),
                            !row.oldLine && "bg-[color-mix(in_oklab,var(--star-text)_2%,transparent)]",
                          )}
                        >
                          {showLineNumbers ? (
                            <span
                              aria-hidden="true"
                              className="w-8 shrink-0 pr-2 text-right text-[var(--star-text-faint)] select-none"
                            >
                              {row.oldLine?.oldLineNumber ?? ""}
                            </span>
                          ) : null}
                          <span
                            aria-hidden="true"
                            className={cn(
                              "w-4 shrink-0 text-center font-semibold select-none",
                              row.oldLine?.type === "del"
                                ? cn(
                                    isDoppler ? "text-[var(--star-doppler-red)]" : "text-[var(--star-danger)]",
                                    "forced-colors:text-[CanvasText]",
                                  )
                                : "text-transparent",
                            )}
                          >
                            {row.oldLine?.type === "del" ? "-" : " "}
                          </span>
                          <span className="min-w-0 flex-1 pr-2 break-words whitespace-pre-wrap">
                            {row.oldLine
                              ? renderHighlightedLine(
                                  row.oldLine.content,
                                  language,
                                  row.oldLine.type,
                                  activePalette,
                                  row.oldMask,
                                )
                              : "\u00A0"}
                          </span>
                        </div>

                        {/* Right (Modified) */}
                        <div
                          data-diff-type={row.newLine?.type}
                          data-diff={row.newLine?.type}
                          data-palette={activePalette}
                          className={cn(
                            "star-diff-line flex min-w-0 items-stretch px-2",
                            row.newLine?.type === "add" &&
                              (isDoppler
                                ? "star-diff-line-add bg-[var(--star-doppler-blue-bg)] shadow-[inset_2px_0_0_var(--star-doppler-blue)]"
                                : "star-diff-line-add bg-[var(--star-diff-add-bg)] shadow-[inset_2px_0_0_var(--star-success)]"),
                            !row.newLine && "bg-[color-mix(in_oklab,var(--star-text)_2%,transparent)]",
                          )}
                        >
                          {showLineNumbers ? (
                            <span
                              aria-hidden="true"
                              className="w-8 shrink-0 pr-2 text-right text-[var(--star-text-faint)] select-none"
                            >
                              {row.newLine?.newLineNumber ?? ""}
                            </span>
                          ) : null}
                          <span
                            aria-hidden="true"
                            className={cn(
                              "w-4 shrink-0 text-center font-semibold select-none",
                              row.newLine?.type === "add"
                                ? cn(
                                    isDoppler ? "text-[var(--star-doppler-blue)]" : "text-[var(--star-success)]",
                                    "forced-colors:text-[CanvasText]",
                                  )
                                : "text-transparent",
                            )}
                          >
                            {row.newLine?.type === "add" ? "+" : " "}
                          </span>
                          <span className="min-w-0 flex-1 pr-2 break-words whitespace-pre-wrap">
                            {row.newLine
                              ? renderHighlightedLine(
                                  row.newLine.content,
                                  language,
                                  row.newLine.type,
                                  activePalette,
                                  row.newMask,
                                )
                              : "\u00A0"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {showMinimap && diffLines.length > 0 ? (
          <nav
            aria-label="光谱差异导航条"
            style={{ maxHeight: maxHeightValue }}
            className="relative w-2.5 shrink-0 border-l border-[var(--star-hairline)] bg-[color-mix(in_oklab,var(--star-bg)_68%,transparent)] select-none forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]"
          >
            {minimapBands.map((band) => {
              const addColor = isDoppler ? "var(--star-doppler-blue)" : "var(--star-success)";
              const delColor = isDoppler ? "var(--star-doppler-red)" : "var(--star-danger)";
              const bgStyle =
                band.dominant === "mixed"
                  ? `linear-gradient(to bottom, ${delColor} 0%, ${delColor} 48%, ${addColor} 52%, ${addColor} 100%)`
                  : band.dominant === "add"
                    ? addColor
                    : delColor;
              return (
                <button
                  key={band.hunkId}
                  type="button"
                  aria-label={`跳转到差异区块（新增 ${band.added} 行，删除 ${band.deleted} 行）`}
                  onClick={() => jumpToHunk(band.hunkId, band.kind)}
                  style={{
                    top: `${band.topPct}%`,
                    height: `${band.heightPct}%`,
                  }}
                  className={cn(
                    "absolute inset-x-px cursor-pointer rounded-[1px] border-0 p-0 opacity-80",
                    !isReduced && "transition-opacity duration-150",
                    "hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-1 focus-visible:outline-[var(--star-accent)]",
                    "forced-colors:border forced-colors:border-[CanvasText]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      background: bgStyle,
                      boxShadow: `0 0 6px color-mix(in oklab, ${band.dominant === "del" ? delColor : addColor} 55%, transparent)`,
                    }}
                    className="block h-full w-full rounded-[1px] forced-colors:bg-[Highlight]"
                  />
                </button>
              );
            })}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
