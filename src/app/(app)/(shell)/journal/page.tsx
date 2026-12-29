import type { Metadata } from "next";
import { Journal } from "@/features/journal/journal";
import { requireUser } from "@/lib/auth";
import { todayIn } from "@/lib/dates";

export const metadata: Metadata = { title: "Journal" };

export default async function JournalPage() {
  const { profile } = await requireUser();
  return <Journal today={todayIn(profile.timezone)} />;
}
