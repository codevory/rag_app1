"use client";

import { useEffect, useMemo, useState } from "react";
import RouteSearchForm, {
  NH44_STOPS,
  type RouteSelection,
} from "./RouteSearchForm";
import { MapWrapper } from "./MapWrapper";
import { MapAlerts } from "./MapAlerts";
import {
  fetchRouteStatus,
  type RouteStatusResponse,
} from "../app/navigate/action";

export function RouteExplorer() {
  const [selected, setSelected] = useState<RouteSelection>({
    from: NH44_STOPS[0], // Jammu
    to: NH44_STOPS[9], // Ramban
  });

  const [statusData, setStatusData] = useState<RouteStatusResponse | null>(
    null,
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setFetchError(null);

      try {
        const { data, error } = await fetchRouteStatus(
          selected.from.name,
          selected.to.name,
          controller.signal,
        );
        if (error || !data) {
          setStatusData(null);
          setFetchError(error ?? "Unable to load route alerts.");
        } else {
          setStatusData(data);
        }
      } catch (err) {
        if (!(err instanceof Error && err.name === "AbortError")) {
          setStatusData(null);
          setFetchError("Unable to load route alerts.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [selected]);

  const activeWaypoints = useMemo(() => {
    const startIdx = NH44_STOPS.findIndex(
      (s) => s.name.toLowerCase() === selected.from.name.toLowerCase(),
    );
    const endIdx = NH44_STOPS.findIndex(
      (s) => s.name.toLowerCase() === selected.to.name.toLowerCase(),
    );

    if (startIdx === -1 || endIdx === -1) return [];

    return startIdx <= endIdx
      ? NH44_STOPS.slice(startIdx, endIdx + 1)
      : NH44_STOPS.slice(endIdx, startIdx + 1).reverse();
  }, [selected]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
        {/* Left Sidebar: RouteSearchForm already has its own card */}
        <aside className="w-full min-w-0 lg:sticky lg:top-6">
          <RouteSearchForm
            initialFrom={selected.from}
            initialTo={selected.to}
            onSearch={(route) => setSelected(route)}
          />
        </aside>

        {/* Right Main Panel: Alerts + Map */}
        <main className="flex min-w-0 flex-col gap-6">
          {fetchError && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {fetchError}
            </div>
          )}

          {loading ? (
            <div className="rounded-xl border border-gray-800 bg-gray-900/70 p-6 text-sm text-gray-400">
              Checking live NH-44 alerts for {selected.from.name} →{" "}
              {selected.to.name}...
            </div>
          ) : (
            <MapAlerts
              routeLabel={`NH-44 · ${selected.from.name} → ${selected.to.name}`}
              status={statusData?.overall_status}
              weather={statusData?.advisory?.weather_summary}
              advisory={statusData?.advisory?.advisory_note}
              summary={statusData?.summary}
              confidenceScore={statusData?.confidence_score ?? undefined}
              alerts={
                statusData?.alerts?.map(
                  (a) => `${a.title}: ${a.description}`,
                ) ?? []
              }
              snapshotSavedAt={statusData?.snapshot_saved_at}
            />
          )}

          {/* Map Card */}
          <section className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-900/70 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 px-4 py-3 sm:px-5">
              <p className="text-sm font-medium text-gray-300">
                Highlighted route:{" "}
                <span className="font-semibold text-emerald-400">
                  {selected.from.name}
                </span>{" "}
                <span className="text-gray-500">→</span>{" "}
                <span className="font-semibold text-amber-400">
                  {selected.to.name}
                </span>
              </p>

              <span className="rounded-full border border-gray-700 bg-gray-800 px-2.5 py-0.5 text-xs font-medium text-gray-300">
                {activeWaypoints.length}{" "}
                {activeWaypoints.length === 1 ? "stop" : "stops"}
              </span>
            </div>

            <div className="h-[360px] w-full sm:h-[420px] lg:h-[480px]">
              <MapWrapper waypoints={activeWaypoints} />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
