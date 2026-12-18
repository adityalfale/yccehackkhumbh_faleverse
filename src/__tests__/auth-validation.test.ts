import { describe, expect, it } from "vitest";
import {
  adminRoleUpdateSchema,
  forgotPasswordSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  resetPasswordSchema,
  sanitizeRedirectPath,
} from "@/lib/auth/validation";

describe("auth validation schemas", () => {
  it("validates login credentials", () => {
    expect(
      loginSchema.safeParse({
        email: "researcher@bioscope.org",
        password: "Password123",
      }).success,
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "invalid-email",
        password: "",
      }).success,
    ).toBe(false);
  });

  it("allows researcher and public_health_analyst self-registration and blocks administrator", () => {
    const validResearcher = registerSchema.safeParse({
      fullName: "Dr. Meera Kulkarni",
      organization: "BioScope Lab",
      email: "meera@bioscope.org",
      role: "researcher",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(validResearcher.success).toBe(true);

    const validAnalyst = registerSchema.safeParse({
      fullName: "Rohan Deshmukh",
      organization: "",
      email: "rohan@health.gov",
      role: "public_health_analyst",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(validAnalyst.success).toBe(true);

    const selfEscalateAdmin = registerSchema.safeParse({
      fullName: "Attacker",
      organization: "",
      email: "attacker@example.com",
      role: "administrator",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(selfEscalateAdmin.success).toBe(false);
  });

  it("enforces password complexity and confirmation match", () => {
    expect(
      registerSchema.safeParse({
        fullName: "Test User",
        email: "test@example.com",
        role: "researcher",
        password: "weak",
        confirmPassword: "weak",
      }).success,
    ).toBe(false);

    expect(
      resetPasswordSchema.safeParse({
        password: "Password123",
        confirmPassword: "DifferentPassword123",
      }).success,
    ).toBe(false);

    expect(
      forgotPasswordSchema.safeParse({ email: "user@example.com" }).success,
    ).toBe(true);
  });

  it("validates profile updates and admin role updates", () => {
    const profileResult = profileUpdateSchema.safeParse({
      fullName: "Dr. Meera Kulkarni",
      organization: "YCCE BioLab",
      theme: "dark",
      reducedMotion: true,
      defaultExportFormat: "csv",
      emailNotifications: false,
    });
    expect(profileResult.success).toBe(true);

    const adminResult = adminRoleUpdateSchema.safeParse({
      targetUserId: "550e8400-e29b-41d4-a716-446655440000",
      role: "public_health_analyst",
      isActive: true,
    });
    expect(adminResult.success).toBe(true);
  });

  it("sanitizes redirect paths against open redirects", () => {
    expect(sanitizeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/profile?tab=prefs")).toBe("/profile?tab=prefs");
    expect(sanitizeRedirectPath("//evil.example.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("https://evil.example.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.example.com")).toBe("/dashboard");
    expect(sanitizeRedirectPath(undefined)).toBe("/dashboard");
  });
});
