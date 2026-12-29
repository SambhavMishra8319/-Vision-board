"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { ChipGroup } from "@/components/shared/chips";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormField } from "@/components/shared/form-field";
import { PageForm } from "@/components/shared/page-form";
import { ThemePicker } from "@/components/shared/theme-picker";
import { TimezoneSelect } from "@/components/shared/timezone-select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { changePassword } from "@/features/auth/actions";
import { type ChangePasswordInput, changePasswordSchema } from "@/features/auth/schema";
import { clearAllDrafts } from "@/features/studio/lib/draft";
import { useAction } from "@/hooks/use-action";
import { ASPIRATIONS, CATEGORIES, type NotificationPrefs } from "@/lib/constants";
import { extensionFor, IMAGE_ACCEPT, ImageError, prepareImage } from "@/lib/image";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types";
import { deleteAccount, setAvatar, updateFocus, updateNotifications, updateProfile, updateTheme } from "./actions";
import { type ProfileInput, profileSchema, type Theme } from "./schema";

export function AvatarForm({ userId, url, initials }: { userId: string; url: string | null; initials: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { pending, run } = useAction();
  const busy = uploading || pending;

  async function upload(file: File) {
    setUploading(true);
    try {
      const image = await prepareImage(file, 512);
      const path = `${userId}/${crypto.randomUUID()}.${extensionFor(image.mimeType)}`;
      const { error } = await createClient().storage.from("avatars").upload(path, image.blob, { contentType: image.mimeType });
      if (error) throw new ImageError("The upload failed. Check your connection and try again.");
      await run(() => setAvatar({ path }), { success: "Photo updated." });
    } catch (error) {
      toast.error(error instanceof ImageError ? error.message : "The upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex items-center gap-5">
      <Avatar className="size-20">
        {url && <AvatarImage src={url} alt="Your profile photo" />}
        <AvatarFallback className="bg-brand-soft text-brand-ink text-2xl font-semibold">{initials}</AvatarFallback>
      </Avatar>
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept={IMAGE_ACCEPT}
          aria-label="Profile photo"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void upload(file);
          }}
        />
        <Button variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
          <Upload /> {uploading ? "Uploading…" : "Upload photo"}
        </Button>
        {url && (
          <Button variant="ghost" size="sm" disabled={busy} onClick={() => void run(() => setAvatar({ path: null }), { success: "Photo removed." })}>
            Remove
          </Button>
        )}
      </div>
    </div>
  );
}

export function ProfileForm({ profile, email }: { profile: Profile; email: string }) {
  const { pending, run } = useAction();
  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { full_name: profile.full_name, bio: profile.bio, timezone: profile.timezone },
  });
  const { errors } = form.formState;
  return (
    <PageForm onSubmit={form.handleSubmit((v) => run(() => updateProfile(v), { success: "Profile saved." }))}>
      <FormField label="Name" error={errors.full_name?.message}>
        {(p) => <Input autoComplete="name" {...p} {...form.register("full_name")} />}
      </FormField>
      <FormField label="Email">{(p) => <Input {...p} value={email} readOnly className="text-muted-foreground" />}</FormField>
      <FormField label="About you" error={errors.bio?.message}>
        {(p) => <Textarea {...p} rows={2} {...form.register("bio")} />}
      </FormField>
      <FormField label="Timezone" hint="Decides when your day starts for habits and tasks." error={errors.timezone?.message}>
        {(p) => (
          <Controller
            control={form.control}
            name="timezone"
            render={({ field }) => <TimezoneSelect {...p} value={field.value} onChange={field.onChange} />}
          />
        )}
      </FormField>
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </PageForm>
  );
}

