"use client";

import { cn } from "cn";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormDialog } from "@/components/shared/dialog-form";
import { FormField } from "@/components/shared/form-field";
import { OptionSelect } from "@/components/shared/option-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BoardPreview } from "@/features/studio/components/board-preview";
import { CANVAS_PRESETS, getTemplate, TEMPLATES } from "@/features/studio/lib/templates";
import { useAction } from "@/hooks/use-action";
import { CATEGORIES } from "@/lib/constants";
import { createBoard } from "./actions";
import { createBoardSchema } from "./schema";

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c.id, label: c.label }));

export function CreateBoardDialog({ trigger }: { trigger: React.ReactNode }) {
  return (
    <FormDialog
      trigger={trigger}
      title="New vision board"
      description="Pick a starting point. You can change everything later."
      className="sm:max-w-4xl"
    >
      {() => <CreateBoardForm />}
    </FormDialog>
  );
}

export function CreateBoardForm({ initialTemplate = "dream-life" }: { initialTemplate?: string }) {
  const router = useRouter();
  const { pending, run } = useAction();
  const [templateId, setTemplateId] = useState(initialTemplate);
  const template = getTemplate(templateId)!;
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [preset, setPreset] = useState("0");
  const [custom, setCustom] = useState({ width: "1600", height: "1000" });
  const [error, setError] = useState<string>();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const size =
      templateId !== "blank"
        ? undefined
        : preset === "custom"
          ? { width: Number(custom.width), height: Number(custom.height) }
          : { width: CANVAS_PRESETS[Number(preset)].width, height: CANVAS_PRESETS[Number(preset)].height };
    const input = {
      title: title.trim() || (templateId === "blank" ? "Untitled board" : template.name),
      category: category ?? template.category,
      templateId,
      size,
    };
    const parsed = createBoardSchema.safeParse(input);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(undefined);
    void run(() => createBoard(parsed.data), { onSuccess: ({ id }) => router.push(`/boards/${id}`) });
  }

  return (
    <form onSubmit={submit} className="grid gap-6">
      <div role="radiogroup" aria-label="Template" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {TEMPLATES.map((t) => (
          <label key={t.id} className="group cursor-pointer">
            <input
              type="radio"
              name="template"
              value={t.id}
              checked={t.id === templateId}
              onChange={() => setTemplateId(t.id)}
              className="peer sr-only"
            />
            <BoardPreview
              doc={t.canvas}
              label={t.description}
              className={cn(
                "peer-focus-visible:outline-ring rounded-lg border transition-shadow peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2",
                t.id === templateId ? "ring-foreground ring-2" : "group-hover:shadow-md",
              )}
            />
            <span className="mt-2 block text-sm font-medium">{t.name}</span>
          </label>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Board name" error={error}>
          {(p) => (
            <Input
              {...p}
              value={title}
              maxLength={120}
              placeholder={templateId === "blank" ? "Untitled board" : template.name}
              onChange={(e) => setTitle(e.target.value)}
            />
          )}
        </FormField>
        <FormField label="Category">
          {(p) => (
            <OptionSelect {...p} value={category ?? template.category} onChange={setCategory} options={CATEGORY_OPTIONS} />
          )}
        </FormField>
        {templateId === "blank" && (
          <FormField label="Canvas size">
            {(p) => (
              <OptionSelect
                {...p}
                value={preset}
                onChange={setPreset}
                options={[
                  ...CANVAS_PRESETS.map((s, i) => ({ value: String(i), label: `${s.label} (${s.width} × ${s.height})` })),
                  { value: "custom", label: "Custom size" },
                ]}
              />
            )}
          </FormField>
        )}
        {templateId === "blank" && preset === "custom" && (
          <div className="grid grid-cols-2 gap-3">
            {(["width", "height"] as const).map((key) => (
              <FormField key={key} label={key === "width" ? "Width (px)" : "Height (px)"}>
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={200}
                    max={4000}
                    value={custom[key]}
                    onChange={(e) => setCustom({ ...custom, [key]: e.target.value })}
                  />
                )}
              </FormField>
            ))}
          </div>
        )}
      </div>
      <Button type="submit" size="lg" disabled={pending} className="justify-self-end">
        {pending ? "Creating…" : "Create board"}
      </Button>
    </form>
  );
}
