import type { LatLon, RouteResponse } from "./types";

interface OsrmGeo {
  code?: string;
  routes?: {
    distance: number;
    duration: number;
    geometry?: { coordinates: [number, number][] };
  }[];
}

/** サーバー側の /api/route が使えない環境でも、ブラウザから直接 OSRM を叩く */
export async function fetchRouteDirect(
  from: LatLon,
  to: LatLon
): Promise<RouteResponse | null> {
  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${from.lon},${from.lat};${to.lon},${to.lat}` +
      `?overview=full&geometries=geojson&alternatives=false&steps=false`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as OsrmGeo;
    const route = data.routes?.[0];
    if (data.code !== "Ok" || !route) return null;
    return {
      mode: "driving",
      distanceKm: Math.round((route.distance / 1000) * 10) / 10,
      durationMin: Math.round(route.duration / 60),
      geometry: (route.geometry?.coordinates ?? []).map(
        ([lon, lat]) => [lat, lon] as [number, number]
      ),
      source: "osrm",
    };
  } catch {
    return null;
  }
}
