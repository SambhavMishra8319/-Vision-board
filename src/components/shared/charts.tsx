"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { label: string; value: number | null };

const AXIS = { fontSize: 12, fill: "var(--muted-foreground)" };

function ChartTooltip({
  active,
  payload,
  label,
  format,
}: {
  active?: boolean;
  payload?: readonly { value?: unknown }[];
  label?: React.ReactNode;
  format: (value: number) => string;
}) {
  const value = payload?.[0]?.value;
  if (!active || typeof value !== "number") return null;
  return (
    <div className="bg-popover rounded-lg border px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{format(value)}</p>
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
}

/** Same numbers as text, for screen readers and anyone who prefers a table. */
function DataTable({ caption, data, format }: { caption: string; data: Point[]; format: (value: number) => string }) {
  return (
    <details className="mt-3 text-xs">
      <summary className="text-muted-foreground w-fit cursor-pointer">View as table</summary>
      <table className="mt-2 w-full">
        <caption className="sr-only">{caption}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label} className="border-t">
              <th scope="row" className="py-1.5 text-left font-normal">
                {d.label}
              </th>
              <td className="text-right tabular-nums">{d.value === null ? "No data" : format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

const counted = (unit: string) => (n: number) => `${n} ${unit}${n === 1 ? "" : "s"}`;

export function ColumnChart({ data, unit, caption, height = 200 }: { data: Point[]; unit: string; caption: string; height?: number }) {
  const format = counted(unit);
  return (
    <figure>
      <div style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} width={28} domain={[0, (max: number) => Math.max(4, max)]} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={(p) => <ChartTooltip {...p} format={format} />} />
            <Bar dataKey="value" fill="var(--chart)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable caption={caption} data={data} format={format} />
    </figure>
  );
}

export function PercentLineChart({ data, caption, height = 200 }: { data: Point[]; caption: string; height?: number }) {
  const format = (n: number) => `${n}%`;
  return (
    <figure>
      <div style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} width={40} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={format} />
            <Tooltip cursor={{ stroke: "var(--input)" }} content={(p) => <ChartTooltip {...p} format={format} />} />
            <Line
              dataKey="value"
              type="linear"
              stroke="var(--chart)"
              strokeWidth={2}
              dot={{ r: 4, fill: "var(--chart)", stroke: "var(--card)", strokeWidth: 2 }}
              activeDot={{ r: 6, stroke: "var(--card)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <DataTable caption={caption} data={data} format={format} />
    </figure>
  );
}

export function RankedBars({ data, unit, caption }: { data: Point[]; unit: string; caption: string }) {
  const format = counted(unit);
  return (
    <figure>
      <div style={{ height: data.length * 40 }} aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis type="category" dataKey="label" tick={{ ...AXIS, fill: "var(--foreground)" }} tickLine={false} axisLine={false} width={112} />
            <Tooltip cursor={{ fill: "var(--muted)" }} content={(p) => <ChartTooltip {...p} format={format} />} />
            <Bar dataKey="value" fill="var(--chart)" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false}>
              <LabelList dataKey="value" position="right" fontSize={12} fill="var(--foreground)" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable caption={caption} data={data} format={format} />
    </figure>
  );
}
