// src/app/dashboard/page.tsx
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { siteConfig } from "../../config/site";
import { getCurrentUser } from "../../lib/auth";
import { logoutAction } from "../login/actions";

export const instant = false;

const SAVED_SECTORS = [
  {
    name: "Ramban – Banihal",
    range: "KM 118 – 156",
    status: "CAUTION" as const,
    note: "Single-lane movement near Mehar; light rain reported.",
  },
  {
    name: "Udhampur – Chenani",
    range: "KM 68 – 92",
    status: "OPEN" as const,
    note: "Smooth flow through Chenani-Nashri tunnel.",
  },
  {
    name: "Banihal – Qazigund",
    range: "KM 156 – 176",
    status: "OPEN" as const,
    note: "Navyug Tunnel open for both LMVs and HMVs.",
  },
];

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?from=/dashboard");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome, {user.username}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Monitor your saved NH-44 sectors, active advisories, and quick
            helplines.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/profile"
            className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-elevated"
          >
            My profile
          </Link>
          <Link
            href="/#sectors"
            className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-elevated"
          >
            All Sectors
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-lg bg-elevated px-4 py-2 text-sm font-medium text-foreground transition hover:bg-border"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            <ShieldCheck className="h-4 w-4 text-emerald-brand" />
            Corridor Status
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">Mostly Open</p>
          <p className="mt-1 text-xs text-muted">1 sector under caution</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            <MapPin className="h-4 w-4 text-amber-brand" />
            Saved Sectors
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {SAVED_SECTORS.length}
          </p>
          <p className="mt-1 text-xs text-muted">Jammu – Srinagar stretch</p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            <BellRing className="h-4 w-4 text-amber-brand" />
            Active Alerts
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">1 Advisory</p>
          <p className="mt-1 text-xs text-muted">Ramban – Banihal rain alert</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Saved Sectors */}
        <div className="lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-foreground">
            Your Watched Sectors
          </h2>
          <div className="space-y-3">
            {SAVED_SECTORS.map((sector) => {
              const isCaution = sector.status === "CAUTION";
              return (
                <div
                  key={sector.name}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {sector.name}
                      </span>
                      <span className="text-xs text-muted">
                        ({sector.range})
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted">{sector.note}</p>
                  </div>

                  <span
                    className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                      isCaution
                        ? "border-amber-brand/30 bg-amber-brand/15 text-amber-brand"
                        : "border-emerald-brand/30 bg-emerald-brand/15 text-emerald-brand"
                    }`}
                  >
                    {isCaution ? (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {sector.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Emergency Contacts */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-foreground">
            Quick TCU Helplines
          </h2>
          <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-4">
            {siteConfig.helplines.map((item) => (
              <a
                key={item.name}
                href={`tel:${item.number}`}
                className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-4 py-3 transition hover:border-amber-brand/40"
              >
                <div>
                  <p className="text-xs font-medium text-muted">{item.name}</p>
                  <p className="text-sm font-semibold text-foreground">
                    {item.number}
                  </p>
                </div>
                <Phone className="h-4 w-4 text-amber-brand" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
