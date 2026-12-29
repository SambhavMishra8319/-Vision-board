import { registerAsset } from "@/features/boards/actions";
import { extensionFor, ImageError, prepareImage } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";

export type UploadedAsset = { path: string; url: string; width: number; height: number };

/** Uploads straight to private storage; RLS checks that the board is ours. */
export async function uploadBoardImage(userId: string, boardId: string, file: File): Promise<UploadedAsset> {
  const image = await prepareImage(file, 2000);
  const path = `${userId}/${boardId}/${crypto.randomUUID()}.${extensionFor(image.mimeType)}`;
  const { error } = await createClient()
    .storage.from("board-assets")
    .upload(path, image.blob, { contentType: image.mimeType, cacheControl: "31536000" });
  if (error) throw new ImageError("The upload failed. Check your connection and try again.");
  const result = await registerAsset({
    boardId,
    path,
    mimeType: image.mimeType,
    size: image.blob.size,
    width: image.width,
    height: image.height,
  });
  if (!result.ok) throw new ImageError(result.error);
  return { ...result.data, width: image.width, height: image.height };
}
