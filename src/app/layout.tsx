import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Midlands Tutoring Academy | Maths Tuition That Moves With You",
  description:
    "Midlands Tutoring Academy is a KwaZulu-Natal maths tutoring centre led by Mr. Ashiq. Grade-specific learning materials, teacher uploads, and a network that helps families across South Africa find us.",
  keywords: [
    "Midlands Tutoring Academy",
    "maths tutor KZN",
    "maths tuition South Africa",
    "grade-specific maths resources",
    "Mr Ashiq maths tutor",
    "Pietermaritzburg maths tutor",
    "KZN tutoring",
  ],
  authors: [{ name: "Midlands Tutoring Academy" }],
  icons: {
    icon: "/mta-logo.jpg",
  },
  openGraph: {
    title: "Midlands Tutoring Academy",
    description:
      "Grade-specific maths tutoring for South African families. Log in once, switch between learners, and let our network find you — wherever you are.",
    siteName: "Midlands Tutoring Academy",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Midlands Tutoring Academy",
    description: "Grade-specific maths tutoring for South African families.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen`}
      >
        {children}
        <Toaster />
        <SonnerToaster richColors position="top-right" />
      </body>
    </html>
  );
}
