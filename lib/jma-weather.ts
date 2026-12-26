import type {
  JmaForecastDay,
  JmaSubarea,
  JmaWeatherResponse,
  JmaWeeklyDay,
} from "./types";

/**
 * 気象庁の予報JSON（JMA forecast）から天気を作る。
 *
 * 取得先: https://www.jma.go.jp/bosai/forecast/data/forecast/{area}.json
 * 公式のAPIではない。URLや中身が予告なく変わることがある。
 * 気象庁ホームページのコンテンツは、公共データ利用規約（第1.0版）に準拠し、
 * 出典の記載と、加工した場合の編集責任の明記を条件に、商用利用もできる。
 *
 * 予報区コード（area）は、府県予報区（地方気象台）のコード。
 * 北海道は 011000（宗谷）・012000（上川・留萌）・013000（網走・北見・紋別）・
 * 014100（釧路・根室・十勝）・015000（胆振・日高）・016000（石狩・空知・後志）・
 * 017000（渡島・檜山）の7つ。014030（十勝）は単独のJSONがなく、014100に含まれる。
 * 3日予報は一次細分区（subarea、例：014020 釧路地方）ごと、週間予報は予報区ごと。
 * 気温は代表地点（都市）の値で、一次細分区ごとに決まる。
 */

export const JMA_FORECAST_URL = (area: string) =>
  `https://www.jma.go.jp/bosai/forecast/data/forecast/${area}.json`;

/** 予報区コード（府県予報区）の一覧（北海道のみ） */
export const JMA_AREA_NAMES: Record<string, string> = {
  "011000": "宗谷地方",
  "012000": "上川・留萌地方",
  "013000": "網走・北見・紋別地方",
  "014100": "釧路・根室・十勝地方",
  "015000": "胆振・日高地方",
  "016000": "石狩・空知・後志地方",
  "017000": "渡島・檜山地方",
};

/** 気温の代表地点（都市コード→一次細分区コード） */
const TEMP_CITY_TO_SUBAREA: Record<string, { city: string; subarea: string }> = {
  "11016": { city: "稚内", subarea: "011000" },
  "12442": { city: "旭川", subarea: "012010" },
  "13277": { city: "留萌", subarea: "012020" },
  "17341": { city: "網走", subarea: "013010" },
  "17521": { city: "北見", subarea: "013020" },
  "17112": { city: "紋別", subarea: "013030" },
  "19432": { city: "釧路", subarea: "014020" },
  "18273": { city: "根室", subarea: "014010" },
  "20432": { city: "帯広", subarea: "014030" },
  "21323": { city: "室蘭", subarea: "015010" },
  "22327": { city: "浦河", subarea: "015020" },
  "14163": { city: "札幌", subarea: "016010" },
  "15356": { city: "岩見沢", subarea: "016020" },
  "16217": { city: "倶知安", subarea: "016030" },
  "23232": { city: "函館", subarea: "017010" },
  "24217": { city: "江差", subarea: "017020" },
};

interface JmaArea {
  area: { name: string; code: string };
  weatherCodes?: string[];
  weathers?: string[];
  winds?: string[];
  waves?: string[];
  pops?: string[];
  temps?: string[];
  tempsMin?: string[];
  tempsMax?: string[];
  reliabilities?: string[];
}

interface JmaTimeSeries {
  timeDefines: string[];
  areas: JmaArea[];
}

interface JmaForecastJson {
  publishingOffice: string;
  reportDatetime: string;
  timeSeries: JmaTimeSeries[];
}

function num(v: string | undefined | null): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function pickArea(ts: JmaTimeSeries, code: string): JmaArea | null {
  return ts.areas.find((a) => a.area.code === code) ?? null;
}

/** 気温の時系列から、現在に最も近い過去の値を「現在の気温の目安」とする */
function currentTempOf(temps: { t: string; value: number | null }[]): number | null {
  const now = Date.now();
  let best: { t: string; value: number | null } | null = null;
  for (const e of temps) {
    const ms = Date.parse(e.t);
    if (Number.isNaN(ms) || e.value == null) continue;
    if (ms <= now && (!best || ms > Date.parse(best.t))) best = e;
  }
  if (best) return best.value;
  const first = temps.find((e) => e.value != null);
  return first?.value ?? null;
}

