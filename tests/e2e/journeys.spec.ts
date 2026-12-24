import { expect, type Page, test } from "@playwright/test";

const PASSWORD = "four-quiet-bus-stops";

/** Dates relative to today in Seoul, the timezone every new account starts with. */
function seoulDate(offset = 0) {
  const date = new Date(Date.now() + offset * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(date);
}

async function register(page: Page, name = "Mina") {
  const email = `${crypto.randomUUID()}@test.example`;
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
  return email;
}

const goTo = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();

async function addExpense(page: Page, amount: string, category: string) {
  await page.getByRole("button", { name: "Add expense" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Amount in won").fill(amount);
  await dialog.getByText(category, { exact: true }).click();
  await dialog.getByRole("button", { name: "Add expense" }).click();
  await expect(dialog).toBeHidden();
}

test("the main journey: register, spend, plan, pay", async ({ page }) => {
  await register(page);
  await expect(page.getByRole("heading", { name: "Nothing here yet" })).toBeVisible();

  await addExpense(page, "1550", "Subway");
  await expect(page.getByTestId("transport-total")).toHaveText("₩1,550");
  await addExpense(page, "12,800", "Taxi");
  await expect(page.getByTestId("transport-total")).toHaveText("₩14,350");

  await page.getByRole("button", { name: "Add deadline" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("TOPIK II");
  await dialog.getByLabel("Exam or event date").fill(seoulDate(30));
  await dialog.getByRole("button", { name: "Use topik.go.kr" }).click();
  await dialog.getByRole("button", { name: "Add deadline" }).click();
  await expect(
    page.getByRole("region", { name: "Upcoming deadlines" }).getByText("TOPIK II"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Add bill" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Phone");
  await dialog.getByLabel("Amount in won").fill("38,500");
  await dialog.getByLabel("Due date").fill(seoulDate(3));
  await dialog.getByRole("button", { name: "Add bill" }).click();
  const dueSoon = page.getByRole("region", { name: "Bills due soon" });
  await dueSoon.getByRole("button", { name: "Mark as paid: Phone" }).click();
  await expect(dueSoon.getByText("Nothing due in the next 14 days.")).toBeVisible();

  await goTo(page, "Bills");
  await page.getByRole("link", { name: /^Paid/ }).click();
  await expect(page.getByRole("heading", { name: "Phone" })).toBeVisible();
  await page.getByText("Payment history").click();
  await expect(page.getByText(/^Marked paid on/)).toBeVisible();
});

test("editing, deleting and undoing an expense keep the total right", async ({ page }) => {
  await register(page);
  await goTo(page, "Expenses");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Expenses");
  await addExpense(page, "3000", "Bus");
  const total = page.getByTestId("expenses-total");
  await expect(total).toHaveText("₩3,000");

  await page.getByRole("button", { name: "Edit Bus, ₩3,000" }).click();
  await page.getByRole("dialog").getByLabel("Amount in won").fill("4500");
  await page.getByRole("button", { name: "Save expense" }).click();
  await expect(total).toHaveText("₩4,500");

  await page.getByRole("button", { name: "Delete Bus, ₩4,500" }).click();
  await page.getByRole("button", { name: "Delete expense" }).click();
  await expect(page.getByRole("heading", { name: /^No expenses in/ })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(total).toHaveText("₩4,500");
});

test("signing out locks the app, and signing in opens it again", async ({ page }) => {
  const email = await register(page);
  await goTo(page, "Settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/sign-in/);

  await page.goto("/bills");
  await expect(page).toHaveURL(/sign-in/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(/email and password don’t match/)).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/dashboard/);
});

test("one user can't reach another user's expense by its id", async ({ browser, baseURL }) => {
  const [first, second] = await Promise.all([
    browser.newContext({ baseURL }),
    browser.newContext({ baseURL }),
  ]);
  await register(await first.newPage());
  await register(await second.newPage());
  const created = await first.request.post("/api/expenses", {
    data: { occurredOn: seoulDate(), amountKrw: 5000, category: "TAXI" },
  });
  const { data } = await created.json();
  const url = `/api/expenses/${data.id}`;
  expect((await first.request.get(url)).status()).toBe(200);
  expect((await second.request.get(url)).status()).toBe(404);
  expect((await second.request.delete(url)).status()).toBe(404);
  await Promise.all([first.close(), second.close()]);
});

test("the expense form works with the keyboard alone", async ({ page, isMobile }) => {
  test.skip(isMobile, "Phones have no Tab key");
  await register(page);
  const add = page.getByRole("button", { name: "Add expense" });
  await add.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Amount in won")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(add).toBeFocused();

  await page.keyboard.press("Enter");
  await page.keyboard.type("1550");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("transport-total")).toHaveText("₩1,550");
});

test("no page scrolls sideways, even at 320px", async ({ page }) => {
  await register(page, "Maximiliana-Alexandrina");
  await page.setViewportSize({ width: 320, height: 640 });
  for (const locale of ["en", "ko", "uz", "ru"]) {
    await page.context().addCookies([{ name: "locale", value: locale, url: page.url() }]);
    await expectNoSidewaysScroll(page, locale);
  }
});

async function expectNoSidewaysScroll(page: Page, locale: string) {
  for (const path of ["dashboard", "expenses", "reports", "deadlines", "bills", "settings"]) {
    await page.goto(`/${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${path} in ${locale}`).toBeLessThanOrEqual(0);
  }
}

test("language and theme are remembered", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: /^Language/ }).click();
  await page.getByRole("menuitemradio", { name: "Русский" }).click();
  await expect(page.getByRole("link", { name: "Войти" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");

  await page.getByRole("button", { name: "Дневной режим" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("button", { name: "Ночной режим" })).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(247, 247, 251)");

  // Night is on the left: slide the knob there.
  const box = (await page.getByRole("button", { name: "Ночной режим" }).boundingBox())!;
  await page.mouse.move(box.x + box.width - 14, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 10, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-turning", "dark");
  await expect(page.locator("html")).not.toHaveAttribute("data-turning");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(10, 11, 18)");
});

test("account deletion erases the account", async ({ page }) => {
  const email = await register(page);
  await goTo(page, "Settings");
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Enter your password to confirm").fill(PASSWORD);
  await dialog.getByRole("button", { name: "Delete account" }).click();
  await expect(page.getByRole("link", { name: "Create an account" })).toBeVisible();

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(/don’t match/)).toBeVisible();
});
