"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { Controller, useForm } from "react-hook-form";
import { FormDialog } from "@/components/shared/dialog-form";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { WEEKDAYS } from "@/lib/constants";
import type { Habit } from "@/types";
import { createHabit, updateHabit } from "./actions";
import { EVERY_DAY, HABIT_COLORS, HABIT_IDEAS, type HabitColor, type HabitInput, habitSchema } from "./schema";

type Props = { habit?: Habit };
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function HabitDialog({
  trigger,
  open,
  onOpenChange,
  habit,
}: Props & { trigger?: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  return (
    <FormDialog trigger={trigger} open={open} onOpenChange={onOpenChange} title={habit ? "Edit habit" : "New habit"}>
      {(close) => <HabitForm habit={habit} onDone={close} />}
    </FormDialog>
  );
}

function HabitForm({ habit, onDone }: Props & { onDone: () => void }) {
  const { pending, run } = useAction();
  const form = useForm<HabitInput>({
    resolver: zodResolver(habitSchema),
    defaultValues: {
      name: habit?.name ?? "",
      description: habit?.description ?? "",
      color: habit && habit.color in HABIT_COLORS ? (habit.color as HabitColor) : "sand",
      schedule: habit?.schedule ?? EVERY_DAY,
    },
  });
  const { errors } = form.formState;
  return (
    <form
      noValidate
      className="grid gap-5"
      onSubmit={form.handleSubmit((v) =>
        run<unknown>(() => (habit ? updateHabit({ ...v, id: habit.id }) : createHabit(v)), {
          success: habit ? "Habit updated." : "Habit added.",
          onSuccess: onDone,
        }),
      )}
    >
      <FormField label="Habit" error={errors.name?.message}>
        {(p) => <Input {...p} placeholder="Read for 20 minutes" {...form.register("name")} />}
      </FormField>
      {!habit && (
        <div className="-mt-2 flex flex-wrap gap-2">
          {HABIT_IDEAS.map((idea) => (
            <Button
              key={idea}
              type="button"
              variant="secondary"
              size="xs"
              className="rounded-full"
              onClick={() => form.setValue("name", idea, { shouldValidate: true })}
            >
              {idea}
            </Button>
          ))}
        </div>
      )}
      <FormField label="Notes" error={errors.description?.message}>
        {(p) => <Input {...p} placeholder="Right after breakfast" {...form.register("description")} />}
      </FormField>
      <Controller
        control={form.control}
        name="schedule"
        render={({ field }) => (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Days</legend>
            <div className="flex flex-wrap gap-1.5">
              {WEEK_ORDER.map((day) => {
                const on = field.value.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    onClick={() => field.onChange(on ? field.value.filter((d) => d !== day) : [...field.value, day])}
                    className={cn(
                      "h-10 min-w-11 rounded-lg border px-2 text-sm",
                      on ? "bg-primary border-primary text-primary-foreground" : "hover:bg-accent",
                    )}
                  >
                    {WEEKDAYS[day]}
                  </button>
                );
              })}
            </div>
            {errors.schedule && (
              <p role="alert" className="text-destructive mt-2 text-sm">
                {errors.schedule.message}
              </p>
            )}
          </fieldset>
        )}
      />
      <Controller
        control={form.control}
        name="color"
        render={({ field }) => (
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Color</legend>
            <div className="flex gap-3">
              {(Object.keys(HABIT_COLORS) as HabitColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  aria-pressed={field.value === c}
                  onClick={() => field.onChange(c)}
                  className={cn("ring-offset-popover size-8 rounded-full ring-offset-2", field.value === c && "ring-foreground ring-2")}
                  style={{ backgroundColor: HABIT_COLORS[c] }}
                />
              ))}
            </div>
          </fieldset>
        )}
      />
      <Button type="submit" disabled={pending} className="justify-self-end">
        {pending ? "Saving…" : habit ? "Save changes" : "Add habit"}
      </Button>
    </form>
  );
}
