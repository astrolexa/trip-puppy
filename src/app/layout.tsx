import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TripPuppy - 2026 荷蘭芬蘭冬日之旅",
  description: "2026/12 荷蘭 4 天 + 芬蘭 11 天的旅遊規劃網站，由 vada & fang 共同編輯與維護。",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Dark aurora theme is the default; the page swaps the class after reading the saved preference.
    <html lang="zh-TW" className="dark-theme theme-aurora" suppressHydrationWarning>
      <body>
        {children}
      </body>
    </html>
  );
}
