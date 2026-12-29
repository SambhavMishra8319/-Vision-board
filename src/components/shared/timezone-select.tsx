"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};
let zones: string[] | null = null;
const readZones = () => (zones ??= ["UTC", ...Intl.supportedValuesOf("timeZone").filter((z) => z !== "UTC")]);
const EMPTY: string[] = [];

/** Native select: hundreds of options with built-in type-ahead and mobile pickers. */
export function TimezoneSelect({ value, onChange, ...aria }: { value: string; onChange: (tz: string) => void; id?: string }) {
  const list = useSyncExternalStore(noSubscribe, readZones, () => EMPTY);
  return (
    <select
      {...aria}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="border-input bg-card focus-visible:ring-ring/50 h-9 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-[3px]"
    >
      {!list.includes(value) && <option value={value}>{value}</option>}
      {list.map((z) => (
        <option key={z} value={z}>
          {z.replaceAll("_", " ")}
        </option>
      ))}
    </select>
  );
}
