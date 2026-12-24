"use client";

import { useState } from "react";
import { ArrowLeftRight, MapPin, Navigation, Search } from "lucide-react";

export const NH44_STOPS = [
  "Jammu",
  "Nagrota",
  "Udhampur",
  "Chenani",
  "Patnitop",
  "Ramban",
  "Banihal",
  "Qazigund",
  "Anantnag",
  "Srinagar",
];

export type RouteSelection = {
  from: string;
  to: string;
};

type RouteSearchFormProps = {
  initialFrom?: string;
  initialTo?: string;
  onSearch?: (route: RouteSelection) => void;
};

export default function RouteSearchForm({
  initialFrom = "Jammu",
  initialTo = "Ramban",
  onSearch,
}: RouteSearchFormProps) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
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

    if (from === to) {
      setError("Starting point and destination cannot be the same.");
      return;
    }

    setError(null);
    onSearch?.({ from, to });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-2xl border border-border bg-surface p-5 shadow-lg sm:p-6"
    >
      <div className="mb-4">
        <h2 className="text-lg font-bold tracking-tight text-foreground">
          Check Your Route
        </h2>
        <p className="mt-0.5 text-sm text-muted">
          Get sector status and critical alerts between your NH-44 stops.
        </p>
      </div>

      <div className="grid items-end gap-3 md:grid-cols-[1fr_auto_1fr_auto]">
        <div>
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
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setError(null);
            }}
            className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-amber-brand focus:outline-none"
          >
            {NH44_STOPS.map((stop) => (
              <option key={stop} value={stop}>
                {stop}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap origin and destination"
          className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-elevated text-foreground transition hover:border-amber-brand/50 hover:text-amber-brand md:mx-0"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>

        <div>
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
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setError(null);
            }}
            className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-amber-brand focus:outline-none"
          >
            {NH44_STOPS.map((stop) => (
              <option key={stop} value={stop}>
                {stop}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-amber-brand px-5 text-sm font-semibold text-slate-950 transition hover:opacity-90"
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
