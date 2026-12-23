import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { BillRow } from "@/components/bills/bill-row";
import { niceCeiling } from "@/components/dashboard/trend-chart";
import { DeadlineCard } from "@/components/deadlines/deadline-card";
import { ExpenseForm } from "@/components/expenses/expense-form";
import { Preferences } from "@/components/preferences";
import { Timeline } from "@/components/timeline/timeline";
import { ToastProvider } from "@/components/ui/toast";
import { LocaleProvider } from "@/i18n/client";
import { router } from "./setup";

const today = "2026-12-24";

function mockApi(status: number, body: unknown) {
  const fetch = vi.fn((...request: [path: string, init: RequestInit]) => {
    void request;
    return Promise.resolve(Response.json(body, { status }));
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
const sentBody = (fetch: ReturnType<typeof mockApi>) =>
  JSON.parse(fetch.mock.calls[0][1].body as string);

describe("expense form", () => {
  const setup = () => {
    const onDone = vi.fn();
    render(<ExpenseForm today={today} onDone={onDone} />);
    return { onDone, user: userEvent.setup() };
  };

  test("explains a missing amount, moves focus to it, and sends nothing", async () => {
    const fetch = mockApi(201, { data: {} });
    const { user, onDone } = setup();
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    const amount = screen.getByLabelText("Amount in won");
    expect(amount).toHaveAccessibleDescription(/Enter an amount in won/);
    await waitFor(() => expect(amount).toHaveFocus());
    expect(fetch).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  test("sends whole won from an amount typed with a comma", async () => {
    const fetch = mockApi(201, { data: {} });
    const { user, onDone } = setup();
    await user.type(screen.getByLabelText("Amount in won"), "12,500");
    await user.click(screen.getByRole("radio", { name: /Taxi/ }));
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(sentBody(fetch)).toEqual({
      amountKrw: 12500,
      occurredOn: today,
      category: "TAXI",
      memo: null,
    });
    expect(router.refresh).toHaveBeenCalled();
  });

  test("keeps what was typed when the server fails", async () => {
    mockApi(500, { error: { message: "Something went wrong on our side. Try again." } });
    const { user, onDone } = setup();
    await user.type(screen.getByLabelText("Amount in won"), "1550");
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    expect(await screen.findByText(/went wrong on our side/)).toBeVisible();
    expect(screen.getByLabelText("Amount in won")).toHaveValue("1,550");
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe("bill row", () => {
  const bill = {
    id: "b1",
    title: "Internet",
    amountKrw: 33000,
    dueDate: "2026-12-22",
    status: "OVERDUE" as const,
    remindOn: null,
    paidAt: null,
    history: [],
  };

  test("says it's overdue in words and offers an undo after paying", async () => {
    const fetch = mockApi(200, { data: {} });
    render(
      <ToastProvider>
        <ul>
          <BillRow bill={bill} today={today} timezone="Asia/Seoul" />
        </ul>
      </ToastProvider>,
    );
    expect(screen.getByText("Overdue")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Mark as paid: Internet" }));
    expect(await screen.findByText("Internet marked as paid")).toBeVisible();
    expect(sentBody(fetch)).toEqual({ status: "PAID" });

    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    expect(JSON.parse(fetch.mock.calls[1][1].body as string)).toEqual({ status: "UPCOMING" });
  });
});

describe("deadline card", () => {
  const deadline = {
    id: "d1",
    title: "TOPIK II",
    kind: "TOPIK" as const,
    eventDate: "2027-01-20",
    registrationStart: "2026-12-20",
    registrationEnd: "2026-12-28",
    officialUrl: "https://www.topik.go.kr",
    verifiedOn: "2026-12-21",
    notes: null,
    remindOn: null,
  };

  test("shows the countdown, the open registration window and when it was checked", () => {
    render(<DeadlineCard deadline={deadline} today={today} />);
    expect(screen.getByText("D-27")).toBeVisible();
    expect(screen.getByText(/Registration is open until Mon 28 Dec 2026, in 4 days/)).toBeVisible();
    expect(screen.getByText(/last checked these dates on Mon 21 Dec 2026/)).toBeVisible();
    expect(screen.getByRole("link", { name: /topik.go.kr/ })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });

  test("works with no event date", () => {
    render(<DeadlineCard deadline={{ ...deadline, eventDate: null }} today={today} />);
    expect(screen.getByText("No date yet")).toBeVisible();
  });
});

test("the timeline puts overdue stops before today", () => {
  const stop = { type: "bill" as const, overdue: false };
  render(
    <Timeline
      today={today}
      stops={[
        { ...stop, key: "1", title: "Internet", date: "2026-12-22", overdue: true },
        { ...stop, key: "2", title: "Gas", date: "2026-12-27" },
      ]}
    />,
  );
  const items = screen.getAllByRole("listitem");
  expect(items[0]).toHaveTextContent("Internet");
  expect(items[1]).toHaveAttribute("aria-current", "date");
  expect(items[2]).toHaveTextContent("Gas");
});

test("the timeline shows the day that was chosen, and steps between days", async () => {
  const stop = { type: "bill" as const, overdue: false };
  render(
    <Timeline
      today={today}
      stops={[
        { ...stop, key: "1", title: "Phone", date: "2026-12-27" },
        { ...stop, key: "2", title: "Gas", date: "2027-01-05" },
      ]}
    />,
  );
  const pressed = () => screen.getByRole("button", { pressed: true });
  expect(pressed()).toHaveTextContent("Phone");
  await userEvent.click(screen.getByRole("button", { name: /Gas/ }));
  expect(pressed()).toHaveTextContent("Gas");
  expect(screen.getByRole("button", { name: "Next date" })).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "Previous date" }));
  expect(pressed()).toHaveTextContent("Phone");
});

test("the empty timeline is just today", () => {
  render(<Timeline today={today} stops={[]} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
});

test.each([
  [0, 10_000],
  [100_000, 100_000],
  [106_400, 200_000],
  [230_000, 250_000],
  [900_000, 1_000_000],
])("the chart axis for %i ends at %i", (value, expected) =>
  expect(niceCeiling(value)).toBe(expected),
);

describe("language and theme", () => {
  test("a form and its errors follow the language, even after they're on screen", async () => {
    const form = <ExpenseForm today={today} onDone={vi.fn()} />;
    const { rerender } = render(<LocaleProvider locale="uz">{form}</LocaleProvider>);
    await userEvent.click(screen.getByRole("button", { name: "Xarajat qoʻshish" }));
    expect(screen.getByText(/Summani vonda kiriting/)).toBeVisible();
    rerender(<LocaleProvider locale="ko">{form}</LocaleProvider>);
    expect(screen.getByText(/금액을 원 단위로 입력하세요/)).toBeVisible();
  });

  test("the language menu works with the keyboard, saves the choice and reloads the text", async () => {
    render(<Preferences />);
    const user = userEvent.setup();
    const button = screen.getByRole("button", { name: "Language: English" });
    await user.click(button);
    expect(screen.getByRole("menuitemradio", { name: "English" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(button).toHaveFocus();

    await user.keyboard("{Enter}{ArrowUp}{Enter}");
    expect(document.cookie).toContain("locale=ru");
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
  });

  test("the theme button switches back and forth and remembers", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true })); // The device is dark.
    render(<Preferences />);
    const button = screen.getByRole("button", { name: /mode/ });
    await userEvent.click(button);
    expect(document.documentElement.dataset.theme).toBe("light");
    await userEvent.click(button);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.cookie).toContain("theme=dark");
    delete document.documentElement.dataset.theme;
  });
});
