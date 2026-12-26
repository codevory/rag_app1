import { z } from "zod";

export const CorridorReportSchema = z.object({
  overall_status: z.enum(["OPEN", "SLOW", "ONE_WAY", "CLOSED", "UNKNOWN"]),

  summary: z
    .string()
    .describe(
      "2-sentence plain-English overview of current corridor conditions.",
    ),

  weather_summary: z
    .string()
    .describe(
      "Brief weather outlook along the corridor (e.g., fog, rain, snow, clear).",
    ),

  advisory_note: z
    .string()
    .describe(
      "Official convoy timing or travel advisory, or 'None reported' if absent.",
    ),
  helplines: z
    .array(z.string())
    .describe("Verified TCU or emergency phone numbers mentioned."),
  source_freshness_mins: z
    .number()
    .int()
    .nullable()
    .describe(
      "Estimated age in minutes of the newest verified report, or null if unknown.",
    ),
  alerts: z.array(
    z.object({
      start_km: z
        .number()
        .describe("Nearest waypoint km_marker where the alert begins."),
      end_km: z
        .number()
        .describe("Nearest waypoint km_marker where the alert ends."),
      severity: z.enum(["INFO", "CAUTION", "WARNING", "CRITICAL"]),
      title: z.string().describe("Short headline (max 8 words)."),
      description: z
        .string()
        .describe("Concise actionable detail for drivers."),
      source_name: z.string().nullable(),
      source_url: z.string().nullable(),
      reported_at: z
        .string()
        .nullable()
        .describe("ISO-8601 timestamp if explicitly stated, otherwise null."),
    }),
  ),
});

export type CorridorReport = z.infer<typeof CorridorReportSchema>;

export type ScoredAlert = CorridorReport["alerts"][number] & {
  confidence_score: number;
};

export type ScoredCorridorAlert = Omit<CorridorReport, "alerts"> & {
  alerts: ScoredAlert[];
  confidence_score: number;
};
