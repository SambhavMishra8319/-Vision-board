import type { Metadata } from "next";
import { Logo } from "@/components/shared/logo";
import { Onboarding } from "@/features/onboarding/onboarding";
import type { Theme } from "@/features/settings/schema";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const { profile } = await requireUser();
  return (
    <div className="flex min-h-dvh flex-col px-5 py-8 sm:px-10">
      <Logo />
      <main className="flex flex-1 flex-col justify-center py-12">
        <Onboarding
          initial={{
            full_name: profile.full_name,
            bio: profile.bio,
            timezone: profile.timezone,
            life_categories: profile.life_categories,
            aspirations: profile.aspirations,
            theme: profile.theme as Theme,
          }}
        />
      </main>
    </div>
  );
}
