# Deployment

The app runs at https://vision-board-wine.vercel.app (Vercel, Mumbai) with a Supabase project in the same region. Pushing to GitHub does not deploy; run `npx vercel deploy --prod`.

To set up another copy, use Supabase for the backend and Vercel for the app; any Node.js 22+ host that runs `next start` also works.

## 1. Supabase

1. Create a project at https://supabase.com/dashboard.
2. Apply the migrations:
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push --remote
   ```
   Do not run `supabase config push`: `supabase/config.jsonc` contains local-only values.
3. In **Authentication > URL Configuration**, set the Site URL to your domain and add `https://YOUR_DOMAIN/**` to the redirect URLs.
4. Keep email confirmation on, and set the minimum password length to 8.
5. Configure your own SMTP server. Supabase's built-in email is heavily rate limited and only delivers to members of your Supabase organization, so without SMTP other people can't confirm a signup or reset a password. Until then, add them under **Authentication > Users > Add user** with **Auto Confirm User** on.

Email links must be opened in the browser where the request was made. To support other devices, change the email templates to link to
`{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/onboarding` (for password reset: `type=recovery` and `next=/reset-password`). The callback route already accepts this form.

### Google sign-in (optional)

Create an OAuth client in Google Cloud with the redirect URI `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`, then enable Google under **Authentication > Providers**. The button enables itself once the provider is on.

## 2. Vercel

1. Import the Git repository. The defaults for Next.js are fine.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL` (your `https://` domain), plus the `AI_*` values if you want the assistant.
3. Deploy. Redeploy after changing any `NEXT_PUBLIC_` value.

## 3. Check it

- Sign up with a real address and follow the email.
- Create a board, upload a photo, reload, export a PNG.
- Open `/dashboard` in a private window. It should redirect to login.
- Review **Advisors** in the Supabase dashboard, and set up backups.
