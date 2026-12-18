import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.literal("bioscope"),
  timestamp: z.string().datetime(),
  environment: z.object({
    supabaseConfigured: z.boolean(),
    appUrlConfigured: z.boolean(),
  }),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
