import { NextResponse } from "next/server";
import { getEnvReadiness } from "@/lib/env";
import type { HealthResponse } from "@/types/health";

/**
 * Health check endpoint returning live service status and boolean env readiness.
 */
export async function GET(): Promise<NextResponse<HealthResponse>> {
  const payload: HealthResponse = {
    status: "ok",
    service: "bioscope",
    timestamp: new Date().toISOString(),
    environment: getEnvReadiness(),
  };

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
