"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  Copy,
  Check,
  Phone,
  RefreshCw,
  ShieldAlert,
  Clock,
  Navigation,
} from "lucide-react";
import { siteConfig } from "../config/site";

type Sector = {
  id: string;
  name: string;
  range: string;
  status: "OPEN" | "CAUTION" | "BLOCKED";
  summary: string;
  weather: string;
  advisory: string;
  updatedAt: string;
};

const SECTORS: Sector[] = [
  {
    id: "udhampur-chenani",
    name: "Udhampur – Chenani",
    range: "KM 68 – 92",
    status: "OPEN",
    summary:
      "Smooth traffic flow in both directions. Clear visibility through Chenani-Nashri tunnel.",
    weather: "14°C • Clear",
    advisory:
      "Normal travel expected. Keep headlights on inside tunnel approaches.",
    updatedAt: "2 mins ago",
  },
  {
    id: "ramban-banihal",
    name: "Ramban – Banihal",
    range: "KM 118 – 156",
    status: "CAUTION",
    summary:
      "Single-lane movement near Mehar and Kishtwari Pather due to intermittent shooting stones.",
    weather: "9°C • Light Rain",
    advisory:
      "Avoid night travel if possible. Expect 30–45 min delays at single-lane stretches.",
    updatedAt: "4 mins ago",
  },
  {
    id: "banihal-qazigund",
    name: "Banihal – Qazigund",
    range: "KM 156 – 176",
    status: "OPEN",
    summary:
      "Navyug Tunnel open for both LMVs and HMVs. Surface roads wet near Qazigund exit.",
    weather: "6°C • Overcast",
    advisory: "Maintain safe braking distance on wet asphalt.",
    updatedAt: "6 mins ago",
  },
];

const STATUS_STYLES = {
  OPEN: {
    badge: "bg-emerald-brand/15 text-emerald-brand border-emerald-brand/30",
    dot: "bg-emerald-brand",
    label: "OPEN",
  },
  CAUTION: {
    badge: "bg-amber-brand/15 text-amber-brand border-amber-brand/30",
    dot: "bg-amber-brand",
    label: "CAUTION",
  },
  BLOCKED: {
    badge: "bg-rose-brand/15 text-rose-brand border-rose-brand/30",
    dot: "bg-rose-brand",
    label: "BLOCKED",
  },
};

