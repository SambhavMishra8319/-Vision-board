import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ResetPasswordForm } from "@/features/auth/components";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  const user = await getUser();
  return (
    <>
      <h1 className="text-3xl font-semibold">Choose a new password</h1>
      {user ? (
        <>
          <p className="text-muted-foreground mt-2 mb-8">For {user.email}</p>
          <ResetPasswordForm />
        </>
      ) : (
        <>
          <p className="text-muted-foreground mt-2 mb-8">
            This page opens from the link in your reset email. Request a new link to continue.
          </p>
          <Button asChild size="lg">
            <Link href="/forgot-password">Request a reset link</Link>
          </Button>
        </>
      )}
    </>
  );
}
