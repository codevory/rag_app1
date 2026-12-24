"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import "leaflet-defaulticon-compatibility";

export type Waypoint = {
  name: string;
  lat: number;
  lng: number;
};

type RouteMapProps = {
  waypoints: Waypoint[];
};

export default function RouteMap({ waypoints }: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initial = waypoints[0] ?? { lat: 33.2469, lng: 75.2424 };
    const map = L.map(el).setView([initial.lat, initial.lng], 9);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update markers and highlighted road path whenever waypoints change
  useEffect(() => {
    const activeMap = mapRef.current;
    const activeLayerGroup = layerGroupRef.current;
    if (!activeMap || !activeLayerGroup || waypoints.length === 0) return;

    const controller = new AbortController();
    activeLayerGroup.clearLayers();

    waypoints.forEach((point, index) => {
      const isStart = index === 0;
      const isEnd = index === waypoints.length - 1;
      const color = isStart ? "#10b981" : isEnd ? "#f59e0b" : "#94a3b8";
      const role = isStart ? "Start" : isEnd ? "Destination" : "Waypoint";

      L.circleMarker([point.lat, point.lng], {
        radius: isStart || isEnd ? 8 : 5,
        color: "#0f172a",
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      })
        .bindPopup(`<strong>${point.name}</strong><br/>${role}`)
        .addTo(activeLayerGroup);
    });

    async function drawRoute(map: L.Map, layerGroup: L.LayerGroup) {
      if (waypoints.length < 2) {
        map.setView([waypoints[0].lat, waypoints[0].lng], 12);
        return;
      }

      const coordString = waypoints.map((p) => `${p.lng},${p.lat}`).join(";");
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`;

      try {
        const res = await fetch(osrmUrl, { signal: controller.signal });
        if (!res.ok) throw new Error("Routing request failed");

        const data = await res.json();
        const coords: [number, number][] | undefined =
          data?.routes?.[0]?.geometry?.coordinates;

        if (!coords || coords.length === 0) {
          throw new Error("No route geometry");
        }

        const latLngs: L.LatLngExpression[] = coords.map(([lng, lat]) => [
          lat,
          lng,
        ]);

        const routeLine = L.polyline(latLngs, {
          color: "#f59e0b",
          weight: 5,
          opacity: 0.9,
        }).addTo(layerGroup);

        map.fitBounds(routeLine.getBounds(), { padding: [40, 40] });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        const fallbackLine = L.polyline(
          waypoints.map((p) => [p.lat, p.lng] as L.LatLngExpression),
          {
            color: "#f59e0b",
            weight: 3,
            dashArray: "6, 8",
            opacity: 0.8,
          },
        ).addTo(layerGroup);

        map.fitBounds(fallbackLine.getBounds(), { padding: [40, 40] });
      }
    }

    drawRoute(activeMap, activeLayerGroup);

    return () => controller.abort();
  }, [waypoints]);

  return (
    <div className="h-[420px] w-full overflow-hidden rounded-2xl border border-border">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
