"use client";

import { useState } from "react";
import { ArrowUpDown, MapPin, Navigation, Search } from "lucide-react";
import { Waypoint } from "./RouteMap";

export const NH44_STOPS: Waypoint[] = [
  { name: "Jammu", lat: 32.7266, lng: 74.857 },
  { name: "Nagrota", lat: 32.7878, lng: 74.9163 },
  { name: "Jhajjar Kotli", lat: 32.8935, lng: 74.9617 },
  { name: "Udhampur", lat: 32.916, lng: 75.1416 },
  { name: "Jakheni", lat: 32.9317, lng: 75.1619 },
  { name: "Chenani", lat: 33.0391, lng: 75.2804 },
  { name: "Nashri Tunnel", lat: 33.1128, lng: 75.3189 },
  { name: "Patnitop", lat: 33.0819, lng: 75.3358 },
  { name: "Batote", lat: 33.12, lng: 75.3243 },
  { name: "Ramban", lat: 33.245, lng: 75.2435 },
  { name: "Ramsu", lat: 33.3375, lng: 75.1972 },
  { name: "Banihal", lat: 33.4375, lng: 75.1945 },
  { name: "Qazigund", lat: 33.5867, lng: 75.1636 },
  { name: "Anantnag", lat: 33.7311, lng: 75.1487 },
  { name: "Awantipora", lat: 33.9209, lng: 75.0124 },
  { name: "Pampore", lat: 34.0059, lng: 74.9255 },
  { name: "Srinagar", lat: 34.0837, lng: 74.7973 },
];

export type RouteSelection = {
  from: Waypoint;
  to: Waypoint;
};

type RouteSearchFormProps = {
  initialFrom?: Waypoint;
  initialTo?: Waypoint;
  onSearch?: (route: RouteSelection) => void;
};

export default function RouteSearchForm({
  initialFrom = NH44_STOPS[0], // Jammu
  initialTo = NH44_STOPS[9], // Ramban
  onSearch,
}: RouteSearchFormProps) {
  const [from, setFrom] = useState<Waypoint>(initialFrom);
  const [to, setTo] = useState<Waypoint>(initialTo);
  const [error, setError] = useState<string | null>(null);

  function handleSwap() {
    setFrom(to);
    setTo(from);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!from || !to) {
      setError("Please select both a starting point and a destination.");
      return;
    }

    if (from.name.toLowerCase() === to.name.toLowerCase()) {
      setError("Starting point and destination cannot be the same.");
      return;
    }

    setError(null);
    onSearch?.({ from, to });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full min-w-0 rounded-2xl border border-border bg-surface p-5 shadow-lg sm:p-6"
    >
      <div className="mb-4">
        <h2 className="text-lg font-bold tracking-tight text-foreground">
          Check Your Route
        </h2>
        <p className="mt-0.5 text-sm text-muted">
          Get sector status and critical alerts between your NH-44 stops.
        </p>
      </div>

      <div className="flex w-full min-w-0 flex-col gap-3">
        {/* From */}
        <div className="w-full min-w-0">
          <label
            htmlFor="route-from"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"
          >
            <MapPin className="h-3.5 w-3.5 text-emerald-brand" />
            Travelling From
          </label>
          <select
            id="route-from"
            name="from"
            value={from.name}
            onChange={(e) => {
              const selectedOne = NH44_STOPS.find(
                (s) => s.name.toLowerCase() === e.target.value.toLowerCase(),
              );
              setFrom(selectedOne ?? NH44_STOPS[0]);
              setError(null);
            }}
            className="w-full min-w-0 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-amber-brand focus:outline-none"
          >
            {NH44_STOPS.map((stop) => (
              <option key={stop.name} value={stop.name}>
                {stop.name}
              </option>
            ))}
          </select>
        </div>

        {/* Swap */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap origin and destination"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-border bg-elevated px-3.5 text-xs font-medium text-foreground transition hover:border-amber-brand/50 hover:text-amber-brand"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            Swap stops
          </button>
        </div>

        {/* To */}
        <div className="w-full min-w-0">
          <label
            htmlFor="route-to"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted"
          >
            <Navigation className="h-3.5 w-3.5 text-amber-brand" />
            Travelling To
          </label>
          <select
            id="route-to"
            name="to"
            value={to.name}
            onChange={(e) => {
              const selectedOne = NH44_STOPS.find(
                (s) => s.name.toLowerCase() === e.target.value.toLowerCase(),
              );
              setTo(selectedOne ?? NH44_STOPS[9]);
              setError(null);
            }}
            className="w-full min-w-0 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-amber-brand focus:outline-none"
          >
            {NH44_STOPS.map((stop) => (
              <option key={stop.name} value={stop.name}>
                {stop.name}
              </option>
            ))}
          </select>
        </div>

        {/* Submit */}
        <button
          type="submit"
          className="mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber-brand px-5 text-sm font-semibold text-slate-950 transition hover:opacity-90"
        >
          <Search className="h-4 w-4" />
          Check Route
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-brand">
          {error}
        </p>
      )}
    </form>
  );
}
