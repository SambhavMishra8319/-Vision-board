import { redirect } from "next/navigation";
import { Logo } from "@/components/shared/logo";
import { MobileNav, NavLinks, RemindersMenu, UserMenu } from "@/features/app-shell/nav";
import { getReminders } from "@/features/app-shell/reminders";
import { ThemeSync } from "@/components/shared/theme-sync";
import { avatarUrl } from "@/features/settings/avatar";
import { requireUser } from "@/lib/auth";

export default async function ShellLayout({ children }: { children: React.ReactNode }) {
  const { user, supabase, profile } = await requireUser();
  if (!profile.onboarded_at) redirect("/onboarding");
  const [reminders, avatar] = await Promise.all([
    getReminders(supabase, profile),
    avatarUrl(supabase, profile.avatar_path),
  ]);

  return (
    <div className="lg:grid lg:grid-cols-[15.5rem_1fr]">
      <ThemeSync theme={profile.theme} />
      <a href="#main" className="bg-card sr-only z-50 rounded-lg p-3 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-8 overflow-y-auto border-r px-4 py-6 lg:flex">
        <Logo href="/dashboard" className="px-2" />
        <NavLinks />
      </aside>
      <div className="min-w-0">
        <header className="bg-background/85 sticky top-0 z-30 flex h-16 items-center gap-1 px-4 backdrop-blur-md sm:px-8">
          <MobileNav />
          <Logo href="/dashboard" className="lg:hidden" />
          <div className="ml-auto flex items-center gap-1">
            <RemindersMenu reminders={reminders} />
            <UserMenu name={profile.full_name} email={user.email ?? ""} avatarUrl={avatar} />
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 pt-6 pb-20 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
