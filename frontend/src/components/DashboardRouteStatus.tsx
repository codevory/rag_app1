"use client";

import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useRouteStatus } from "./RouteStatusProvider";
import { ReportTimestamp } from "./ReportTimestamp";
import type { StatusVariant } from "../app/navigate/action";

const STATUS_LABELS: Record<StatusVariant, string> = {
  OPEN: "Open",
  SLOW: "Slow",
  ONE_WAY: "One-way",
  CLOSED: "Closed",
  UNKNOWN: "Unverified",
};

export function DashboardRouteStatus() {
  const { data, error, loading, refresh } = useRouteStatus();
  const status = data?.overall_status ?? "UNKNOWN";
  const isOpen = status === "OPEN";

  return (
    <section aria-label="Live NH-44 corridor report" className="mb-8 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Live NH-44 corridor
          </h2>
          <p className="text-sm text-muted">Jammu to Srinagar</p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground transition hover:bg-elevated disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {loading ? "Updating…" : "Refresh live data"}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            <ShieldCheck
              className={`h-4 w-4 ${isOpen ? "text-emerald-brand" : "text-amber-brand"}`}
              aria-hidden="true"
            />
            Corridor Status
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {loading && !data ? "Loading…" : STATUS_LABELS[status]}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            <BellRing className="h-4 w-4 text-amber-brand" aria-hidden="true" />
            Active Alerts
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {loading && !data ? "—" : (data?.alerts.length ?? "—")}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            <CheckCircle2
              className="h-4 w-4 text-emerald-brand"
              aria-hidden="true"
            />
            Weather
          </div>
          <p className="mt-2 text-base font-semibold text-foreground">
            {data?.advisory.weather_summary ?? (loading ? "Loading…" : "Not reported")}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-brand/30 p-4 text-sm text-rose-brand">
          {error}
        </p>
      )}

      {data && (
        <>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm leading-relaxed text-foreground">
              {data.summary}
            </p>
            {data.advisory.advisory_note && (
              <p className="mt-3 flex items-start gap-2 text-sm text-muted">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-brand"
                  aria-hidden="true"
                />
                {data.advisory.advisory_note}
              </p>
            )}
            <ReportTimestamp
              timestamp={data.snapshot_saved_at}
              className="mt-3 text-xs text-muted"
            />
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-semibold text-foreground">
              Alerts across NH-44
            </h3>
            {data.alerts.length > 0 ? (
              data.alerts.map((alert) => (
                <article
                  key={alert.id}
                  className="rounded-xl border border-border bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold text-foreground">
                      {alert.title}
                    </h4>
                    <span className="rounded-full border border-amber-brand/30 bg-amber-brand/10 px-2.5 py-1 text-xs font-semibold text-amber-brand">
                      {alert.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {alert.description}
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    KM {alert.start_km}–{alert.end_km}
                    {alert.source_name ? ` · ${alert.source_name}` : ""}
                  </p>
                </article>
              ))
            ) : (
              <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
                No active alerts reported for this corridor.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
