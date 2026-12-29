"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { ChipGroup } from "@/components/shared/chips";
import { FormField } from "@/components/shared/form-field";
import { ThemePicker } from "@/components/shared/theme-picker";
import { TimezoneSelect } from "@/components/shared/timezone-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CreateBoardForm } from "@/features/boards/create-board-dialog";
import { completeOnboarding } from "@/features/settings/actions";
import type { OnboardingInput } from "@/features/settings/schema";
import { useAction } from "@/hooks/use-action";
import { ASPIRATIONS, CATEGORIES } from "@/lib/constants";

const STEPS = ["Welcome", "About you", "Life areas", "Aspirations", "Theme", "First board"];

const TEMPLATE_FOR: Record<string, string> = {
  career: "career-goals",
  business: "business-vision",
  finance: "financial-goals",
  travel: "travel-dreams",
  home: "dream-home",
  growth: "personal-growth",
};

export function Onboarding({ initial }: { initial: OnboardingInput }) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const { pending, run } = useAction();
  const [step, setStep] = useState(0);
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const set = (patch: Partial<OnboardingInput>) => setData((d) => ({ ...d, ...patch }));

  useEffect(() => {
    if (step > 0) heading.current?.focus();
  }, [step]);

  function next() {
    if (step === 1 && !data.full_name.trim()) return setError("Enter your name.");
    setError(undefined);
    if (step < 4) return setStep(step + 1);
    void run(() => completeOnboarding(data), { onSuccess: () => setStep(5) });
  }

  /** Detected on the client, where the browser knows it. */
  function begin() {
    if (data.timezone === "UTC") set({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" });
    setStep(1);
  }

  const title = [
    `Welcome${data.full_name ? `, ${data.full_name.split(" ")[0]}` : ""}`,
    "Tell us a little about you",
    "Which parts of life matter most right now?",
    "What are you hoping for?",
    "Choose how it looks",
    "Make your first board",
  ][step];

  return (
    <div className={`mx-auto w-full ${step === 5 ? "max-w-4xl" : "max-w-xl"}`}>
      <div className="mb-10">
        <p className="text-muted-foreground mb-3 text-sm">
          Step {step + 1} of {STEPS.length}
        </p>
        <div className="flex gap-1.5" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-foreground" : "bg-border"}`} />
          ))}
        </div>
      </div>
      <h1 ref={heading} tabIndex={-1} className="text-3xl font-semibold outline-none sm:text-4xl">
        {title}
      </h1>
      <div className="mt-8">
        {step === 0 && (
          <>
            <p className="text-muted-foreground text-lg leading-relaxed">
              First you&apos;ll picture where you want to go. Then you&apos;ll turn it into goals, habits and small steps. This takes about
              two minutes.
            </p>
            <Button size="lg" className="mt-8" onClick={begin}>
              Let&apos;s begin <ArrowRight />
            </Button>
          </>
        )}
        {step === 1 && (
          <div className="grid gap-5">
            <FormField label="Name" error={error}>
              {(p) => <Input {...p} autoComplete="name" maxLength={80} value={data.full_name} onChange={(e) => set({ full_name: e.target.value })} />}
            </FormField>
            <FormField label="About you (optional)">
              {(p) => <Textarea {...p} rows={2} maxLength={280} value={data.bio} onChange={(e) => set({ bio: e.target.value })} />}
            </FormField>
            <FormField label="Timezone" hint="Decides when your day starts for habits and tasks.">
              {(p) => <TimezoneSelect {...p} value={data.timezone} onChange={(timezone) => set({ timezone })} />}
            </FormField>
          </div>
        )}
        {step === 2 && (
          <ChipGroup
            label="Life areas"
            options={CATEGORIES.filter((c) => c.id !== "other").map((c) => ({ value: c.id, label: c.label }))}
            value={data.life_categories}
            onChange={(life_categories) => set({ life_categories })}
          />
        )}
        {step === 3 && (
          <ChipGroup
            label="Aspirations"
            options={ASPIRATIONS.map((a) => ({ value: a, label: a }))}
            value={data.aspirations}
            onChange={(aspirations) => set({ aspirations })}
          />
        )}
        {step === 4 && (
          <ThemePicker
            value={data.theme}
            onChange={(theme) => {
              set({ theme });
              setTheme(theme);
            }}
          />
        )}
        {step === 5 && (
          <>
            <CreateBoardForm
              initialTemplate={data.life_categories.map((c) => TEMPLATE_FOR[c]).find(Boolean) ?? "dream-life"}
            />
            <Button variant="link" className="mt-4 px-0" onClick={() => router.push("/dashboard")}>
              Skip for now
            </Button>
          </>
        )}
      </div>
      {step > 0 && step < 5 && (
        <div className="mt-10 flex justify-between">
          <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={pending}>
            <ArrowLeft /> Back
          </Button>
          <Button size="lg" onClick={next} disabled={pending}>
            {pending ? "Saving…" : "Continue"}
          </Button>
        </div>
      )}
    </div>
  );
}
