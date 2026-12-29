import { Logo } from "@/components/shared/logo";
import { BoardPreview } from "@/features/studio/components/board-preview";
import { getTemplate } from "@/features/studio/lib/templates";
import { getSupabaseConfig } from "@/lib/env";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          {!getSupabaseConfig() && (
            <p role="alert" className="border-warning text-warning mb-6 rounded-xl border p-4 text-sm">
              Accounts aren&apos;t available yet: this deployment has no Supabase project configured.
            </p>
          )}
          {children}
        </div>
      </main>
      <aside className="bg-brand-soft hidden flex-col justify-center overflow-hidden p-14 lg:flex" aria-hidden="true">
        <BoardPreview doc={getTemplate("dream-life")!.canvas} className="w-[125%] rounded-2xl shadow-2xl" />
        <p className="mt-10 max-w-md font-serif text-3xl leading-snug">
          See it clearly. Then take one small step towards it, every day.
        </p>
      </aside>
    </div>
  );
}
