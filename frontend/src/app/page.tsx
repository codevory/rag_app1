import Link from "next/link";
import {
  BellRing,
  CloudLightning,
  Compass,
  Layers,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  AlertSignupForm,
  HelplineCards,
  LiveCorridorPreview,
  SectorExplorer,
} from "../components/LandingInteractive";
import { RouteStatusProvider } from "../components/RouteStatusProvider";

const FEATURES = [
  {
    icon: Layers,
    title: "All Updates in One Place",
    desc: "Traffic Police advisories, weather alerts, and tunnel updates merged into a single dashboard.",
  },
  {
    icon: BellRing,
    title: "Critical Alert Priority",
    desc: "Surface landslides, shooting stones, and sudden closures immediately—no noise.",
  },
  {
    icon: CloudLightning,
    title: "Weather + Road Context",
    desc: "Pair rain and snowfall risk directly with the stretch you are about to cross.",
  },
  {
    icon: Compass,
    title: "Sector-Wise Clarity",
    desc: "Check Udhampur–Chenani, Ramban–Banihal, and Banihal–Qazigund separately.",
  },
  {
    icon: ShieldCheck,
    title: "Official Helplines",
    desc: "Direct one-tap access to TCU Jammu, Ramban, Srinagar, and 112 emergency services.",
  },
  {
    icon: Smartphone,
    title: "Built for Low Signal",
    desc: "Fast, lightweight pages designed to load reliably on mountain highway connections.",
  },
];

export default function HomePage() {
  return (
    <RouteStatusProvider>
    <div className="bg-background text-foreground">
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-brand/30 bg-amber-brand/10 px-3 py-1 text-xs font-semibold text-amber-brand">
              NH-44 • Jammu–Srinagar Corridor
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              One place for every{" "}
              <span className="text-amber-brand">NH-44</span> safety alert.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Stop juggling between Twitter/X threads, WhatsApp forwards, and
              weather apps. SafeRoute 44 brings highway status, landslide
              warnings, and official TCU helplines together in one clean
              dashboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/#alerts"
                className="rounded-lg bg-amber-brand px-5 py-3 text-sm font-semibold text-slate-950 transition hover:opacity-90"
              >
                Get Live Alerts
              </Link>
              <Link
                href="/#sectors"
                className="rounded-lg border border-border bg-surface px-5 py-3 text-sm font-semibold text-foreground transition hover:bg-elevated"
              >
                Explore Sectors
              </Link>
            </div>
          </div>

          {/* Interactive Live Preview Card */}
          <LiveCorridorPreview />
        </div>
      </section>

      {/* Sector Explorer Tabs */}
      <SectorExplorer />

      {/* Features Grid */}
      <section
        id="features"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-10 max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Built for travelers, not scrolling
          </h2>
          <p className="mt-2 text-muted">
            Everything you actually need before driving between Jammu and
            Srinagar.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-border bg-surface p-6 transition hover:border-amber-brand/40"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-amber-brand/15 text-amber-brand">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold text-foreground">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Official TCU Helplines */}
      <HelplineCards />

      {/* Alert Signup CTA */}
      <AlertSignupForm />
    </div>
    </RouteStatusProvider>
  );
}
