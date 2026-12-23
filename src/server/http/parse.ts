import type { z } from "zod";
import { fieldErrors } from "@/domain/schemas";
import { HttpError } from "./errors";

/** Validates a value, or throws a 400 that names each bad field. */
export function parse<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new HttpError(400, "INVALID_INPUT", "checkFields", fieldErrors(result.error));
}