export function LiveCorridorPreview() {
  const [refreshing, setRefreshing] = useState(false);
  const [lastSync, setLastSync] = useState("Just now");

  function handleRefresh() {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      setLastSync(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    }, 600);
  }

  return (
    <div
      id="status"
      className="rounded-2xl border border-border bg-surface p-5 shadow-lg sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-brand" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground">
            NH-44 Live Corridor Status
          </h2>
        </div>
        <button
          onClick={handleRefresh}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-elevated px-2.5 py-1 text-xs font-medium text-muted transition hover:text-foreground"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          {lastSync}
        </button>
      </div>

      <div className="space-y-3">
        {SECTORS.map((sector) => {
          const style = STATUS_STYLES[sector.status];
          return (
            <div
              key={sector.id}
              className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-background/60 p-3.5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">
                    {sector.name}
                  </span>
                  <span className="text-xs text-muted">({sector.range})</span>
                </div>
                <p className="mt-0.5 text-xs text-muted">{sector.weather}</p>
              </div>
              <span
                className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                {style.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-brand/30 bg-amber-brand/10 p-3 text-xs text-foreground">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-brand" />
        <p>
          <strong>Sample Advisory:</strong> Light rain reported in Ramban
          district. Check TCU Ramban before leaving for night travel.
        </p>
      </div>
    </div>
  );
}

export function SectorExplorer() {
  const [activeId, setActiveId] = useState(SECTORS[1].id);
  const activeSector = SECTORS.find((s) => s.id === activeId) ?? SECTORS[0];
  const style = STATUS_STYLES[activeSector.status];

  return (
    <section
      id="sectors"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="mb-8 max-w-2xl">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Sector-by-Sector Breakdown
        </h2>
        <p className="mt-2 text-muted">
          Switch between critical stretches of the Jammu–Srinagar highway for
          focused advisories.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {SECTORS.map((sector) => {
          const isActive = sector.id === activeId;
          return (
            <button
              key={sector.id}
              onClick={() => setActiveId(sector.id)}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                isActive
                  ? "border-amber-brand bg-amber-brand text-slate-950"
                  : "border-border bg-surface text-muted hover:bg-elevated hover:text-foreground"
              }`}
            >
              {sector.name}
            </button>
          );
        })}
      </div>

      {/* Active Card */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <h3 className="text-xl font-bold text-foreground">
              {activeSector.name}
            </h3>
            <p className="text-sm text-muted">Stretch: {activeSector.range}</p>
          </div>
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${style.badge}`}
          >
            <span className={`h-2 w-2 rounded-full ${style.dot}`} />
            {style.label}
          </span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-background/50 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
              <Navigation className="h-3.5 w-3.5 text-amber-brand" />
              Road Condition
            </div>
            <p className="text-sm text-foreground">{activeSector.summary}</p>
          </div>

          <div className="rounded-xl border border-border bg-background/50 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
              <CloudRain className="h-3.5 w-3.5 text-amber-brand" />
              Weather & Visibility
            </div>
            <p className="text-sm font-medium text-foreground">
              {activeSector.weather}
            </p>
            <p className="mt-1 text-xs text-muted">{activeSector.advisory}</p>
          </div>

          <div className="rounded-xl border border-border bg-background/50 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
              <Clock className="h-3.5 w-3.5 text-amber-brand" />
              Last Checked
            </div>
            <p className="text-sm font-medium text-foreground">
              {activeSector.updatedAt}
            </p>
            <p className="mt-1 text-xs text-muted">
              Verify with official TCU before departure.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HelplineCards() {
  const [copied, setCopied] = useState<string | null>(null);

  function copyNumber(number: string) {
    navigator.clipboard.writeText(number);
    setCopied(number);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <section
      id="helplines"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
    >
      <div className="mb-8 max-w-2xl">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Official TCU Helplines
        </h2>
        <p className="mt-2 text-muted">
          One-tap call or copy numbers for Traffic Control Units along NH-44.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {siteConfig.helplines.map((item) => (
          <div
            key={item.name}
            className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                {item.name}
              </p>
              <p className="mt-1 text-lg font-bold text-foreground">
                {item.number}
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <a
                href={`tel:${item.number}`}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-brand px-3 py-2 text-xs font-semibold text-slate-950 transition hover:opacity-90"
              >
                <Phone className="h-3.5 w-3.5" />
                Call
              </a>
              <button
                onClick={() => copyNumber(item.number)}
                className="flex items-center justify-center gap-1 rounded-lg border border-border bg-elevated px-3 py-2 text-xs font-medium text-foreground transition hover:bg-background"
                aria-label={`Copy ${item.name} number`}
              >
                {copied === item.number ? (
                  <Check className="h-3.5 w-3.5 text-emerald-brand" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function AlertSignupForm() {
  const [contact, setContact] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contact.trim()) return;
    setSubmitted(true);
    setContact("");
  }

  return (
    <section
      id="alerts"
      className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-3xl border border-border bg-surface p-8 text-center sm:p-12">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-brand/15 text-amber-brand">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Get Critical NH-44 Alerts First
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted sm:text-base">
          Stop refreshing WhatsApp groups and social feeds. Receive landslide
          warnings, roadblock updates, and tunnel advisories in one place.
        </p>

        {submitted ? (
          <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-xl border border-emerald-brand/30 bg-emerald-brand/10 px-4 py-3 text-sm font-medium text-emerald-brand">
            <CheckCircle2 className="h-4 w-4" />
            You&apos;re on the list for critical route alerts.
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Email or phone number"
              className="flex-1 rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-amber-brand focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-amber-brand px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:opacity-90"
            >
              Notify Me
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
