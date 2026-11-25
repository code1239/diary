import { tagHue } from "@diary/shared";
import type { CSSProperties, ReactNode } from "react";

/** Colour comes from the tag name; light/dark variants are picked in CSS via --tag-h. */
export function TagChip({ name, children, onClick, pressed }: { name: string; children?: ReactNode; onClick?: () => void; pressed?: boolean }) {
  const cls =
    "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium bg-[hsl(var(--tag-h)_80%_93%)] text-[hsl(var(--tag-h)_60%_30%)] dark:bg-[hsl(var(--tag-h)_45%_22%)] dark:text-[hsl(var(--tag-h)_80%_82%)]" +
    (pressed ? " outline-2 outline-offset-1 outline-current" : "");
  const style = { "--tag-h": tagHue(name) } as CSSProperties;
  if (onClick)
    return (
      <button type="button" aria-pressed={pressed} onClick={onClick} className={cls} style={style}>
        #{name}
        {children}
      </button>
    );
  return (
    <span className={cls} style={style}>
      #{name}
      {children}
    </span>
  );
}
