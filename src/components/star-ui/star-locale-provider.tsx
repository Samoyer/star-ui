import React, { createContext, useContext, useMemo } from "react";

export type StarLocaleCode = "zh-CN" | "en-US";

export interface StarLocaleMessages {
  confirm: string;
  cancel: string;
  clear: string;
  search: string;
  empty: string;
  loading: string;
  copy: string;
  copied: string;
  close: string;
  today: string;
  prevPage: string;
  nextPage: string;
  prevMonth: string;
  nextMonth: string;
  reset: string;
  save: string;
  edit: string;
  noResults: string;
  selectPlaceholder: string;
}

export const STAR_LOCALES: Record<StarLocaleCode, StarLocaleMessages> = {
  "zh-CN": {
    confirm: "确认",
    cancel: "取消",
    clear: "清除",
    search: "搜索",
    empty: "暂无数据",
    loading: "加载中…",
    copy: "复制",
    copied: "已复制",
    close: "关闭",
    today: "回到今日",
    prevPage: "上一页",
    nextPage: "下一页",
    prevMonth: "上个月",
    nextMonth: "下个月",
    reset: "重置",
    save: "保存",
    edit: "编辑",
    noResults: "未找到匹配结果",
    selectPlaceholder: "请选择…",
  },
  "en-US": {
    confirm: "Confirm",
    cancel: "Cancel",
    clear: "Clear",
    search: "Search",
    empty: "No data",
    loading: "Loading…",
    copy: "Copy",
    copied: "Copied",
    close: "Close",
    today: "Today",
    prevPage: "Previous page",
    nextPage: "Next page",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    reset: "Reset",
    save: "Save",
    edit: "Edit",
    noResults: "No matching results",
    selectPlaceholder: "Select…",
  },
};

interface StarLocaleContextValue {
  locale: StarLocaleCode;
  messages: StarLocaleMessages;
}

const DEFAULT_LOCALE_CONTEXT: StarLocaleContextValue = {
  locale: "zh-CN",
  messages: STAR_LOCALES["zh-CN"],
};

const StarLocaleContext = createContext<StarLocaleContextValue>(DEFAULT_LOCALE_CONTEXT);

export interface StarLocaleProviderProps {
  locale?: StarLocaleCode;
  messages?: Partial<StarLocaleMessages>;
  children: React.ReactNode;
}

export function StarLocaleProvider({
  locale = "zh-CN",
  messages,
  children,
}: StarLocaleProviderProps) {
  const value = useMemo<StarLocaleContextValue>(() => {
    const base = STAR_LOCALES[locale] ?? STAR_LOCALES["zh-CN"];
    const merged: StarLocaleMessages = messages ? { ...base, ...messages } : base;
    return { locale, messages: merged };
  }, [locale, messages]);

  return (
    <StarLocaleContext.Provider value={value}>
      {children}
    </StarLocaleContext.Provider>
  );
}

export function useStarLocale() {
  const ctx = useContext(StarLocaleContext);
  const t = useMemo(
    () => (key: keyof StarLocaleMessages) => ctx.messages[key],
    [ctx.messages],
  );
  return useMemo(
    () => ({
      locale: ctx.locale,
      messages: ctx.messages,
      t,
    }),
    [ctx.locale, ctx.messages, t],
  );
}
