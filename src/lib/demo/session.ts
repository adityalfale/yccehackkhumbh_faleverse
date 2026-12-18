import { z } from "zod";
import { SELF_REGISTER_ROLES } from "@/types/auth";

export const DEMO_SESSION_COOKIE = "bioscope_demo_session";

export const demoLoginSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  email: z.string().trim().email("Enter a syntactically valid email address."),
  role: z.enum(SELF_REGISTER_ROLES, {
    error: "Demo mode supports Researcher or Public Health Analyst only.",
  }),
});

export type DemoLoginInput = z.infer<typeof demoLoginSchema>;

export const demoSessionSchema = z.object({
  sessionId: z
    .string()
    .regex(/^demo-[a-zA-Z0-9-]+$/, "Invalid demo session identifier."),
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  role: z.enum(SELF_REGISTER_ROLES),
  createdAt: z.string().datetime(),
});

export type DemoSession = z.infer<typeof demoSessionSchema>;

/**
 * Safely parses and validates a serialized demo session cookie value.
 * Never allows administrator privileges or malformed identifiers.
 */
export function parseDemoSessionCookie(
  rawValue: string | undefined | null,
): DemoSession | null {
  if (!rawValue) {
    return null;
  }

  try {
    const decoded = decodeURIComponent(rawValue);
    const parsedJson = JSON.parse(decoded);
    const result = demoSessionSchema.safeParse(parsedJson);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function serializeDemoSessionCookie(session: DemoSession): string {
  return encodeURIComponent(JSON.stringify(session));
}
