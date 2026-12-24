import { createRoot } from "react-dom/client";
import AppLayout from "@/app/(app)/layout";
import BillsPage from "@/app/(app)/bills/page";
import DashboardPage from "@/app/(app)/dashboard/page";
import DeadlinesPage from "@/app/(app)/deadlines/page";
import ExpensesPage from "@/app/(app)/expenses/page";
import ReportsPage from "@/app/(app)/reports/page";
import { Sky } from "@/components/sky";
import { DEFAULT_TIMEZONE, todayIn } from "@/domain/dates";
import "./app.css";
import { answerApiCalls } from "./on-device/api";
import { handleBackButton } from "./on-device/back";
import { getLocale } from "./on-device/i18n";
import { navigate, Router } from "./on-device/router";
import SettingsPage from "./settings-page";

type Page = (props: {
  params: Promise<Record<string, never>>;
  searchParams: Promise<Record<string, string>>;
}) => Promise<React.ReactNode>;

const pages: Record<string, Page> = {
  "/dashboard": DashboardPage,
  "/expenses": ExpensesPage,
  "/reports": ReportsPage,
  "/deadlines": DeadlinesPage,
  "/bills": BillsPage,
  "/settings": SettingsPage,
};

/** The website's pages are plain async functions, so the app can run them itself. */
async function load(path: string, search: URLSearchParams) {
  const page = pages[path] ?? DashboardPage;
  const children = await page({
    params: Promise.resolve({}),
    searchParams: Promise.resolve(Object.fromEntries(search)),
  });
  return AppLayout({ children, params: Promise.resolve({}) });
}

answerApiCalls();
handleBackButton();
if (!pages[location.pathname]) history.replaceState(null, "", "/dashboard");
document.documentElement.lang = getLocale();

// The bars at the top and bottom of the screen belong to Android and follow the theme.
const root = document.documentElement;
const paintSystemBars = () => window.KoreaLife?.setTheme(root.dataset.theme !== "light");
new MutationObserver(paintSystemBars).observe(root, { attributeFilter: ["data-theme"] });
paintSystemBars();

// Opened again on another day: count the days from the new one.
let day = todayIn(DEFAULT_TIMEZONE);
document.addEventListener("visibilitychange", () => {
  const today = todayIn(DEFAULT_TIMEZONE);
  if (document.hidden || today === day) return;
  day = today;
  navigate(location.pathname + location.search, { replace: true, scroll: false });
});

createRoot(document.getElementById("root")!).render(
  <>
    <Sky />
    <Router load={load} getLocale={getLocale} />
  </>,
);
