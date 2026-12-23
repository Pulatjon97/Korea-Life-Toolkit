import type { Metadata, Viewport } from "next";
import { ToastProvider } from "@/components/ui/toast";
import { LocaleProvider } from "@/i18n/client";
import { THEME_COLORS } from "@/i18n/config";
import { getI18n, getTheme } from "@/i18n/server";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return {
    title: { default: "Korea Life Toolkit", template: "%s | Korea Life Toolkit" },
    description: m.meta.description,
  };
}

export async function generateViewport(): Promise<Viewport> {
  const theme = await getTheme();
  return {
    viewportFit: "cover",
    themeColor: theme
      ? THEME_COLORS[theme]
      : [
          { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
          { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
        ],
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getI18n();
  return (
    <html lang={locale} data-theme={await getTheme()}>
      <body>
        <LocaleProvider locale={locale}>
          <ToastProvider>{children}</ToastProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
