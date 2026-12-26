import { GoogleGenAI } from "@google/genai";
import type { ScoredCorridorAlert } from "../types/schema/routes.schema.js";
import { CorridorReportSchema } from "../types/schema/routes.schema.js";
import z from "zod";
import {
  computeAlertConfidence,
  computeSnapshotConfidence,
  extractGroundingChunks,
  verifyAlertSource,
} from "./confidenceScorer.js";
import { SYSTEM_INSTRUCTION } from "./instructions.js";

const ai = new GoogleGenAI({
  vertexai: true,
  project: process.env.GOOGLE_CLOUD_PROJECT,
  location: "global",
});

interface WaypointRef {
  name: string;
  km_marker: number;
}

export async function fetchCorridorStatusFromAI(
  corridorName: string,
  waypoints: WaypointRef[],
  nowIso: string = new Date().toISOString(),
): Promise<ScoredCorridorAlert> {
  const waypointMap = waypoints
    .map((w) => `- ${w.name}: ${w.km_marker} km`)
    .join("\n");

  const userPrompt = `
  Current time (UTC): ${nowIso}
  Corridor: ${corridorName}
  Waypoint km_marker reference (use these exact values for start_km and end_km): ${waypointMap}

Task: Search for the latest official traffic advisory, road conditions, hazards, and weather affecting this corridor today.`.trim();

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: userPrompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.1,
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(CorridorReportSchema),
    },
  });

  if (!response.text) {
    throw new Error("Empty response from Gemini API");
  }

  const verifiedChunks = extractGroundingChunks(response);
  const parsed = CorridorReportSchema.parse(JSON.parse(response.text));

  const scoredAlerts = parsed.alerts.map((alert) => {
    const check = verifyAlertSource(alert, verifiedChunks);

    let confidence = computeAlertConfidence({
      source_name: alert.source_name,
      source_url: check.verified_url ?? check.verified_domain,
      reported_at: alert.reported_at,
      corridor_freshness_mins: parsed.source_freshness_mins,
    });

    // Penalize alerts that could not be matched to a real retrieved chunk
    if (!check.is_verified_source && verifiedChunks.length > 0) {
      confidence = Math.max(15, Math.round(confidence * 0.6));
    }

    return {
      ...alert,
      source_url: check.verified_url, // Safe to render as a clickable link on the frontend
      confidence_score: confidence,
    };
  });

  const snapshotConfidence = computeSnapshotConfidence(
    scoredAlerts.map((a) => a.confidence_score),
    parsed.overall_status,
    parsed.source_freshness_mins,
  );

  return {
    ...parsed,
    alerts: scoredAlerts,
    confidence_score: snapshotConfidence,
  };
}
