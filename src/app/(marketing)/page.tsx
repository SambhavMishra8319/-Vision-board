import { ArrowRight, Check, Flame, Minus, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { FAQS, STEPS } from "@/features/landing/content";
import { LandingNav } from "@/features/landing/nav";
import { BoardPreview } from "@/features/studio/components/board-preview";
import { getTemplate, TEMPLATES } from "@/features/studio/lib/templates";

export default function LandingPage() {
  return (
    <>
      <a href="#main" className="bg-card sr-only z-50 rounded-lg p-3 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <LandingNav />
      <main id="main">
        <Hero />
        <Introduction />
        <HowItWorks />
        <Features />
        <Benefits />
        <Pricing />
        <Faq />
        <section className="mx-auto max-w-6xl px-5 pb-24">
          <div className="bg-primary text-primary-foreground rounded-3xl px-6 py-16 text-center sm:py-20">
            <h2 className="mx-auto max-w-xl text-3xl font-semibold sm:text-4xl">What would you put in the middle of your board?</h2>
            <Button asChild size="lg" variant="secondary" className="mt-8">
              <Link href="/signup">
                Get Started <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-10 text-sm">
          <Logo />
          <nav aria-label="Footer" className="text-muted-foreground flex flex-wrap gap-x-6 gap-y-2">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/login" className="hover:text-foreground">Log in</Link>
          </nav>
          <p className="text-muted-foreground">Your vision, in motion.</p>
        </div>
      </footer>
    </>
  );
}

function Hero() {
  return (
    <section className="overflow-hidden px-5 pt-16 pb-24 sm:pt-24">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="animate-rise text-5xl leading-[1.05] font-semibold tracking-[-0.035em] sm:text-7xl">
          Your vision, in motion.
        </h1>
        <p className="text-muted-foreground animate-rise mx-auto mt-6 max-w-xl text-lg text-pretty [animation-delay:90ms]">
          Visualize the life you want. Turn your dreams into goals. Build the habits that move you forward.
        </p>
        <div className="animate-rise mt-9 flex flex-wrap justify-center gap-3 [animation-delay:180ms]">
          <Button asChild size="lg">
            <Link href="/signup">Get Started</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href="#features">Explore Features</a>
          </Button>
        </div>
      </div>
      <div className="animate-rise relative mx-auto mt-16 max-w-5xl [animation-delay:280ms]">
        <BoardPreview
          doc={getTemplate("dream-life")!.canvas}
          label="Example vision board with a sunset, the sea, a house and the words “The life I'm creating”"
          className="rounded-2xl shadow-[0_30px_80px_-30px_rgba(80,60,30,0.45)] sm:rounded-3xl"
        />
        <div className="bg-card absolute -bottom-10 -left-2 hidden w-64 rounded-2xl border p-5 shadow-xl sm:block lg:-left-10">
          <p className="text-muted-foreground text-xs">Goal</p>
          <p className="font-heading mt-1 font-semibold">Move to the coast</p>
          <div className="bg-brand-soft mt-4 h-1.5 overflow-hidden rounded-full">
            <div className="bg-brand h-full w-3/5 rounded-full" />
          </div>
          <p className="text-muted-foreground mt-2 text-xs">3 of 5 milestones done</p>
        </div>
        <div className="bg-card absolute -right-2 -bottom-6 hidden items-center gap-3 rounded-2xl border p-4 shadow-xl sm:flex lg:-right-8">
          <span className="bg-brand-soft text-brand-ink grid size-10 place-items-center rounded-full">
            <Flame className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-heading text-sm font-semibold">Morning pages</p>
            <p className="text-muted-foreground text-xs">12-day streak</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Introduction() {
  return (
    <section className="mx-auto max-w-4xl px-5 py-20 text-center sm:py-28">
      <h2 className="font-serif text-3xl leading-snug font-normal tracking-normal sm:text-[2.6rem]">
        Most vision boards end up as wallpaper. This one is connected to your calendar, your habits and what you do on an ordinary Tuesday.
      </h2>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-y py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <h2 className="max-w-md text-3xl font-semibold sm:text-4xl">From a picture to a practice</h2>
        <ol className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, i) => (
            <li key={step.name} className="border-foreground/80 border-t-2 pt-5">
              <span className="text-muted-foreground font-serif text-lg">{i + 1}</span>
              <h3 className="mt-1 text-lg font-semibold">{step.name}</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="mx-auto max-w-6xl scroll-mt-20 space-y-24 px-5 py-20 sm:py-28">
      <div>
        <div className="grid items-end gap-6 md:grid-cols-2">
          <h2 className="text-3xl font-semibold sm:text-4xl">A studio for the life you&apos;re picturing</h2>
          <p className="text-muted-foreground leading-relaxed">
            Add photos, words, quotes and shapes. Drag, resize, rotate and layer them. Changes save as you
            work, and undo is always there. Begin with a template or a blank page.
          </p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Templates">
          {TEMPLATES.filter((t) => t.id !== "blank" && t.id !== "dream-life")
            .slice(0, 4)
            .map((t) => (
              <li key={t.id}>
                <BoardPreview doc={t.canvas} label={`${t.name} template`} className="rounded-xl border" />
                <p className="mt-2.5 text-sm font-medium">{t.name}</p>
              </li>
            ))}
        </ul>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <article className="bg-card flex flex-col justify-between gap-10 rounded-3xl border p-7 sm:p-10">
          <div>
            <h3 className="text-2xl font-semibold">Goals with a next step</h3>
            <p className="text-muted-foreground mt-3 max-w-md leading-relaxed">
              Link a goal to the board that inspired it. Add milestones, and progress updates itself as you
              complete them.
            </p>
          </div>
          <ul className="space-y-3 text-sm" aria-label="Example milestones">
            {[
              ["Choose three neighbourhoods", true],
              ["Save the deposit", true],
              ["Spend a trial month there", false],
            ].map(([label, done]) => (
              <li key={String(label)} className="bg-background flex items-center gap-3 rounded-xl px-4 py-3">
                <span className={`grid size-5 place-items-center rounded-full border ${done ? "bg-primary border-primary text-primary-foreground" : "border-input"}`}>
                  {done && <Check className="size-3" aria-hidden="true" />}
                </span>
                <span className={done ? "text-muted-foreground line-through" : ""}>{label}</span>
              </li>
            ))}
          </ul>
        </article>
        <article className="bg-brand-soft flex flex-col justify-between gap-10 rounded-3xl p-7 sm:p-10">
          <div>
            <h3 className="text-2xl font-semibold">Habits that fit your week</h3>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              Pick the days that work. Rest days never break a streak, and you can fill in a day you forgot.
            </p>
          </div>
          <div className="grid grid-cols-7 gap-2" role="img" aria-label="Example habit calendar, most planned days completed">
            {Array.from({ length: 28 }, (_, i) => {
              const rest = i % 7 > 4;
              const missed = i === 9;
              return (
                <span
                  key={i}
                  className={`aspect-square rounded-lg ${rest ? "bg-card/60" : missed ? "border-brand border" : "bg-brand"}`}
                />
              );
            })}
          </div>
        </article>
        <article className="bg-card overflow-hidden rounded-3xl border lg:col-span-2 lg:grid lg:grid-cols-2">
          <div className="p-7 sm:p-10">
            <h3 className="text-2xl font-semibold">Room to reflect, numbers that are yours</h3>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              Keep a private journal with moods and search. See weekly tasks, habit consistency and goal
              history drawn only from what you&apos;ve actually done.
            </p>
          </div>
          <div className="relative min-h-60">
            <Image src="/art/journal.svg" alt="" fill unoptimized className="object-cover" />
          </div>
        </article>
      </div>
    </section>
  );
}

function Benefits() {
  const items = [
    ["Students", "Hold on to why you're studying when exams make it blurry."],
    ["Professionals", "Plan the next role in steps small enough for a weekday."],
    ["Founders and creators", "Keep the mission in sight while you clear the task list."],
  ];
  return (
    <section className="border-y py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 md:grid-cols-[1fr_1.4fr]">
        <h2 className="text-3xl font-semibold sm:text-4xl">Made for people in the middle of something</h2>
        <dl className="divide-y">
          {items.map(([who, what]) => (
            <div key={who} className="grid gap-1 py-6 first:pt-0 sm:grid-cols-[13rem_1fr]">
              <dt className="font-heading font-semibold">{who}</dt>
              <dd className="text-muted-foreground">{what}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Pricing() {
  const free = ["Unlimited vision boards", "All eight templates and PNG export", "Goals, habits, tasks and journal", "Progress analytics"];
  const pro = ["Everything in Free", "More storage for photos", "More templates and fonts", "Priority support"];
  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20 sm:py-28">
      <h2 className="text-center text-3xl font-semibold sm:text-4xl">Free while you find your direction</h2>
      <div className="mx-auto mt-12 grid max-w-3xl gap-5 md:grid-cols-2">
        <div className="bg-card flex flex-col rounded-3xl border p-8">
          <h3 className="text-lg font-semibold">Free</h3>
          <p className="font-heading mt-3 text-4xl font-semibold">$0</p>
          <PlanList items={free} />
          <Button asChild size="lg" className="mt-auto">
            <Link href="/signup">Get Started</Link>
          </Button>
        </div>
        <div className="flex flex-col rounded-3xl border border-dashed p-8">
          <h3 className="text-lg font-semibold">Pro</h3>
          <p className="font-heading mt-3 text-4xl font-semibold">Coming later</p>
          <PlanList items={pro} />
          <p className="text-muted-foreground mt-auto text-sm">Not on sale yet. Free accounts will be able to upgrade when it opens.</p>
        </div>
      </div>
    </section>
  );
}

function PlanList({ items }: { items: string[] }) {
  return (
    <ul className="my-8 space-y-3 text-sm">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <Check className="text-brand-ink mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-5 pb-24">
      <h2 className="mb-8 text-3xl font-semibold sm:text-4xl">Questions, answered</h2>
      <div className="divide-y border-y">
        {FAQS.map(({ q, a }) => (
          <details key={q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-medium [&::-webkit-details-marker]:hidden">
              {q}
              <Plus className="size-4 shrink-0 group-open:hidden" aria-hidden="true" />
              <Minus className="hidden size-4 shrink-0 group-open:block" aria-hidden="true" />
            </summary>
            <p className="text-muted-foreground pb-6 leading-relaxed">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
