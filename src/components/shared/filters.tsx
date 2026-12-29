"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { OptionSelect, type SelectOption } from "./option-select";

/** Filter state lives in the URL, so lists are shareable and survive reloads. */
function useUrlFilter() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }));
  };
  return { set, pending, get: (key: string) => searchParams.get(key) ?? "" };
}

export function SearchFilter({ placeholder, name = "q" }: { placeholder: string; name?: string }) {
  const { set, get, pending } = useUrlFilter();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="relative min-w-48 flex-1 sm:max-w-xs" aria-busy={pending}>
      <Search
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
        aria-hidden="true"
      />
      <Input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        defaultValue={get(name)}
        className="pl-9"
        onChange={(e) => {
          const { value } = e.target;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => set(name, value.trim()), 300);
        }}
      />
    </div>
  );
}

export function SelectFilter({
  name,
  label,
  options,
  allLabel,
}: {
  name: string;
  label: string;
  options: SelectOption[];
  /** Adds an "all" choice that clears the filter. */
  allLabel?: string;
}) {
  const { set, get } = useUrlFilter();
  const choices = allLabel ? [{ value: "all", label: allLabel }, ...options] : options;
  return (
    <OptionSelect
      aria-label={label}
      className="w-auto min-w-36"
      value={get(name) || choices[0].value}
      onChange={(v) => set(name, v === choices[0].value ? "" : v)}
      options={choices}
    />
  );
}
