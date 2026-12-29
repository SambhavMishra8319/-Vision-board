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
import { PRIORITIES } from "@/lib/constants";
import type { Option, Task } from "@/types";
import { createTask, updateTask } from "./actions";
import { type TaskInput, type TaskOutput, taskSchema } from "./schema";

type Props = { task?: Task; goals: Option[]; goalId?: string; dueDate?: string };

export function TaskDialog({
  trigger,
  open,
  onOpenChange,
  ...props
}: Props & { trigger?: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  return (
    <FormDialog trigger={trigger} open={open} onOpenChange={onOpenChange} title={props.task ? "Edit task" : "New task"}>
      {(close) => <TaskForm {...props} onDone={close} />}
    </FormDialog>
  );
}

function TaskForm({ task, goals, goalId, dueDate, onDone }: Props & { onDone: () => void }) {
  const { pending, run } = useAction();
  const form = useForm<TaskInput, unknown, TaskOutput>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      due_date: task ? (task.due_date ?? "") : (dueDate ?? ""),
      priority: task?.priority ?? "medium",
      goal_id: task ? (task.goal_id ?? "none") : (goalId ?? "none"),
    },
  });
  const { errors } = form.formState;
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={form.handleSubmit((v) =>
        run<unknown>(() => (task ? updateTask({ ...v, id: task.id }) : createTask(v)), {
          success: task ? "Task updated." : "Task added.",
          onSuccess: onDone,
        }),
      )}
    >
      <FormField label="Task" error={errors.title?.message}>
        {(p) => <Input {...p} {...form.register("title")} />}
      </FormField>
      <FormField label="Notes" error={errors.description?.message}>
        {(p) => <Textarea {...p} rows={2} {...form.register("description")} />}
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Due date" error={errors.due_date?.message}>
          {(p) => <Input type="date" {...p} {...form.register("due_date")} />}
        </FormField>
        <FormField label="Priority">
          {(p) => (
            <Controller
              control={form.control}
              name="priority"
              render={({ field }) => (
                <OptionSelect
                  {...p}
                  value={field.value}
                  onChange={field.onChange}
                  options={Object.entries(PRIORITIES).map(([value, label]) => ({ value, label }))}
                />
              )}
            />
          )}
        </FormField>
      </div>
      <FormField label="Goal" error={errors.goal_id?.message}>
        {(p) => (
          <Controller
            control={form.control}
            name="goal_id"
            render={({ field }) => (
              <OptionSelect
                {...p}
                value={field.value ?? "none"}
                onChange={field.onChange}
                options={[{ value: "none", label: "No goal" }, ...goals.map((g) => ({ value: g.id, label: g.title }))]}
              />
            )}
          />
        )}
      </FormField>
      <Button type="submit" disabled={pending} className="justify-self-end">
        {pending ? "Saving…" : task ? "Save changes" : "Add task"}
      </Button>
    </form>
  );
}
