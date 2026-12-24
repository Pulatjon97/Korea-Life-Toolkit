declare global {
  interface Window {
    /** Called by the Back button in MainActivity.java. False means "leave the app". */
    goBack?: () => boolean;
  }
}

/** Back closes what's open, then returns to the screen before, then leaves the app from home. */
export function handleBackButton() {
  window.goBack = () => {
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true });
    const menu = document.querySelector('[role="menu"]');
    if (menu) return menu.dispatchEvent(escape) || true;

    const dialog = [...document.querySelectorAll("dialog[open]")].at(-1);
    if (dialog) {
      dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
      return true;
    }
    if (location.pathname === "/dashboard") return false;
    history.back();
    return true;
  };
}
