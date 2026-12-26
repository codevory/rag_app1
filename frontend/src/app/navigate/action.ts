// lib/routeApi.ts (or inside your actions file without mutating globals)
export type StatusVariant = "OPEN" | "SLOW" | "ONE_WAY" | "CLOSED" | "UNKNOWN";

export interface RouteAlertItem {
  id: string | number;
  start_km: number;
  end_km: number;
  severity: "INFO" | "CAUTION" | "WARNING" | "CRITICAL";
  title: string;
  description: string;
  source_name: string | null;
  source_url: string | null;
  reported_at: string | null;
  confidence_score: number | null;
}

export interface RouteStatusResponse {
  corridor: string;
  from: string;
  to: string;
  cache_hit: boolean;
  overall_status: StatusVariant;
  summary: string;
  advisory: {
    weather_summary?: string;
    advisory_note?: string;
    helplines?: string[];
  };
  confidence_score: number | null;
  fetched_at: string;
  snapshot_saved_at: string;
  expires_at: string;
  alerts: RouteAlertItem[];
}

export function toStopSlug(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

export async function fetchRouteStatus(
  fromName: string,
  toName: string,
  signal?: AbortSignal,
  forceRefresh = false,
): Promise<{ data?: RouteStatusResponse; error?: string }> {
  const fromSlug = toStopSlug(fromName);
  const toSlug = toStopSlug(toName);

  if (!fromSlug || !toSlug) {
    return { error: "Please select both starting point and destination." };
  }
  if (fromSlug === toSlug) {
    return { error: "Can't select the same stop." };
  }

  try {
    const refreshQuery = forceRefresh ? "&refresh=true" : "";
    const res = await fetch(
      `/api/routes/route-status?from=${encodeURIComponent(fromSlug)}&to=${encodeURIComponent(toSlug)}${refreshQuery}`,
      { cache: "no-store", credentials: "same-origin", signal },
    );

    if (!res.ok) {
      const errBody = await res.json().catch(() => null);
      return {
        error:
          res.status === 401
            ? "Sign in to view live route status."
            : (errBody?.error ?? "Failed to get route status. Try again."),
      };
    }

    const data: RouteStatusResponse = await res.json();
    data.snapshot_saved_at ??= data.fetched_at;
    return { data };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    return { error: "Network error while fetching route status." };
  }
}
