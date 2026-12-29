"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { keepPreviousData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { BookOpen, Lock, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormDialog } from "@/components/shared/dialog-form";
import { FormField } from "@/components/shared/form-field";
import { EmptyState, PageHeader } from "@/components/shared/page";
import { RowMenu } from "@/components/shared/row-menu";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { MOODS } from "@/lib/constants";
import { type DateString, formatDate } from "@/lib/dates";
import type { JournalEntry, Mood } from "@/types";
import { createEntry, deleteEntry, updateEntry } from "./actions";
import { type JournalInput, journalSchema } from "./schema";

type Entry = Omit<JournalEntry, "user_id">;
type Page = { entries: Entry[]; nextPage: number | null; count: number };
const KEY = ["journal"];

export function Journal({ today }: { today: DateString }) {
  const [filters, setFilters] = useState({ q: "", from: "", to: "" });
  const deferred = useDeferredValue(filters);
  const query = useInfiniteQuery({
    queryKey: [...KEY, deferred],
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }): Promise<Page> => {
      const response = await fetch(`/api/journal?${new URLSearchParams({ ...deferred, page: String(pageParam) })}`, { signal });
      if (!response.ok) throw new Error((await response.json().catch(() => null))?.error ?? "Could not load your journal.");
      return response.json();
    },
    getNextPageParam: (last) => last.nextPage,
    placeholderData: keepPreviousData,
  });
  const entries = query.data?.pages.flatMap((p) => p.entries) ?? [];
  const months = Map.groupBy(entries, (e) => e.entry_date.slice(0, 7));
  const filtered = Object.values(deferred).some(Boolean);
  const newEntry = (
    <EntryDialog
      today={today}
      trigger={
        <Button>
          <Plus /> New entry
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader title="Journal" description="A quiet place to notice how it's going.">
        {newEntry}
      </PageHeader>
      <div className="mb-8 flex flex-wrap items-end gap-3">
        <div className="relative min-w-48 flex-1 sm:max-w-xs">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search entries"
            placeholder="Search entries"
            className="pl-9"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
        </div>
        {(["from", "to"] as const).map((key) => (
          <label key={key} className="text-muted-foreground flex items-center gap-2 text-sm capitalize">
            {key}
            <Input type="date" className="text-foreground w-auto" value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })} />
          </label>
        ))}
      </div>

      {query.isPending ? (
        <div className="space-y-4" role="status" aria-label="Loading entries">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : query.isError ? (
        <div role="alert" className="py-10 text-center">
          <p className="mb-4">{query.error.message}</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : entries.length === 0 ? (
        filtered ? (
          <EmptyState icon={BookOpen} title="No entries match" description="Try other words or dates." />
        ) : (
          <EmptyState icon={BookOpen} title="Write your first entry" description="One honest sentence is enough.">
            {newEntry}
          </EmptyState>
        )
      ) : (
        <div className="max-w-3xl space-y-10">
          {[...months].map(([month, items]) => (
            <section key={month}>
              <h2 className="text-muted-foreground mb-4 text-sm font-medium">
                {formatDate(`${month}-01`, { month: "long", year: "numeric" })}
              </h2>
              <ul className="space-y-4">
                {items.map((entry) => (
                  <EntryCard key={entry.id} entry={entry} today={today} />
                ))}
              </ul>
            </section>
          ))}
          {query.hasNextPage && (
            <Button variant="outline" disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
              {query.isFetchingNextPage ? "Loading…" : "Load older entries"}
            </Button>
          )}
        </div>
      )}
      <p className="text-muted-foreground mt-12 flex items-center gap-2 text-xs">
        <Lock className="size-3.5" aria-hidden="true" /> Entries are visible only to you.
      </p>
    </>
  );
}