export function buildJmaWeatherResponse(
  raw: JmaForecastJson[],
  area: string,
  subareaCode?: string
): JmaWeatherResponse {
  const three = raw[0];
  const weekly = raw[1];
  if (!three || !weekly) throw new Error("気象庁の予報JSONの形が想定と違います");

  const subareas: JmaSubarea[] = (three.timeSeries[0]?.areas ?? []).map((a) => ({
    code: a.area.code,
    name: a.area.name,
  }));
  if (subareas.length === 0) throw new Error("気象庁の予報JSONに一次細分区がありません");

  const subarea = subareaCode && subareas.some((s) => s.code === subareaCode)
    ? subareaCode
    : subareas[0].code;
  const subareaName = subareas.find((s) => s.code === subarea)?.name ?? "";

  const w0 = three.timeSeries[0];
  const p0 = three.timeSeries[1];
  const t0 = three.timeSeries[2];
  const wArea = pickArea(w0, subarea);
  const pArea = p0 ? pickArea(p0, subarea) : null;
  // 気温は代表地点（都市）の値。一次細分区に対応する都市を選ぶ。
  const tempArea = t0
    ? t0.areas.find((a) => TEMP_CITY_TO_SUBAREA[a.area.code]?.subarea === subarea) ??
      t0.areas[0] ??
      null
    : null;
  const tempCity = tempArea
    ? TEMP_CITY_TO_SUBAREA[tempArea.area.code]?.city ?? tempArea.area.name
    : "";

  const dates = w0.timeDefines.map((t) => t.slice(0, 10));
  const popsTimes = p0?.timeDefines ?? [];
  const tempsTimes = t0?.timeDefines ?? [];
  // 降水確率・気温の時系列は今日＋明日をまたぐので、日付ごとに分ける
  const popsByDay = new Map<string, { t: string; value: number | null }[]>();
  popsTimes.forEach((t, j) => {
    const d = t.slice(0, 10);
    const arr = popsByDay.get(d) ?? [];
    arr.push({ t, value: num(pArea?.pops?.[j]) });
    popsByDay.set(d, arr);
  });
  const tempsByDay = new Map<string, { t: string; value: number | null }[]>();
  tempsTimes.forEach((t, i) => {
    const d = t.slice(0, 10);
    const arr = tempsByDay.get(d) ?? [];
    arr.push({ t, value: num(tempArea?.temps?.[i]) });
    tempsByDay.set(d, arr);
  });
  const tempsAll: { t: string; value: number | null }[] = tempsTimes.map((t, i) => ({
    t,
    value: num(tempArea?.temps?.[i]),
  }));

  const forecast: JmaForecastDay[] = dates.map((date, i) => ({
    date,
    weatherCode: num(wArea?.weatherCodes?.[i]),
    weather: wArea?.weathers?.[i] ?? null,
    wind: wArea?.winds?.[i] ?? null,
    waves: wArea?.waves?.[i] ?? null,
    pops: popsByDay.get(date) ?? [],
    temps: tempsByDay.get(date) ?? [],
  }));

  const wWeek = weekly.timeSeries[0];
  const tWeek = weekly.timeSeries[1];
  const weekArea = wWeek.areas[0] ?? null;
  const weekTempArea = tWeek?.areas[0] ?? null;
  const weeklyDays: JmaWeeklyDay[] = (wWeek.timeDefines ?? []).map((t, i) => ({
    date: t.slice(0, 10),
    weatherCode: num(weekArea?.weatherCodes?.[i]),
    pop: num(weekArea?.pops?.[i]),
    tempMin: num(weekTempArea?.tempsMin?.[i]),
    tempMax: num(weekTempArea?.tempsMax?.[i]),
    reliability: weekArea?.reliabilities?.[i] ?? null,
  }));

  return {
    provider: "jma",
    area,
    areaName: JMA_AREA_NAMES[area] ?? three.publishingOffice ?? "",
    subarea,
    subareaName,
    source: "気象庁ホームページ",
    source_url: JMA_FORECAST_URL(area),
    updatedAt: three.reportDatetime,
    tempCity,
    currentTemp: currentTempOf(tempsAll),
    forecast,
    weekly: weeklyDays,
    subareas,
  };
}
