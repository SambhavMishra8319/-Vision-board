import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/features/auth/components";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Reset your password</h1>
      <p className="text-muted-foreground mt-2 mb-8">We&apos;ll email you a link to choose a new one.</p>
      <ForgotPasswordForm />
      <Link href="/login" className="text-muted-foreground mt-8 text-center text-sm hover:underline">
        Back to log in
      </Link>
    </>
  );
}
