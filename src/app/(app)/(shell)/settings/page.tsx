import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page";
import { initials } from "@/features/app-shell/initials";
import { parsePrefs } from "@/features/app-shell/reminders";
import { avatarUrl } from "@/features/settings/avatar";
import {
  AvatarForm,
  ChangePasswordForm,
  DataControls,
  FocusForm,
  NotificationForm,
  ProfileForm,
  ThemeForm,
} from "@/features/settings/components";
import type { Theme } from "@/features/settings/schema";
import { requireUser } from "@/lib/auth";
import { unwrap } from "@/lib/errors";

export const metadata: Metadata = { title: "Settings" };

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 border-t py-10 first:border-t-0 first:pt-0 md:grid-cols-[16rem_1fr] md:gap-12">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground mt-1.5 text-sm">{description}</p>
      </div>
      <div className="max-w-xl min-w-0">{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  const { user, supabase, profile } = await requireUser();
  const [avatar, subscription] = await Promise.all([
    avatarUrl(supabase, profile.avatar_path),
    supabase.from("subscriptions").select("plan").eq("user_id", user.id).single().then(unwrap),
  ]);
  const hasPassword = user.identities?.some((i) => i.provider === "email") ?? false;

  return (
    <>
      <PageHeader title="Settings" />
      <Section title="Profile" description="How you appear in the app.">
        <div className="grid gap-8">
          <AvatarForm userId={user.id} url={avatar} initials={initials(profile.full_name || user.email || "")} />
          <ProfileForm profile={profile} email={user.email ?? ""} />
        </div>
      </Section>
      <Section title="Focus" description="The areas and hopes you chose when you joined.">
        <FocusForm profile={profile} />
      </Section>
      <Section title="Appearance" description="Applies to every device you use.">
        <ThemeForm initial={profile.theme as Theme} />
      </Section>
      <Section title="Reminders" description="Shown under the bell inside the app. No emails are sent.">
        <NotificationForm initial={parsePrefs(profile.notification_prefs)} />
      </Section>
      <Section title="Password" description={hasPassword ? "Change it here at any time." : "You sign in with Google, so there is no password to change."}>
        {hasPassword ? <ChangePasswordForm /> : null}
      </Section>
      <Section title="Plan" description="Paid plans aren't available yet.">
        <p className="text-sm">
          You&apos;re on the <strong className="capitalize">{subscription.plan}</strong> plan, with every current feature included.
        </p>
      </Section>
      <Section title="Privacy and data" description="Your records are private to your account.">
        <p className="text-muted-foreground mb-5 text-sm">
          Only you can read your boards, photos and journal through this app.{" "}
          <Link href="/privacy" className="text-foreground underline underline-offset-4">
            Read the privacy page
          </Link>
          .
        </p>
        <DataControls />
      </Section>
    </>
  );
}
