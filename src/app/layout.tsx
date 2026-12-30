import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import { APP_NAME, TAGLINE } from "@/lib/constants";
import { getSiteUrl } from "@/lib/env";
import { fontVariables } from "@/lib/fonts";
import "@/styles/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { default: `${APP_NAME} | ${TAGLINE}`, template: `%s | ${APP_NAME}` },
  description:
    "Visualize the life you want. Turn your dreams into goals. Build the habits that move you forward.",
};

export const viewport: Viewport = {
  // Shrink the page when the on-screen keyboard opens, so dialogs stay scrollable above it.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f7f3" },
    { media: "(prefers-color-scheme: dark)", color: "#161715" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
