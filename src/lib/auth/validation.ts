import { z } from "zod";
import { SELF_REGISTER_ROLES, USER_ROLES } from "@/types/auth";

const passwordRules = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password must be 128 characters or fewer.")
  .regex(/[A-Za-z]/, "Password must include at least one letter.")
  .regex(/[0-9]/, "Password must include at least one number.");

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120, "Full name must be 120 characters or fewer."),
    organization: z
      .string()
      .trim()
      .max(160, "Organization must be 160 characters or fewer.")
      .optional()
      .default(""),
    email: z.string().trim().email("Enter a valid email address."),
    role: z.enum(SELF_REGISTER_ROLES, {
      error:
        "Self-registration supports Researcher or Public Health Analyst only.",
    }),
    password: passwordRules,
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordRules,
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  organization: z
    .string()
    .trim()
    .max(160, "Organization must be 160 characters or fewer.")
    .optional()
    .default(""),
  theme: z.enum(["dark", "system"]),
  reducedMotion: z.boolean(),
  defaultExportFormat: z.enum(["json", "csv"]),
  emailNotifications: z.boolean(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const adminRoleUpdateSchema = z.object({
  targetUserId: z.string().uuid("Invalid target user identifier."),
  role: z.enum(USER_ROLES),
  isActive: z.boolean(),
});

export type AdminRoleUpdateInput = z.infer<typeof adminRoleUpdateSchema>;

/**
 * Sanitizes a post-authentication redirect path to prevent open redirects.
 */
export function sanitizeRedirectPath(
  rawPath: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!rawPath) {
    return fallback;
  }

  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("://")
  ) {
    return fallback;
  }

  return trimmed;
}