export function FocusForm({ profile }: { profile: Profile }) {
  const { pending, run } = useAction();
  const [categories, setCategories] = useState(profile.life_categories);
  const [aspirations, setAspirations] = useState(profile.aspirations);
  return (
    <div className="grid gap-6">
      <div>
        <p className="mb-3 text-sm font-medium">Life areas</p>
        <ChipGroup label="Life areas" options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))} value={categories} onChange={setCategories} />
      </div>
      <div>
        <p className="mb-3 text-sm font-medium">Aspirations</p>
        <ChipGroup label="Aspirations" options={ASPIRATIONS.map((a) => ({ value: a, label: a }))} value={aspirations} onChange={setAspirations} />
      </div>
      <Button
        className="justify-self-start"
        disabled={pending}
        onClick={() => void run(() => updateFocus({ life_categories: categories, aspirations }), { success: "Focus saved." })}
      >
        {pending ? "Saving…" : "Save focus"}
      </Button>
    </div>
  );
}

export function ThemeForm({ initial }: { initial: Theme }) {
  const { setTheme } = useTheme();
  const { run } = useAction();
  const [value, setValue] = useState(initial);
  return (
    <ThemePicker
      value={value}
      onChange={(theme) => {
        setValue(theme);
        setTheme(theme);
        void run(() => updateTheme({ theme }));
      }}
    />
  );
}

export function NotificationForm({ initial }: { initial: NotificationPrefs }) {
  const { pending, run } = useAction();
  const [prefs, setPrefs] = useState(initial);
  const rows: { key: keyof NotificationPrefs; label: string; hint: string }[] = [
    { key: "tasks", label: "Tasks", hint: "Overdue and due today" },
    { key: "habits", label: "Habits", hint: "Not checked in yet today" },
    { key: "goals", label: "Goals", hint: "Target date within a week, or passed" },
  ];
  return (
    <div className="divide-y">
      {rows.map(({ key, label, hint }) => (
        <div key={key} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
          <div>
            <Label htmlFor={`n-${key}`}>{label}</Label>
            <p className="text-muted-foreground mt-1 text-sm">{hint}</p>
          </div>
          <Switch
            id={`n-${key}`}
            checked={prefs[key]}
            disabled={pending}
            onCheckedChange={(on) => {
              const next = { ...prefs, [key]: on };
              setPrefs(next);
              void run(() => updateNotifications(next), { success: "Reminders updated.", onError: () => setPrefs(prefs) });
            }}
          />
        </div>
      ))}
    </div>
  );
}

export function ChangePasswordForm() {
  const { pending, run } = useAction();
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: "", password: "", confirm: "" },
  });
  const { errors } = form.formState;
  return (
    <PageForm
      onSubmit={form.handleSubmit((v) => run(() => changePassword(v), { success: "Password changed.", onSuccess: () => form.reset() }))}
    >
      <FormField label="Current password" error={errors.current?.message}>
        {(p) => <Input type="password" autoComplete="current-password" {...p} {...form.register("current")} />}
      </FormField>
      <FormField label="New password" hint="At least 8 characters." error={errors.password?.message}>
        {(p) => <Input type="password" autoComplete="new-password" {...p} {...form.register("password")} />}
      </FormField>
      <FormField label="Confirm new password" error={errors.confirm?.message}>
        {(p) => <Input type="password" autoComplete="new-password" {...p} {...form.register("confirm")} />}
      </FormField>
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : "Change password"}
      </Button>
    </PageForm>
  );
}

export function DataControls() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { run } = useAction();
  return (
    <div className="flex flex-wrap gap-3">
      <Button asChild variant="outline">
        <a href="/api/export" download>
          <Download /> Download my data
        </a>
      </Button>
      <ConfirmDialog
        trigger={
          <Button variant="destructive">
            <Trash2 /> Delete account
          </Button>
        }
        title="Delete your account?"
        description="This permanently removes your profile, boards, photos, goals, habits, tasks and journal. It can't be undone. Download your data first if you want a copy."
        confirmLabel="Delete my account"
        typeToConfirm="DELETE"
        onConfirm={() =>
          run(() => deleteAccount({ confirm: "DELETE" }), {
            onSuccess: () => {
              clearAllDrafts();
              queryClient.clear();
              router.replace("/");
            },
          })
        }
      />
    </div>
  );
}
