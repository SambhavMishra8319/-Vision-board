"use client";

import { cn } from "cn";
import { Monitor, Moon, Sun } from "lucide-react";
import type { Theme } from "@/features/settings/schema";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function ThemePicker({ value, onChange }: { value: Theme; onChange: (theme: Theme) => void }) {
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-3">
      {THEMES.map(({ value: theme, label, icon: Icon }) => (
        <label
          key={theme}
          className={cn(
            "has-focus-visible:outline-ring flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-4 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
            value === theme ? "border-foreground bg-secondary font-medium" : "hover:bg-accent",
          )}
        >
          <input type="radio" name="theme" value={theme} checked={value === theme} onChange={() => onChange(theme)} className="sr-only" />
          <Icon className="size-5" aria-hidden="true" />
          {label}
        </label>
      ))}
    </div>
  );
}
