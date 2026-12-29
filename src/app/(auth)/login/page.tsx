import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton, LoginForm } from "@/features/auth/components";
import { isGoogleEnabled } from "@/features/auth/google";
import { safeNextPath } from "@/lib/routes";
import { param } from "@/lib/search-params";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNextPath(param(params, "next"));
  return (
    <>
      <h1 className="text-3xl font-semibold">Welcome back</h1>
      <p className="text-muted-foreground mt-2 mb-8">Pick up where you left off.</p>
      {param(params, "error") === "link" && (
        <p role="alert" className="text-destructive mb-6 text-sm">
          That link has expired or was already used. Log in, or request a new one.
        </p>
      )}
      <LoginForm next={next} />
      <GoogleButton enabled={await isGoogleEnabled()} next={next} />
      <p className="text-muted-foreground mt-8 text-center text-sm">
        New here?{" "}
        <Link href="/signup" className="text-foreground font-medium underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </>
  );
}
