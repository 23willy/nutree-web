import React from "react";

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";

import { Toaster } from "@/components/ui/sonner";

import { AppProviders } from "@/app/providers";

import { SettingsView } from "@/core/settings/views/SettingsView";

import { STORAGE_KEYS } from "@/lib/storageKeys";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: "nutree - %s",
    default: "nutree",
  },
  description: "Mindful nutrition made easy.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
        <body className="antialiased flex flex-col min-h-screen">
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            storageKey={STORAGE_KEYS.theme}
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