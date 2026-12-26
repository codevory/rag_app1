"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ShieldAlert } from "lucide-react";
import { siteConfig } from "../config/site";
import { ThemeToggle } from "./ThemeToggle";
import { logoutAction } from "../app/login/actions";

type AuthStatus = "checking" | "signed-in" | "signed-out" | "unavailable";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");
  const [authCheck, setAuthCheck] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/auth/me", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((response) => {
        if (!controller.signal.aborted) {
          setAuthStatus(response.ok ? "signed-in" : "signed-out");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setAuthStatus("unavailable");
        }
      });

    return () => controller.abort();
  }, [pathname, authCheck]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 font-bold tracking-tight text-foreground"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-brand text-slate-950 shadow-sm">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <span className="text-lg">
            SafeRoute <span className="text-amber-brand">44</span>
          </span>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-6 md:flex">
          {siteConfig.navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition hover:text-amber-brand ${
                  isActive ? "text-amber-brand" : "text-muted"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions (Desktop) */}
        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          {authStatus === "signed-in" ? (
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-elevated"
              >
                Sign out
              </button>
            </form>
          ) : authStatus === "unavailable" ? (
            <button
              type="button"
              onClick={() => {
                setAuthStatus("checking");
                setAuthCheck((current) => current + 1);
              }}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-elevated"
            >
              Retry session
            </button>
          ) : (
            <Link
              href="/login"
              aria-disabled={authStatus === "checking"}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-elevated"
            >
              {authStatus === "checking" ? "Checking…" : "Sign in"}
            </Link>
          )}
          <Link
            href="/#alerts"
            className="rounded-lg bg-amber-brand px-4 py-2 text-sm font-semibold text-slate-950 transition hover:opacity-90"
          >
            Get Alerts
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Slide-down Menu */}
      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-2">
            {siteConfig.navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-elevated"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            {authStatus === "signed-in" ? (
              <form action={logoutAction}>
                <button
                  type="submit"
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-lg border border-border bg-background py-2.5 text-center text-sm font-medium text-foreground"
                >
                  Sign out
                </button>
              </form>
            ) : authStatus === "unavailable" ? (
              <button
                type="button"
                onClick={() => {
                  setAuthStatus("checking");
                  setAuthCheck((current) => current + 1);
                }}
                className="w-full rounded-lg border border-border bg-background py-2.5 text-center text-sm font-medium text-foreground"
              >
                Retry session
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full rounded-lg border border-border bg-background py-2.5 text-center text-sm font-medium text-foreground"
              >
                {authStatus === "checking" ? "Checking session…" : "Sign in"}
              </Link>
            )}
            <Link
              href="/#alerts"
              onClick={() => setMobileOpen(false)}
              className="w-full rounded-lg bg-amber-brand py-2.5 text-center text-sm font-semibold text-slate-950"
            >
              Get Live Alerts
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
