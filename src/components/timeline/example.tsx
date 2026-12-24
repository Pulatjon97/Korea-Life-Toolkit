import { addDays, DEFAULT_TIMEZONE, todayIn } from "@/domain/dates";
import type { Stop } from "@/domain/route";
import { getI18n } from "@/i18n/server";
import { Timeline } from "./timeline";

/** The real timeline with made-up dates, for people who haven't signed in. */
export async function ExampleTimeline({ small }: { small?: boolean }) {
  const { m } = await getI18n();
  const today = todayIn(DEFAULT_TIMEZONE);
  const stop = (days: number, type: Stop["type"], title: string): Stop => ({
    key: `${title}-${type}-${days}`,
    date: addDays(today, days),
    type,
    title,
    overdue: days < 0,
  });
  const { phone, maintenance, kiip } = m.home.exampleStops;
  return (
    <Timeline
      small={small}
      autoPlay
      today={today}
      stops={[
        stop(3, "bill", phone),
        stop(9, "registration-opens", "TOPIK II"),
        stop(16, "bill", maintenance),
        stop(23, "registration-closes", "TOPIK II"),
        stop(33, "bill", phone),
        stop(44, "event", kiip),
      ]}
    />
  );
}
