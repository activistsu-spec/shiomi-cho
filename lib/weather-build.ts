import type { WeatherDay, WeatherHour, WeatherResponse } from "./types";

/**
 * Open-Meteo 有料プラン（後からの乗り換え先）用の組み立て。
 *
 * 乗り換えるときは config.json の weather_provider を "open-meteo-paid" に変え、
 * 環境変数 OPEN_METEO_API_KEY を設定する。呼び先は専用エンドポイント
 * customer-api.open-meteo.com（無料の api.open-meteo.com / marine-api.open-meteo.com
 * は使わない）。気象庁の予報JSONで作る間は、このファイルは /api/weather から
 * 呼ばれない。
 *
 * 潮位はここでは作らない。Open-Meteo Marine の sea_level_height_msl は
 * 潮位の代わりに使わない。潮位は /api/tide（気象庁潮位表）が返す。
 */

export interface OpenMeteoRaw {
  utc_offset_seconds?: number;
  timezone?: string;
  current?: Record<string, number>;
  hourly?: Record<string, (number | null)[]>;
  daily?: Record<string, (string | number | null)[]>;
}

export const FORECAST_PARAMS = {
  current: [
    "temperature_2m",
    "apparent_temperature",
    "relative_humidity_2m",
    "precipitation",
    "weather_code",
    "pressure_msl",
    "wind_speed_10m",
    "wind_direction_10m",
    "wind_gusts_10m",
  ],
  hourly: [
    "temperature_2m",
    "precipitation_probability",
    "weather_code",
    "wind_speed_10m",
    "wind_direction_10m",
    "wind_gusts_10m",
  ],
  daily: [
    "weather_code",
    "temperature_2m_max",
    "temperature_2m_min",
    "precipitation_probability_max",
    "wind_speed_10m_max",
    "wind_direction_10m_dominant",
    "sunrise",
    "sunset",
  ],
  marine: ["wave_height", "sea_surface_temperature"],
} as const;

export function openMeteoPaidUrls(lat: number, lon: number, apiKey: string) {
  const base = (process.env.OPEN_METEO_BASE_URL ?? "").trim() || "https://customer-api.open-meteo.com";
  const q = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: "Asia/Tokyo",
    wind_speed_unit: "ms",
    forecast_days: "7",
    apikey: apiKey,
  });
  return {
    forecast:
      `${base}/v1/forecast?${q.toString()}` +
      `&current=${FORECAST_PARAMS.current.join(",")}` +
      `&hourly=${FORECAST_PARAMS.hourly.join(",")}` +
      `&daily=${FORECAST_PARAMS.daily.join(",")}`,
    marine:
      `${base}/v1/marine?${q.toString()}` +
      `&cell_selection=sea` +
      `&hourly=${FORECAST_PARAMS.marine.join(",")}`,
  };
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export function buildWeatherPayload(
  f: OpenMeteoRaw,
  m: OpenMeteoRaw | null,
  lat: number,
  lon: number
): WeatherResponse {
  const times = (f.hourly?.time as unknown as string[]) ?? [];
  const marineTimes = (m?.hourly?.time as unknown as string[]) ?? [];
  const marineIdx = new Map<string, number>();
  marineTimes.forEach((t, i) => marineIdx.set(t, i));

  const fh = f.hourly ?? {};
  const mh = m?.hourly ?? {};

  const hourly: WeatherHour[] = times.map((t, i) => {
    const mi = marineIdx.get(t);
    return {
      t,
      temp: num(fh.temperature_2m?.[i]),
      wind: num(fh.wind_speed_10m?.[i]),
      windDir: num(fh.wind_direction_10m?.[i]),
      gust: num(fh.wind_gusts_10m?.[i]),
      precipProb: num(fh.precipitation_probability?.[i]),
      code: num(fh.weather_code?.[i]),
      wave: mi === undefined ? null : num(mh.wave_height?.[mi]),
      seaLevel: null,
    };
  });

  const offset = f.utc_offset_seconds ?? 32400;
  const nowLocal = new Date(Date.now() + offset * 1000).toISOString().slice(0, 16);

  const d = f.daily ?? {};
  const daily: WeatherDay[] = ((d.time as unknown as string[]) ?? []).map((date, i) => {
    const dayWave = hourly.filter((h) => h.t.slice(0, 10) === date && h.wave != null);
    return {
      date,
      code: num(d.weather_code?.[i]),
      tempMax: num(d.temperature_2m_max?.[i]),
      tempMin: num(d.temperature_2m_min?.[i]),
      precipProb: num(d.precipitation_probability_max?.[i]),
      windMax: num(d.wind_speed_10m_max?.[i]),
      windDir: num(d.wind_direction_10m_dominant?.[i]),
      waveMax: dayWave.length ? Math.max(...dayWave.map((h) => h.wave as number)) : null,
      sunrise: (d.sunrise?.[i] as string) ?? null,
      sunset: (d.sunset?.[i] as string) ?? null,
    };
  });

  const cur = f.current ?? {};
  const nowHour = hourly.find((h) => h.t.slice(0, 13) === nowLocal.slice(0, 13)) ?? hourly[0];
  const seaTempIdx = marineIdx.get(nowHour?.t ?? "");

  return {
    location: { lat, lon },
    updatedAt: new Date().toISOString(),
    current: {
      temp: num(cur.temperature_2m),
      apparent: num(cur.apparent_temperature),
      humidity: num(cur.relative_humidity_2m),
      pressure: num(cur.pressure_msl),
      wind: num(cur.wind_speed_10m),
      windDir: num(cur.wind_direction_10m),
      gust: num(cur.wind_gusts_10m),
      code: num(cur.weather_code),
      precip: num(cur.precipitation),
      wave: nowHour?.wave ?? null,
      seaTemp: seaTempIdx === undefined ? null : num(mh.sea_surface_temperature?.[seaTempIdx]),
    },
    hourly,
    daily,
    tide: null,
    tideAvailable: false,
  };
}
