import type { Metadata, Viewport } from "next";
import { Sky } from "@/components/sky";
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
  return { viewportFit: "cover", themeColor: THEME_COLORS[await getTheme()] };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getI18n();
  return (
    <html lang={locale} data-theme={await getTheme()}>
      <body>
        <Sky />
        <LocaleProvider locale={locale}>
          <ToastProvider>{children}</ToastProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
