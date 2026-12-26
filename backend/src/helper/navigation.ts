import type { Response } from "express";
import { AuthenticatedRequest } from "../types/types.js";
import { query, tryAcquireAdvisoryLock } from "../db/db.js";
import { fetchCorridorStatusFromAI } from "../ai/callAI.js";

const AI_REFRESH_COOLDOWN_MINUTES = 20;

async function getReusableSnapshot(corridorId: number, forceRefresh: boolean) {
  const result = await query(
    `
    SELECT id, overall_status, summary, advisory_json, fetched_at, expires_at, confidence_score, source_freshness_mins
    FROM corridor_snapshots
    WHERE corridor_id = $1
      AND (
        fetched_at > NOW() - ($3::int * INTERVAL '1 minute')
        OR ($2::boolean = FALSE AND expires_at > NOW())
      )
    ORDER BY fetched_at DESC
    LIMIT 1
    `,
    [corridorId, forceRefresh, AI_REFRESH_COOLDOWN_MINUTES],
  );

  return result.rows[0];
}

export async function HandleGetRouteStatus(
  req: AuthenticatedRequest,
  res: Response,
) {
  try {
    const from =
      typeof req.query.from === "string"
        ? req.query.from.toLowerCase().trim()
        : "";
    const to =
      typeof req.query.to === "string" ? req.query.to.toLowerCase().trim() : "";

    if (!from || !to) {
      return res.status(400).json({ error: "Requires journey locations" });
    }

    const fromSlug = from.toString().toLowerCase().trim();
    const toSlug = to.toString().toLowerCase().trim();

    if (fromSlug === toSlug) {
      return res.status(400).json({ error: "Select two different locations" });
    }

    // 1. Find the corridor that contains BOTH 'from' and 'to' waypoints
    const corridorRes = await query(
      `
      SELECT
        c.id,
        c.slug,
        c.name,
        c.cache_ttl_mins,
        w_from.km_marker AS from_km,
        w_to.km_marker   AS to_km
      FROM corridors c
      JOIN waypoints w_from ON w_from.corridor_id = c.id AND LOWER(w_from.slug) = $1
      JOIN waypoints w_to   ON w_to.corridor_id   = c.id AND LOWER(w_to.slug)   = $2
      WHERE c.is_active = TRUE
      LIMIT 1
      `,
      [fromSlug, toSlug],
    );

    if (corridorRes.rows.length === 0) {
      return res.status(404).json({
        error: `No active corridor found connecting '${fromSlug}' and '${toSlug}'`,
      });
    }

    const corridor = corridorRes.rows[0];
    const startKm = Math.min(Number(corridor.from_km), Number(corridor.to_km));
    const endKm = Math.max(Number(corridor.from_km), Number(corridor.to_km));

    const forceRefresh = req.query.refresh === "true";
    let snapshot = await getReusableSnapshot(corridor.id, forceRefresh);
    let cacheHit = Boolean(snapshot);

    if (!snapshot) {
      const releaseLock = await tryAcquireAdvisoryLock(
        "route-status-ai-fetch",
        Number(corridor.id),
      );

      if (!releaseLock) {
        snapshot = await getReusableSnapshot(corridor.id, true);

        if (!snapshot) {
          res.set("Retry-After", "60");
          return res.status(429).json({
            error: "A route status update is in progress. Please retry shortly.",
          });
        }

        cacheHit = true;
      } else {
        try {
          // Another request may have completed while this request acquired the lock.
          snapshot = await getReusableSnapshot(corridor.id, true);
          cacheHit = Boolean(snapshot);

          if (!snapshot) {
            const wpRes = await query(
              `SELECT name, km_marker FROM waypoints WHERE corridor_id = $1 ORDER BY km_marker ASC`,
              [corridor.id],
            );

            if (wpRes.rows.length === 0) {
              return res
                .status(500)
                .json({ error: "Failed to get corridor waypoints" });
            }

            const waypoints = wpRes.rows.map((w) => ({
              name: w.name as string,
              km_marker: Number(w.km_marker),
            }));

            const report = await fetchCorridorStatusFromAI(
              corridor.name,
              waypoints,
            );
            console.log("got AI response: ", report);

            const expiresAt = new Date(
              Date.now() + Number(corridor.cache_ttl_mins) * 60_000,
            );

            const insertSnapRes = await query(
              `
  INSERT INTO corridor_snapshots
    (corridor_id, overall_status, summary, advisory_json, expires_at, source_freshness_mins, confidence_score, fetched_at)
  VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, NOW())
  RETURNING id, overall_status, summary, advisory_json, fetched_at, expires_at, confidence_score, source_freshness_mins
  `,
              [
                corridor.id,
                report.overall_status,
                report.summary,
                JSON.stringify({
                  weather_summary: report.weather_summary,
                  advisory_note: report.advisory_note,
                  helplines: report.helplines,
                }),
                expiresAt,
                report.source_freshness_mins,
                report.confidence_score,
              ],
            );

            snapshot = insertSnapRes.rows[0];

            for (const alert of report.alerts) {
              await query(
                `
          INSERT INTO route_alerts
            (snapshot_id, corridor_id, start_km, end_km, severity, title, description, source_name, source_url, reported_at,confidence_score)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,$11)
          `,
                [
                  snapshot.id,
                  corridor.id,
                  alert.start_km,
                  alert.end_km,
                  alert.severity,
                  alert.title,
                  alert.description,
                  alert.source_name,
                  alert.source_url,
                  alert.reported_at,
                  alert.confidence_score,
                ],
              );
            }
          }
        } finally {
          await releaseLock();
        }
      }
    }

    // 4. Slice only the alerts overlapping the user's selected route
    const alertsRes = await query(
      `
      SELECT id, start_km, end_km, severity, title, description, source_name, source_url, reported_at, confidence_score
      FROM route_alerts
      WHERE snapshot_id = $1
        AND start_km <= $3
        AND end_km   >= $2
      ORDER BY start_km ASC
      `,
      [snapshot.id, startKm, endKm],
    );

    return res.status(200).json({
      corridor: corridor.slug,
      from: fromSlug,
      to: toSlug,
      cache_hit: cacheHit,
      overall_status: snapshot.overall_status,
      summary: snapshot.summary,
      advisory: snapshot.advisory_json,
      confidence_score: snapshot.confidence_score,
      fetched_at: snapshot.fetched_at,
      snapshot_saved_at: snapshot.fetched_at,
      expires_at: snapshot.expires_at,
      alerts: alertsRes.rows,
    });
  } catch (err) {
    console.error("HandleGetRouteStatus error:", err);
    return res.status(500).json({ error: "Failed to fetch route status" });
  }
}
