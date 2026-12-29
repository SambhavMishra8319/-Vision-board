"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { FormDialog } from "@/components/shared/dialog-form";
import { FormField } from "@/components/shared/form-field";
import { OptionSelect } from "@/components/shared/option-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { CATEGORIES, GOAL_STATUSES, PRIORITIES } from "@/lib/constants";
import type { Goal, Option } from "@/types";
import { createGoal, updateGoal } from "./actions";
import { type GoalInput, type GoalOutput, goalSchema } from "./schema";

const entries = (record: Record<string, string>) => Object.entries(record).map(([value, label]) => ({ value, label }));

type Props = { goal?: Goal; boards: Option[]; defaults?: Partial<GoalInput> };

export function GoalDialog({
  trigger,
  open,
  onOpenChange,
  ...props
}: Props & { trigger?: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  return (
    <FormDialog
      trigger={trigger}
      open={open}
      onOpenChange={onOpenChange}
      title={props.goal ? "Edit goal" : "New goal"}
      className="sm:max-w-xl"
    >
      {(close) => <GoalForm {...props} onDone={close} />}
    </FormDialog>
  );
}

function GoalForm({ goal, boards, defaults, onDone }: Props & { onDone: () => void }) {
  const { pending, run } = useAction();
  const form = useForm<GoalInput, unknown, GoalOutput>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: goal?.title ?? "",
      description: goal?.description ?? "",
      category: goal?.category ?? "growth",
      start_date: goal?.start_date ?? "",
      target_date: goal?.target_date ?? "",
      priority: goal?.priority ?? "medium",
      status: goal?.status ?? "not_started",
      vision_board_id: goal?.vision_board_id ?? "none",
      ...defaults,
    },
  });
  const { errors } = form.formState;
  const select = (name: "category" | "priority" | "status" | "vision_board_id", label: string, options: { value: string; label: string }[]) => (
    <FormField label={label} error={errors[name]?.message}>
      {(p) => (
        <Controller
          control={form.control}
          name={name}
          render={({ field }) => (
            <OptionSelect {...p} value={field.value ?? "none"} onChange={field.onChange} options={options} />
          )}
        />
      )}
    </FormField>
  );

  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={form.handleSubmit((values) =>
        run<unknown>(() => (goal ? updateGoal({ ...values, id: goal.id }) : createGoal(values)), {
          success: goal ? "Goal updated." : "Goal created.",
          onSuccess: onDone,
        }),
      )}
    >
      <FormField label="Title" error={errors.title?.message}>
        {(p) => <Input {...p} placeholder="Run a half marathon" {...form.register("title")} />}
      </FormField>
      <FormField label="Why it matters" error={errors.description?.message}>
        {(p) => <Textarea {...p} rows={3} {...form.register("description")} />}
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        {select("category", "Category", CATEGORIES.map((c) => ({ value: c.id, label: c.label })))}
        {select("priority", "Priority", entries(PRIORITIES))}
        <FormField label="Start date" error={errors.start_date?.message}>
          {(p) => <Input type="date" {...p} {...form.register("start_date")} />}
        </FormField>
        <FormField label="Target date" error={errors.target_date?.message}>
          {(p) => <Input type="date" {...p} {...form.register("target_date")} />}
        </FormField>
        {select("status", "Status", entries(GOAL_STATUSES))}
        {select("vision_board_id", "Vision board", [
          { value: "none", label: "Not linked" },
          ...boards.map((b) => ({ value: b.id, label: b.title })),
        ])}
      </div>
      <Button type="submit" disabled={pending} className="justify-self-end">
        {pending ? "Saving…" : goal ? "Save changes" : "Create goal"}
      </Button>
    </form>
  );
}
