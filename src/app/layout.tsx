import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL = "https://etchdesk.vercel.app";
const SITE_TITLE = "etch — Git Commit Message Generator, Diff Viewer & Changelog Tool";
const SITE_DESCRIPTION =
  "Free Git & GitHub commit message generator. Turn plain English or raw git diffs into lint-scored Conventional Commits, Pull Request descriptions, and release changelogs — local-first, zero API key needed, and built as an AI agent skill.";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0f131c" },
    { media: "(prefers-color-scheme: light)", color: "#faf5ec" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | etch",
  },
  description: SITE_DESCRIPTION,
  applicationName: "etch",
  keywords: [
    "etch",
    "etchdesk",
    "git commit message generator",
    "github commit message generator",
    "conventional commits",
    "conventional commits generator",
    "git diff to commit message",
    "commit linter",
    "github pull request description generator",
    "changelog generator",
    "git log to changelog",
    "commit message tool",
    "ai agent skill",
    "llms.txt",
    "mcp server git",
    "developer tools",
  ],
  authors: [{ name: "a7med-Talaat", url: "https://github.com/a7med-Talaat" }],
  creator: "a7med-Talaat",
  publisher: "etch",
  category: "Developer Tools",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "etch",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "etch — Git Commit Message Generator, Diff Viewer & Changelog Tool",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
