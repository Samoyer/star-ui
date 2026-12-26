import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { PhaseSegmented } from "@/components/star-ui/phase-segmented";
import { StarChartCode } from "@/components/star-ui/star-chart-code";

const sourceCache = new Map<string, string>();

const CODE_VIEW_ITEMS = [
  { value: "usage", label: "用法示例" },
  { value: "source", label: "完整源码" },
];

export interface CodeViewerProps {
  usageCode: string;
  loadSource: () => Promise<string>;
  fileName: string;
  className?: string;
}

export function CodeViewer({ usageCode, loadSource, fileName, className }: CodeViewerProps) {
  const [mode, setMode] = useState<"usage" | "source">("usage");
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

  return (
    <StarChartCode
      language="tsx"
      fileName={fileName}
      code={activeCode}
      showLineNumbers
      className={className}
      headerLeft={
        <PhaseSegmented
          size="xs"
          ariaLabel="代码视图切换"
          value={mode}
          onValueChange={(next) => setMode(next as "usage" | "source")}
          items={CODE_VIEW_ITEMS}
        />
      }
      bodyOverride={
        mode === "source" && loadingSource ? (
          <div className="flex items-center gap-2 py-6 text-[var(--star-text-muted)]">
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>正在加载组件源码...</span>
          </div>
        ) : undefined
      }
    />
  );
}
