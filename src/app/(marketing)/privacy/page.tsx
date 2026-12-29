import type { Metadata } from "next";
import { Logo } from "@/components/shared/logo";

export const metadata: Metadata = { title: "Privacy" };

const SECTIONS = [
  ["What is stored", "Your email address and profile, plus what you create: boards, uploaded photos, goals, milestones, habits, tasks and journal entries."],
  ["Who can see it", "Only you, through your account. Database rules reject requests for another person's records, and uploaded photos sit in private storage behind short-lived links. The operator of this site administers the database and could technically access it."],
  ["What is not collected", "There are no advertising trackers and no third-party analytics."],
  ["AI assistant", "It is off unless the operator connects a provider. When you use it, the text you type and the goal or weekly totals you choose are sent to that provider. Journal text is never sent."],
  ["Cookies and local storage", "Cookies keep you signed in. Unsaved board edits may be kept in your browser until they are saved, and are removed when you log out."],
  ["Taking or deleting your data", "Settings lets you download everything as JSON, or delete your account, which removes your records and photos permanently."],
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <Logo />
      <main className="py-14">
        <h1 className="text-4xl font-semibold">Privacy</h1>
        <p className="text-muted-foreground mt-3">A plain description of how this app handles your information.</p>
        {SECTIONS.map(([title, body]) => (
          <section key={title} className="mt-10">
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-muted-foreground mt-2 leading-relaxed">{body}</p>
          </section>
        ))}
      </main>
    </div>
  );
}
