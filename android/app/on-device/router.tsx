import {
  Component,
  createContext,
  startTransition,
  Suspense,
  use,
  useContext,
  useEffect,
  useState,
} from "react";
import AppError from "@/app/(app)/error";
import { ToastProvider } from "@/components/ui/toast";
import type { Locale } from "@/i18n/config";
import { LocaleProvider } from "@/i18n/client";

/** Stands in for next/navigation. The address lives in the history, so Back works as usual. */

type Screen = { path: string; search: string; content: Promise<React.ReactNode>; locale: Locale };
type Load = (path: string, search: URLSearchParams) => Promise<React.ReactNode>;

const Current = createContext({ path: "/dashboard", search: "" });

let show: (() => void) | undefined;

export function navigate(href: string, { scroll = true, replace = false } = {}) {
  history[replace ? "replaceState" : "pushState"](null, "", href);
  show?.();
  if (scroll) window.scrollTo(0, 0);
}

const router = {
  push: (href: string) => navigate(href),
  replace: (href: string) => navigate(href, { replace: true }),
  refresh: () => show?.(),
  back: () => history.back(),
};
export const useRouter = () => router;
export const usePathname = () => useContext(Current).path;
export const useSearchParams = () => new URLSearchParams(useContext(Current).search);

/**
 * Shows the screen for the current address. `load` builds it from what is saved, and the screen
 * before it stays until the new one is ready.
 */
export function Router({ load, getLocale }: { load: Load; getLocale: () => Locale }) {
  const [screen, setScreen] = useState(() => read(load, getLocale));

  useEffect(() => {
    show = () => {
      const next = read(load, getLocale);
      document.documentElement.lang = next.locale;
      startTransition(() => setScreen(next));
    };
    window.addEventListener("popstate", show);
    return () => {
      window.removeEventListener("popstate", show!);
      show = undefined;
    };
  }, [load, getLocale]);

  return (
    <LocaleProvider locale={screen.locale}>
      <Current value={screen}>
        <ToastProvider>
          <Boundary screen={screen}>
            <Suspense>
              <Content of={screen.content} />
            </Suspense>
          </Boundary>
        </ToastProvider>
      </Current>
    </LocaleProvider>
  );
}

const Content = ({ of }: { of: Screen["content"] }) => use(of);

function read(load: Load, getLocale: () => Locale): Screen {
  const { pathname: path, search } = location;
  return { path, search, content: load(path, new URLSearchParams(search)), locale: getLocale() };
}

class Boundary extends Component<
  { screen: Screen; children: React.ReactNode },
  { error?: unknown }
> {
  state: { error?: unknown } = {};
  static getDerivedStateFromError = (error: unknown) => ({ error });
  componentDidUpdate(before: { screen: Screen }) {
    // Going somewhere else, or trying again, starts afresh.
    if (before.screen !== this.props.screen && this.state.error !== undefined) {
      this.setState({ error: undefined });
    }
  }
  render() {
    if (this.state.error === undefined) return this.props.children;
    return <AppError error={this.state.error} retry={router.refresh} />;
  }
}
