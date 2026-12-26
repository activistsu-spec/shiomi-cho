import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { cacheGet, cacheSet } from "@/lib/api-cache";
import type { TideExtreme, TideInfo, TidePoint } from "@/lib/types";

export const dynamic = "force-dynamic";

const SOURCE = "気象庁 潮位表";
const SOURCE_URL = "https://www.data.jma.go.jp/kaiyou/db/tide/suisan/";
const NOTE =
  "気象庁潮位表の天文潮位の予測値です。実測値とは異なります。釣行判断は海上保安庁の潮汐表・気象庁の海上予報・現地の海況で確認してください。";

/** 設計書の例（station=苫小牧）など、観測点名の別名を受け付ける */
const STATION_ALIASES: Record<string, string> = {
  苫小牧: "苫小牧東",
};

interface TideDay {
  hourly: number[];
  high: { t: string; h: number }[];
  low: { t: string; h: number }[];
  moonAge: number;
  moonPhase: string;
  moonIllum: number;
  tideName: string;
  tideScore: number;
}

interface TideYearFile {
  year: number;
  stations: Record<string, { code: string; days: Record<string, TideDay> }>;
}

const yearCache = new Map<number, Promise<TideYearFile>>();

function loadYear(year: number): Promise<TideYearFile> {
  const hit = yearCache.get(year);
  if (hit) return hit;
  const dir = (process.env.TIDE_DATA_DIR ?? "").trim() || path.join(process.cwd(), "data", "generated");
  const p = path.join(dir, `tide-${year}.json`);
  const promise = fs.readFile(p, "utf8").then((raw) => JSON.parse(raw) as TideYearFile);
  yearCache.set(year, promise);
  promise.catch(() => yearCache.delete(year));
  return promise;
}

function jstParts(d: Date): { date: string; hour: number } {
  const jst = new Date(d.getTime() + 9 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${jst.getUTCFullYear()}-${p(jst.getUTCMonth() + 1)}-${p(jst.getUTCDate())}`,
    hour: jst.getUTCHours(),
  };
}

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const rawStation = (url.searchParams.get("station") ?? "").trim();
  if (!rawStation) {
    return NextResponse.json({ error: "station が必要です" }, { status: 400 });
  }
  const station = STATION_ALIASES[rawStation] ?? rawStation;

  const now = new Date();
  const { date: today, hour } = jstParts(now);
  const cacheKey = `tide:${station}:${today}:${hour}`;
  const cached = cacheGet<TideInfo>(cacheKey);
  if (cached) return NextResponse.json(cached);

  // 48時間分は、今日・明日・明後日の3日分にまたがることがある
  const dates = [today, addDays(today, 1), addDays(today, 2)];
  const years = [...new Set(dates.map((d) => Number(d.slice(0, 4))))];

  let files: TideYearFile[];
  try {
    files = await Promise.all(years.map((y) => loadYear(y)));
  } catch (err) {
    return NextResponse.json(
      { error: "潮位データ（気象庁潮位表）を読み込めませんでした", detail: String(err).slice(0, 200) },
      { status: 502 }
    );
  }

  const byDate = new Map<string, TideDay>();
  for (const f of files) {
    const st = f.stations[station];
    if (!st) continue;
    for (const [d, day] of Object.entries(st.days)) byDate.set(d, day);
  }
  if (byDate.size === 0) {
    return NextResponse.json({ error: `観測点「${station}」の潮位データがありません` }, { status: 404 });
  }

  const startMs = Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10)), hour) ;
  const points: TidePoint[] = [];
  for (let i = 0; i < 48; i++) {
    const ms = startMs + i * 3600 * 1000;
    const d = new Date(ms);
    const p = (n: number) => String(n).padStart(2, "0");
    const date = `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
    const h = d.getUTCHours();
    const day = byDate.get(date);
    const cm = day?.hourly[h];
    if (cm == null) continue;
    points.push({ t: `${date}T${p(h)}:00`, h: Math.round(cm) / 100 });
  }
  if (points.length === 0) {
    return NextResponse.json({ error: "潮位データがありません" }, { status: 502 });
  }

  const endMs = startMs + 48 * 3600 * 1000;
  const extremes: TideExtreme[] = [];
  for (const date of dates) {
    const day = byDate.get(date);
    if (!day) continue;
    for (const [list, type] of [
      [day.high, "high"],
      [day.low, "low"],
    ] as const) {
      for (const e of list) {
        const [hh, mm] = e.t.split(":").map(Number);
        const tMs = Date.UTC(
          Number(date.slice(0, 4)),
          Number(date.slice(5, 7)) - 1,
          Number(date.slice(8, 10)),
          hh,
          mm
        );
        if (tMs < startMs || tMs > endMs) continue;
        extremes.push({
          t: `${date}T${e.t}`,
          hours: hh + mm / 60,
          h: Math.round(e.h) / 100,
          type,
        });
      }
    }
  }
  extremes.sort((a, b) => (a.t < b.t ? -1 : 1));

  const todayDay = byDate.get(today);
  const todayRange =
    todayDay && todayDay.hourly.length
      ? Math.round((Math.max(...todayDay.hourly) - Math.min(...todayDay.hourly)) / 100 * 100) / 100
      : null;

  const payload: TideInfo = {
    station,
    source: SOURCE,
    source_url: SOURCE_URL,
    note: NOTE,
    points,
    extremes,
    todayRange,
    moonAge: todayDay?.moonAge ?? 0,
    moonPhase: todayDay?.moonPhase ?? "",
    moonIllum: todayDay?.moonIllum ?? 0,
    tideName: todayDay?.tideName ?? "",
    tideScore: todayDay?.tideScore ?? 0,
  };
  cacheSet(cacheKey, payload);
  return NextResponse.json(payload);
}
