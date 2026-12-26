import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { cacheGet, cacheSet, fetchJson, parseLatLon } from "@/lib/api-cache";
import { buildJmaWeatherResponse, JMA_AREA_NAMES, JMA_FORECAST_URL } from "@/lib/jma-weather";
import { buildWeatherPayload, openMeteoPaidUrls, type OpenMeteoRaw } from "@/lib/weather-build";
import type { JmaWeatherResponse, WeatherResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

interface AppConfig {
  weather_provider?: string;
}

let configCache: Promise<AppConfig> | null = null;

function loadConfig(): Promise<AppConfig> {
  if (!configCache) {
    const p = path.join(process.cwd(), "config.json");
    configCache = fs
      .readFile(p, "utf8")
      .then((raw) => JSON.parse(raw) as AppConfig)
      .catch(() => ({ weather_provider: "jma-forecast" }));
  }
  return configCache;
}

function isAreaCode(v: string | null): v is string {
  return !!v && /^\d{6}$/.test(v) && v in JMA_AREA_NAMES;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const config = await loadConfig();
  const provider = (config.weather_provider ?? "jma-forecast").trim();

  // --- 後からの乗り換え先：Open-Meteo有料プラン ---
  // config.json の weather_provider を "open-meteo-paid" に変え、
  // OPEN_METEO_API_KEY を設定すると、こちらが使われる。
  if (provider === "open-meteo-paid") {
    const apiKey = (process.env.OPEN_METEO_API_KEY ?? "").trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "天気のAPIキーが未設定です。OPEN_METEO_API_KEY を設定してください。" },
        { status: 503 }
      );
    }
    const loc = parseLatLon(url);
    if (!loc) {
      return NextResponse.json({ error: "lat / lon が不正です" }, { status: 400 });
    }
    const key = `w:om:${loc.lat.toFixed(3)}:${loc.lon.toFixed(3)}`;
    const cached = cacheGet<WeatherResponse>(key);
    if (cached) return NextResponse.json(cached);
    const { forecast, marine } = openMeteoPaidUrls(loc.lat, loc.lon, apiKey);
    const [forecastRes, marineRes] = await Promise.allSettled([
      fetchJson<OpenMeteoRaw>(forecast),
      fetchJson<OpenMeteoRaw>(marine, 15000),
    ]);
    if (forecastRes.status === "rejected") {
      return NextResponse.json(
        { error: "天気データを取得できませんでした", detail: String(forecastRes.reason).slice(0, 200) },
        { status: 502 }
      );
    }
    const payload = buildWeatherPayload(
      forecastRes.value,
      marineRes.status === "fulfilled" ? marineRes.value : null,
      loc.lat,
      loc.lon
    );
    cacheSet(key, payload);
    return NextResponse.json({ ...payload, provider: "open-meteo-paid" });
  }

  // --- 気象庁の予報JSON（既定）---
  const area = url.searchParams.get("area");
  if (!isAreaCode(area)) {
    return NextResponse.json(
      { error: "area が不正です。北海道の予報区コード（例：014100）を指定してください。" },
      { status: 400 }
    );
  }
  const subarea = url.searchParams.get("subarea") ?? "";
  const subareaOk = /^\d{6}$/.test(subarea) ? subarea : undefined;

  const key = `w:jma:${area}:${subareaOk ?? "-"}`;
  const cached = cacheGet<JmaWeatherResponse>(key);
  if (cached) return NextResponse.json(cached);

  let raw: unknown;
  try {
    raw = await fetchJson<unknown>(JMA_FORECAST_URL(area));
  } catch (err) {
    return NextResponse.json(
      { error: "天気データを取得できませんでした", detail: String(err).slice(0, 200) },
      { status: 502 }
    );
  }

  try {
    const payload = buildJmaWeatherResponse(raw as Parameters<typeof buildJmaWeatherResponse>[0], area, subareaOk);
    cacheSet(key, payload);
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      { error: "天気データを取得できませんでした", detail: String(err).slice(0, 200) },
      { status: 502 }
    );
  }
}
