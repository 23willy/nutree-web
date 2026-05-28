import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import {ThemeProvider} from "next-themes";
import {Toaster} from "@/components/ui/sonner";
import {AppProviders} from "@/app/providers";
import { SettingsView } from "@/settings/views/SettingsView";
import React from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "nutree.life - your personal nutrition companion",
  description: "Mindful nutrition made easy, quick, and planable.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased flex flex-col min-h-screen`}>
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
        >
            <AppProviders>
                <main className="flex-1">
                    {children}
                </main>
                <SettingsView />
            </AppProviders>
            <Toaster position="bottom-right" richColors />

        </ThemeProvider>
        </body>
        </html>
    );
}