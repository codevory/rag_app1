import { ReportTimestamp } from "./ReportTimestamp";

export type StatusVariant = "OPEN" | "SLOW" | "ONE_WAY" | "CLOSED" | "UNKNOWN";

export interface MapAlertsProps {
  routeLabel?: string;
  status?: StatusVariant;
  statusNote?: string;
  weather?: string;
  alerts?: string[];
  advisory?: string;
  summary?: string;
  confidenceScore?: number;
  snapshotSavedAt?: string;
}

const STATUS_STYLES: Record<
  StatusVariant,
  { badge: string; border: string; label: string; defaultNote: string }
> = {
  OPEN: {
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    border: "border-emerald-500/40",
    label: "Open",
    defaultNote: "Normal traffic movement reported.",
  },
  SLOW: {
    badge: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    border: "border-amber-500/40",
    label: "Caution / Slow",
    defaultNote: "Slow movement; drive carefully.",
  },
  ONE_WAY: {
    badge: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    border: "border-orange-500/40",
    label: "One-Way Traffic",
    defaultNote: "Alternating or restricted traffic flow.",
  },
  CLOSED: {
    badge: "bg-red-500/15 text-red-400 border-red-500/30",
    border: "border-red-500/40",
    label: "Closed",
    defaultNote: "Avoid travel until officially reopened.",
  },
  UNKNOWN: {
    badge: "bg-gray-500/15 text-gray-300 border-gray-500/30",
    border: "border-gray-700",
    label: "Unverified",
    defaultNote: "No recent verified status available.",
  },
};

function getConfidenceBadge(score?: number) {
  if (score === undefined || score === null) {
    return {
      text: "Unscored",
      className: "bg-gray-800 text-gray-400 border-gray-700",
    };
  }
  if (score >= 80) {
    return {
      text: `${score}% · High confidence`,
      className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    };
  }
  if (score >= 55) {
    return {
      text: `${score}% · Medium confidence`,
      className: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    };
  }
  return {
    text: `${score}% · Low — verify before travel`,
    className: "bg-red-500/15 text-red-300 border-red-500/30",
  };
}

export function MapAlerts({
  routeLabel = "NH-44 · Jammu → Ramban",
  status = "UNKNOWN",
  statusNote,
  weather = "No recent weather data",
  alerts = [],
  advisory = "No active advisory reported",
  summary = "Select a route to view the latest conditions and alerts.",
  confidenceScore,
  snapshotSavedAt,
}: MapAlertsProps) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.UNKNOWN;
  const confidence = getConfidenceBadge(confidenceScore);

  return (
    <section className="flex w-full flex-col gap-4 text-gray-100">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-white">
            Route Alerts
          </h2>
          <p className="text-xs text-gray-400">{routeLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`rounded-full border px-2.5 py-1 font-medium ${confidence.className}`}
          >
            {confidence.text}
          </span>
          <ReportTimestamp
            timestamp={snapshotSavedAt}
            className="text-gray-400"
          />
        </div>
      </div>

      {/* Top 4 Metric Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Status */}
        <div
          className={`flex flex-col gap-2 rounded-xl border bg-gray-900/90 p-4 shadow-sm ${style.border}`}
        >
          <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
            Status
          </span>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
            >
              {style.label}
            </span>
          </div>
          <p className="text-sm text-gray-300">
            {statusNote ?? style.defaultNote}
          </p>
        </div>

        {/* Weather */}
        <div className="flex flex-col gap-2 rounded-xl border border-gray-800 bg-gray-900/90 p-4 shadow-sm">
          <span className="text-xs font-medium uppercase tracking-wider text-sky-400">
            Weather
          </span>
          <p className="text-sm font-medium leading-snug text-gray-100">
            {weather}
          </p>
        </div>

        {/* Alerts */}
        <div className="flex flex-col gap-2 rounded-xl border border-red-500/30 bg-gray-900/90 p-4 shadow-sm">
          <span className="text-xs font-medium uppercase tracking-wider text-red-400">
            Active Alerts
          </span>
          {alerts.length > 0 ? (
            <ul className="space-y-1">
              {alerts.map((alert, idx) => (
                <li
                  key={idx}
                  className="flex gap-1.5 text-sm leading-snug text-gray-100"
                >
                  <span className="shrink-0 text-red-400">•</span>
                  <span>{alert}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-400">
              No active alerts reported for this stretch.
            </p>
          )}
        </div>

        {/* Advisory */}
        <div className="flex flex-col gap-2 rounded-xl border border-amber-500/30 bg-gray-900/90 p-4 shadow-sm">
          <span className="text-xs font-medium uppercase tracking-wider text-amber-400">
            Advisory
          </span>
          <p className="text-sm leading-snug text-gray-100">{advisory}</p>
        </div>
      </div>

      {/* Full-Width Summary Card */}
      <div className="flex flex-col gap-1.5 rounded-xl border border-gray-800 bg-gray-900/90 p-4 shadow-sm">
        <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
          Route Summary
        </span>
        <p className="text-sm leading-relaxed text-gray-200">{summary}</p>
      </div>
    </section>
  );
}
