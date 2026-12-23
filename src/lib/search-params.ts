import type { z } from "zod";

type Raw = Record<string, string | string[] | undefined>;

/**
 * Reads a page's filters from the URL. A hand-edited or outdated link shouldn't break the page, so
 * invalid values are dropped and the rest are kept.
 */
export function readFilters<T extends z.ZodObject>(schema: T, raw: Raw): z.output<T> {
  const flat = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  const result = schema.safeParse(flat);
  if (result.success) return result.data;
  for (const issue of result.error.issues) delete flat[String(issue.path[0])];
  return schema.parse(flat);
}
