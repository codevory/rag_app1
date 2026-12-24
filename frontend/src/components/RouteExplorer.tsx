"use client";

import { useMemo, useState } from "react";
import RouteSearchForm, { type RouteSelection } from "./RouteSearchForm";
import { MapWrapper } from "./MapWrapper";
import type { Waypoint } from "./RouteMap";

const NH44_ORDERED_STOPS: Waypoint[] = [
  { name: "Jammu", lat: 32.7266, lng: 74.857 },
  { name: "Nagrota", lat: 32.7858, lng: 74.9163 },
  { name: "Udhampur", lat: 32.916, lng: 75.1416 },
  { name: "Chenani", lat: 33.0358, lng: 75.2842 },
  { name: "Patnitop", lat: 33.0819, lng: 75.335 },
  { name: "Ramban", lat: 33.2469, lng: 75.2424 },
  { name: "Banihal", lat: 33.437, lng: 75.1973 },
  { name: "Qazigund", lat: 33.5917, lng: 75.1636 },
  { name: "Anantnag", lat: 33.7311, lng: 75.1487 },
  { name: "Srinagar", lat: 34.0837, lng: 74.7973 },
];

export function RouteExplorer() {
  const [selected, setSelected] = useState<RouteSelection>({
    from: "Jammu",
    to: "Ramban",
  });

  const activeWaypoints = useMemo(() => {
    const startIdx = NH44_ORDERED_STOPS.findIndex(
      (s) => s.name === selected.from,
    );
    const endIdx = NH44_ORDERED_STOPS.findIndex((s) => s.name === selected.to);

    if (startIdx === -1 || endIdx === -1) return [];

    return startIdx <= endIdx
      ? NH44_ORDERED_STOPS.slice(startIdx, endIdx + 1)
      : NH44_ORDERED_STOPS.slice(endIdx, startIdx + 1).reverse();
  }, [selected]);

  return (
    <div className="space-y-6">
      <RouteSearchForm
        initialFrom={selected.from}
        initialTo={selected.to}
        onSearch={(route) => setSelected(route)}
      />

      <div className="space-y-2">
        <p className="text-sm font-medium text-muted">
          Highlighted route:{" "}
          <span className="text-emerald-brand">{selected.from}</span> →{" "}
          <span className="text-amber-brand">{selected.to}</span>{" "}
          <span className="text-xs">({activeWaypoints.length} stops)</span>
        </p>

        <MapWrapper waypoints={activeWaypoints} />
      </div>
    </div>
  );
}
