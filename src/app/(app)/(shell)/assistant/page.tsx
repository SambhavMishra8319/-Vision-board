import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page";
import { Assistant } from "@/features/assistant/assistant";
import { goalOptions } from "@/features/goals/queries";
import { getAiProvider } from "@/lib/ai/provider";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Assistant" };
/** Provider calls can take a while. */
export const maxDuration = 60;

export default async function AssistantPage() {
  const { supabase, profile } = await requireUser();
  return (
    <>
      <PageHeader title="Assistant" description="Optional help turning a hope into a plan." />
      <Assistant configured={getAiProvider() !== null} goals={await goalOptions(supabase)} aspirations={profile.aspirations} />
    </>
  );
}
