import { Caveat, Fraunces, Inter, Manrope } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });
// Studio fonts: loaded on demand rather than preloaded on every page.
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  preload: false,
});
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", preload: false });

export const fontVariables = [inter, manrope, fraunces, caveat].map((f) => f.variable).join(" ");
