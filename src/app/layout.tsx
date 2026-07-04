import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mentora AI — Your AI Study Companion",
  description:
    "AI-powered study companion that chats, summarizes, quizzes, explains code, builds mind maps, creates flashcards, plans study schedules, tracks streaks, and more — all in your language.",
  icons: {
    icon: '/logo.svg',
  },
  openGraph: {
    title: "Mentora AI — Your AI Study Companion",
    description: "Chat with AI, summarize content, take quizzes, create flashcards, build mind maps, and study smarter with Pomodoro timer and gamification.",
    type: "website",
  },
};

// Disable zoom — maximum-scale=1 + user-scalable=no blocks pinch-zoom on mobile
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

// Client-side script to block Ctrl+scroll zoom on desktop
const BLOCK_ZOOM_SCRIPT = `
  (function(){
    // Block Ctrl/Cmd + scroll zoom
    document.addEventListener('wheel', function(e) {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); }
    }, { passive: false });
    // Block Ctrl/Cmd + +/- zoom
    document.addEventListener('keydown', function(e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '-' || e.key === '=')) {
        e.preventDefault();
      }
    });
    // Block pinch zoom on touchpads
    document.addEventListener('touchstart', function(e) {
      if (e.touches.length > 1) { e.preventDefault(); }
    }, { passive: false });
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BLOCK_ZOOM_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