function EntryCard({ entry, today }: { entry: Entry; today: DateString }) {
  const queryClient = useQueryClient();
  const { run } = useAction();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [expanded, setExpanded] = useState(false);
  const long = entry.content.length > 420 || entry.content.split("\n").length > 6;
  const date = formatDate(entry.entry_date, { weekday: "long", month: "long", day: "numeric" });
  return (
    <li className="bg-card rounded-2xl border p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold break-words">{entry.title || date}</h3>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {entry.title && date}
            {entry.title && entry.mood && ", "}
            {entry.mood && (
              <>
                <span aria-hidden="true">{MOODS[entry.mood].emoji}</span> {MOODS[entry.mood].label}
              </>
            )}
          </p>
        </div>
        <RowMenu label={`Options for ${entry.title || `entry on ${date}`}`}>
          <DropdownMenuItem onSelect={() => setDialog("edit")}>
            <Pencil /> Edit
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </RowMenu>
      </div>
      <p className={cn("mt-4 leading-relaxed break-words whitespace-pre-wrap", long && !expanded && "line-clamp-6")}>{entry.content}</p>
      {long && (
        <Button variant="link" className="mt-1 h-auto p-0" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? "Show less" : "Read more"}
        </Button>
      )}
      <EntryDialog entry={entry} today={today} open={dialog === "edit"} onOpenChange={() => setDialog(null)} />
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={() => setDialog(null)}
        title="Delete this entry?"
        description={`Your entry from ${date} will be permanently removed.`}
        onConfirm={() =>
          run(() => deleteEntry({ id: entry.id }), {
            success: "Entry deleted.",
            onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
          })
        }
      />
    </li>
  );
}

function EntryDialog({
  entry,
  today,
  ...dialog
}: {
  entry?: Entry;
  today: DateString;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <FormDialog title={entry ? "Edit entry" : "New entry"} className="sm:max-w-2xl" {...dialog}>
      {(close) => <EntryForm entry={entry} today={today} onDone={close} />}
    </FormDialog>
  );
}

function EntryForm({ entry, today, onDone }: { entry?: Entry; today: DateString; onDone: () => void }) {
  const queryClient = useQueryClient();
  const { pending, run } = useAction();
  const form = useForm<JournalInput>({
    resolver: zodResolver(journalSchema),
    defaultValues: {
      entry_date: entry?.entry_date ?? today,
      title: entry?.title ?? "",
      content: entry?.content ?? "",
      mood: entry?.mood ?? null,
    },
  });
  const { errors } = form.formState;
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={form.handleSubmit((v) =>
        run(() => (entry ? updateEntry({ ...v, id: entry.id }) : createEntry(v)), {
          success: entry ? "Entry updated." : "Entry saved.",
          onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: KEY });
            onDone();
          },
        }),
      )}
    >
      <div className="grid gap-5 sm:grid-cols-[1fr_11rem]">
        <FormField label="Title (optional)" error={errors.title?.message}>
          {(p) => <Input {...p} {...form.register("title")} />}
        </FormField>
        <FormField label="Date" error={errors.entry_date?.message}>
          {(p) => <Input type="date" {...p} {...form.register("entry_date")} />}
        </FormField>
      </div>
      <Controller
        control={form.control}
        name="mood"
        render={({ field }) => (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Mood (optional)</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(MOODS) as Mood[]).map((mood) => (
                <button
                  key={mood}
                  type="button"
                  aria-pressed={field.value === mood}
                  onClick={() => field.onChange(field.value === mood ? null : mood)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm",
                    field.value === mood ? "border-foreground bg-secondary" : "hover:bg-accent",
                  )}
                >
                  <span aria-hidden="true">{MOODS[mood].emoji}</span> {MOODS[mood].label}
                </button>
              ))}
            </div>
          </fieldset>
        )}
      />
      <FormField label="Entry" error={errors.content?.message}>
        {(p) => <Textarea {...p} rows={9} placeholder="What stood out today?" {...form.register("content")} />}
      </FormField>
      <Button type="submit" disabled={pending} className="justify-self-end">
        {pending ? "Saving…" : "Save entry"}
      </Button>
    </form>
  );
}
