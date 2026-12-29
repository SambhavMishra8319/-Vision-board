"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormField } from "@/components/shared/form-field";
import { PageForm } from "@/components/shared/page-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { createClient } from "@/lib/supabase/client";
import { login, requestPasswordReset, setNewPassword, signup } from "./actions";
import {
  type ForgotInput,
  forgotSchema,
  type LoginInput,
  loginSchema,
  type NewPasswordInput,
  newPasswordSchema,
  type SignupInput,
  signupSchema,
} from "./schema";

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="status" className="bg-brand-soft rounded-xl p-6 text-center">
      <MailCheck className="text-brand-ink mx-auto mb-3 size-6" aria-hidden="true" />
      <p className="font-heading font-semibold">{title}</p>
      <p className="text-muted-foreground mt-1.5 text-sm">{children}</p>
    </div>
  );
}

export function GoogleButton({ enabled, next }: { enabled: boolean; next?: string }) {
  const [pending, setPending] = useState(false);
  async function signIn() {
    setPending(true);
    const callback = new URL("/auth/callback", window.location.origin);
    if (next) callback.searchParams.set("next", next);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
    if (error) {
      setPending(false);
      toast.error("Google sign-in could not be started. Please try again.");
    }
  }
  return (
    <div className="mt-6 space-y-2">
      <div className="text-muted-foreground mb-4 flex items-center gap-3 text-xs">
        <span className="bg-border h-px flex-1" /> or <span className="bg-border h-px flex-1" />
      </div>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        disabled={!enabled || pending}
        aria-describedby={enabled ? undefined : "google-note"}
        onClick={signIn}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.200a5.300 5.300 0 0 1-2.300 3.500v2.900h3.700C21.700 18.700 23 15.800 23 12.300Z" />
          <path fill="#34A853" d="M12 23.500c3.100 0 5.700-1 7.600-2.800l-3.700-2.900c-1 .7-2.300 1.100-3.900 1.100-3 0-5.500-2-6.400-4.700H1.800v3A11.500 11.500 0 0 0 12 23.500Z" />
          <path fill="#FBBC05" d="M5.600 14.200a6.900 6.900 0 0 1 0-4.400v-3H1.800a11.500 11.500 0 0 0 0 10.400l3.800-3Z" />
          <path fill="#EA4335" d="M12 5.100c1.700 0 3.200.6 4.400 1.700l3.300-3.300A11.500 11.500 0 0 0 1.800 6.800l3.800 3C6.500 7.100 9 5.100 12 5.100Z" />
        </svg>
        Continue with Google
      </Button>
      {!enabled && (
        <p id="google-note" className="text-muted-foreground text-center text-xs">
          Google sign-in isn&apos;t configured for this site yet. Use your email instead.
        </p>
      )}
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const { pending, run } = useAction();
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;
  return (
    <PageForm onSubmit={form.handleSubmit((v) => run(() => login(v, next)))}>
      <FormField label="Email" error={errors.email?.message}>
        {(p) => <Input type="email" autoComplete="email" {...p} {...form.register("email")} />}
      </FormField>
      <div className="relative">
        <FormField label="Password" error={errors.password?.message}>
          {(p) => <Input type="password" autoComplete="current-password" {...p} {...form.register("password")} />}
        </FormField>
        <Link href="/forgot-password" className="text-brand-ink absolute top-0 right-0 text-sm leading-none hover:underline">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </Button>
    </PageForm>
  );
}

export function SignupForm() {
  const { pending, run } = useAction();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });
  const { errors } = form.formState;
  if (sentTo) {
    return (
      <Notice title="Check your email">
        We sent a confirmation link to {sentTo}. Open it in this browser to finish signing up. Already
        have an account? <Link href="/login" className="underline">Log in</Link> instead.
      </Notice>
    );
  }
  return (
    <PageForm
      onSubmit={form.handleSubmit((v) => run(() => signup(v), { onSuccess: () => setSentTo(v.email) }))}
    >
      <FormField label="Name" error={errors.fullName?.message}>
        {(p) => <Input autoComplete="name" {...p} {...form.register("fullName")} />}
      </FormField>
      <FormField label="Email" error={errors.email?.message}>
        {(p) => <Input type="email" autoComplete="email" {...p} {...form.register("email")} />}
      </FormField>
      <FormField label="Password" hint="At least 8 characters." error={errors.password?.message}>
        {(p) => <Input type="password" autoComplete="new-password" {...p} {...form.register("password")} />}
      </FormField>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </PageForm>
  );
}

export function ForgotPasswordForm() {
  const { pending, run } = useAction();
  const [sent, setSent] = useState(false);
  const form = useForm<ForgotInput>({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });
  if (sent) {
    return (
      <Notice title="Check your email">
        If an account uses that address, a reset link is on its way. Open it in this browser.
      </Notice>
    );
  }
  return (
    <PageForm
      onSubmit={form.handleSubmit((v) => run(() => requestPasswordReset(v), { onSuccess: () => setSent(true) }))}
    >
      <FormField label="Email" error={form.formState.errors.email?.message}>
        {(p) => <Input type="email" autoComplete="email" {...p} {...form.register("email")} />}
      </FormField>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
    </PageForm>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const { pending, run } = useAction();
  const form = useForm<NewPasswordInput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirm: "" },
  });
  const { errors } = form.formState;
  return (
    <PageForm
      onSubmit={form.handleSubmit((v) =>
        run(() => setNewPassword(v), { success: "Password updated.", onSuccess: () => router.push("/dashboard") }),
      )}
    >
      <FormField label="New password" hint="At least 8 characters." error={errors.password?.message}>
        {(p) => <Input type="password" autoComplete="new-password" {...p} {...form.register("password")} />}
      </FormField>
      <FormField label="Confirm new password" error={errors.confirm?.message}>
        {(p) => <Input type="password" autoComplete="new-password" {...p} {...form.register("confirm")} />}
      </FormField>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Saving…" : "Set new password"}
      </Button>
    </PageForm>
  );
}
