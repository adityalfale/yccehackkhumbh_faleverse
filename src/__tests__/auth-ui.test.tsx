import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";

describe("auth forms UI", () => {
  afterEach(() => {
    cleanup();
  });

  it("disables login submission when Supabase is not configured", () => {
    render(
      <LoginForm
        supabaseConfigured={false}
        redirectTo="/dashboard"
        noticeMessage="Configure Supabase first."
        noticeKind="info"
      />,
    );

    const submitButton = screen.getByRole("button", {
      name: /Sign in to BioScope/i,
    }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
    expect(screen.getByText("Configure Supabase first.")).toBeDefined();
  });

  it("exposes only Researcher and Public Health Analyst roles on registration", () => {
    render(<RegisterForm supabaseConfigured />);

    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    const values = radios.map((radio) => radio.value);

    expect(values).toEqual(["researcher", "public_health_analyst"]);
    expect(values).not.toContain("administrator");
  });
});
