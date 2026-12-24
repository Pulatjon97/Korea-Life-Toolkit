/** Provided by MainActivity.java. */
type Native = { load(): string | null; save(text: string): boolean; setTheme(dark: boolean): void };
declare global {
  interface Window {
    KoreaLife?: Native;
  }
}

const KEY = "korea-life-toolkit";

/** The app's private file on Android. In a browser, during development, localStorage. */
export const storage = {
  load: () => (window.KoreaLife ? window.KoreaLife.load() : localStorage.getItem(KEY)),
  save(text: string) {
    if (!window.KoreaLife) return localStorage.setItem(KEY, text);
    if (!window.KoreaLife.save(text)) throw new Error("The device could not save the file.");
  },
};
