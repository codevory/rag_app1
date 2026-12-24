// src/components/MapWrapper.tsx
"use client";

import dynamic from "next/dynamic";
import type { Waypoint } from "./RouteMap";

const RouteMap = dynamic(() => import("./RouteMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] w-full items-center justify-center rounded-2xl border border-border bg-surface text-sm text-muted">
      Loading route map...
    </div>
  ),
});

export function MapWrapper({ waypoints }: { waypoints: Waypoint[] }) {
  return <RouteMap waypoints={waypoints} />;
}
