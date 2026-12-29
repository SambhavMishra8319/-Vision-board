import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getBoard, signAssets } from "@/features/boards/queries";
import { StudioLoader } from "@/features/studio/components/studio-loader";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Board studio" };

export default async function BoardStudioPage({ params }: PageProps<"/boards/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { user, supabase } = await requireUser();
  const board = await getBoard(supabase, id);
  if (!board) notFound();
  const urls = await signAssets(supabase, [board.canvas]);
  return <StudioLoader key={board.id} board={board} urls={urls} userId={user.id} />;
}
