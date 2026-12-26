export interface AlertScoringInput {
  source_name: string | null;
  source_url: string | null;
  reported_at: string | null;
  corridor_freshness_mins: number | null;
}

const OFFICIAL_DOMAINS = [
  "trafficpolice.jk.gov.in",
  "nhai.gov.in",
  "morth.nic.in",
  "jk.gov.in",
  "imd.gov.in",
];

const OFFICIAL_KEYWORDS = [
  "j&k traffic police",
  "traffic_hqrs",
  "traffic police",
  "nhai",
  "tcu ",
  "imd",
  "district administration",
];

const CREDIBLE_NEWS_KEYWORDS = [
  "greater kashmir",
  "kashmir observer",
  "rising kashmir",
  "daily excelsior",
  "the hindu",
  "indian express",
  "pti",
  "ani",
];

function getSourceBaseScore(
  sourceName: string | null,
  sourceUrl: string | null,
): number {
  const name = (sourceName ?? "").toLowerCase();
  const url = (sourceUrl ?? "").toLowerCase();

  // Tier 1: Official government / traffic police
  if (
    OFFICIAL_DOMAINS.some((d) => url.includes(d)) ||
    OFFICIAL_KEYWORDS.some((k) => name.includes(k))
  ) {
    return 100;
  }

  // Tier 2: Established regional/national news
  if (CREDIBLE_NEWS_KEYWORDS.some((k) => name.includes(k))) {
    return 82;
  }

  // Tier 3: Other web/community source
  if (sourceName || sourceUrl) {
    return 60;
  }

  // Tier 4: Unattributed
  return 40;
}

function getAgeMinutes(
  reportedAt: string | null,
  fallbackMins: number | null,
): number | null {
  if (reportedAt) {
    const ts = Date.parse(reportedAt);
    if (!Number.isNaN(ts)) {
      return Math.max(0, Math.round((Date.now() - ts) / 60_000));
    }
  }
  return fallbackMins;
}

export function computeAlertConfidence(input: AlertScoringInput): number {
  const base = getSourceBaseScore(input.source_name, input.source_url);
  const ageMins = getAgeMinutes(
    input.reported_at,
    input.corridor_freshness_mins,
  );

  // If the AI couldn't verify when it was posted, apply a heavy freshness penalty
  if (ageMins === null) {
    return Math.max(20, Math.round(base * 0.55));
  }

  // Freshness multiplier (decay as the report gets older)
  let freshnessFactor = 1.0;
  if (ageMins <= 60) {
    freshnessFactor = 1.0; // <= 1 hr
  } else if (ageMins <= 180) {
    freshnessFactor = 0.92; // 1–3 hrs
  } else if (ageMins <= 360) {
    freshnessFactor = 0.8; // 3–6 hrs
  } else if (ageMins <= 720) {
    freshnessFactor = 0.65; // 6–12 hrs
  } else if (ageMins <= 1440) {
    freshnessFactor = 0.45; // 12–24 hrs
  } else {
    freshnessFactor = 0.25; // > 24 hrs
  }

  return Math.max(10, Math.min(100, Math.round(base * freshnessFactor)));
}

/**
 * Computes the overall snapshot confidence from its alerts and fetch age.
 */
export function computeSnapshotConfidence(
  alertScores: number[],
  overallStatus: string,
  sourceFreshnessMins: number | null,
): number {
  if (overallStatus === "UNKNOWN") return 20;
  if (alertScores.length === 0) {
    // No active alerts reported — score based purely on how fresh the search was
    return computeAlertConfidence({
      source_name: null,
      source_url: null,
      reported_at: null,
      corridor_freshness_mins: sourceFreshnessMins,
    });
  }
  // Average of the alerts, capped gently if the newest source is very old
  const avg = alertScores.reduce((sum, s) => sum + s, 0) / alertScores.length;
  return Math.round(avg);
}

export interface VerifiedChunk {
  uri: string;
  title: string;
  domain: string;
}

export function extractGroundingChunks(response: any): VerifiedChunk[] {
  const rawChunks =
    response?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

  return rawChunks
    .map((chunk: any) => {
      const web = chunk?.web;
      if (!web?.uri) return null;

      let domain = (web.domain ?? "").toLowerCase();
      if (!domain) {
        try {
          domain = new URL(web.uri).hostname
            .replace(/^www\./, "")
            .toLowerCase();
        } catch {
          domain = "";
        }
      }

      return {
        uri: web.uri as string,
        title: (web.title ?? "").toLowerCase(),
        domain,
      };
    })
    .filter((c: VerifiedChunk | null): c is VerifiedChunk => c !== null);
}

function safeHostname(url: string | null): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

export interface VerifiedAlertResult {
  verified_url: string | null;
  verified_domain: string | null;
  is_verified_source: boolean;
}

export function verifyAlertSource(
  alert: { source_name: string | null; source_url: string | null },
  chunks: VerifiedChunk[],
): VerifiedAlertResult {
  if (chunks.length === 0) {
    // Grounding metadata was omitted or empty (can happen with strict JSON mode on some calls)
    return {
      verified_url: null,
      verified_domain: null,
      is_verified_source: false,
    };
  }

  const alertHost = safeHostname(alert.source_url);
  const alertName = (alert.source_name ?? "").toLowerCase().trim();

  const match = chunks.find((chunk) => {
    // 1. Exact URI match
    if (alert.source_url && chunk.uri === alert.source_url) return true;
    // 2. Domain match (works even when chunk.uri is a Google redirect URL)
    if (alertHost && chunk.domain && alertHost.includes(chunk.domain))
      return true;
    // 3. Fallback: source_name appears in the retrieved page title or domain
    if (
      alertName.length >= 4 &&
      (chunk.title.includes(alertName) || chunk.domain.includes(alertName))
    ) {
      return true;
    }
    return false;
  });

  if (match) {
    return {
      verified_url: match.uri, // Always store Google's real URI, not the model's guess
      verified_domain: match.domain,
      is_verified_source: true,
    };
  }

  return {
    verified_url: null,
    verified_domain: null,
    is_verified_source: false,
  };
}
