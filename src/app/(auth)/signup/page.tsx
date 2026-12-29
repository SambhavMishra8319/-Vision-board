import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton, SignupForm } from "@/features/auth/components";
import { isGoogleEnabled } from "@/features/auth/google";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignupPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Start your vision board</h1>
      <p className="text-muted-foreground mt-2 mb-8">Free to use. No card needed.</p>
      <SignupForm />
      <GoogleButton enabled={await isGoogleEnabled()} next="/onboarding" />
      <p className="text-muted-foreground mt-8 text-center text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-foreground font-medium underline underline-offset-4">
          Log in
        </Link>
      </p>
    </>
  );
}
