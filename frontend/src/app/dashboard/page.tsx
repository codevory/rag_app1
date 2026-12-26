// src/app/dashboard/page.tsx
import { redirect } from "next/navigation";
import Link from "next/link";
import { Phone } from "lucide-react";
import { siteConfig } from "../../config/site";
import { getCurrentUser } from "../../lib/auth";
import { logoutAction } from "../login/actions";
import { DashboardRouteStatus } from "../../components/DashboardRouteStatus";
import { RouteStatusProvider } from "../../components/RouteStatusProvider";

export const instant = false;

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?from=/dashboard");
  }

  return (
    <RouteStatusProvider>
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome, {user.username}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Monitor current NH-44 conditions, route alerts, and quick helplines.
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

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DashboardRouteStatus />
        </div>
        <aside>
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
        </aside>
      </div>
    </div>
    </RouteStatusProvider>
  );
}
