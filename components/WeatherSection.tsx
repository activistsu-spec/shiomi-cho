"use client";

import TideChart from "./TideChart";
import WeatherIcon from "./WeatherIcon";
import { tideNameHint, jstNowLocal } from "@/lib/tide";
import type { JmaWeatherResponse, TideInfo } from "@/lib/types";

interface Props {
  weather: JmaWeatherResponse | null;
  weatherLoading: boolean;
  weatherError: string | null;
  tide: TideInfo | null;
  tideError: string | null;
}

function weekdayJa(date: string): string {
  const dt = new Date(`${date}T00:00:00Z`);
  return ["日", "月", "火", "水", "木", "金", "土"][dt.getUTCDay()];
}

function dayLabel(date: string, idx: number): React.ReactNode {
  const dt = new Date(`${date}T00:00:00Z`);
  const wd = weekdayJa(date);
  return (
    <>
      {dt.getUTCMonth() + 1}/{dt.getUTCDate()}
      <span className={`ml-0.5 text-[9px] ${wd === "日" ? "text-signal" : wd === "土" ? "text-teal" : "text-ink-3"}`}>
        {wd}
      </span>
      {idx === 0 && <span className="ml-1 text-[9px] text-ink-3">今日</span>}
    </>
  );
}

export default function WeatherSection({ weather, weatherLoading, weatherError, tide, tideError }: Props) {
  if (weatherLoading) {
    return (
      <section aria-labelledby="weather-heading">
        <h3 id="weather-heading" className="eyebrow">潮と天気</h3>
        <div className="mt-3 h-[120px] border border-rule bg-paper-2/60 animate-pulse" />
        <p className="mt-2 text-[11px] text-ink-3">気象・潮位を取得しています…</p>
      </section>
    );
  }

  const nowLocal = jstNowLocal();

  return (
    <section aria-labelledby="weather-heading">
      <div className="flex items-baseline justify-between">
        <h3 id="weather-heading" className="eyebrow">潮と天気</h3>
        <span className="text-[10px] text-ink-3">気象庁 潮位表・気象庁ホームページ</span>
      </div>

      {/* --- 潮位（気象庁 潮位表）--- */}
      {tide ? (
        <>
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <span className="px-1.5 py-0.5 bg-ink text-paper-2 text-[11px] font-semibold rounded-[1px]">
              {tide.tideName}
            </span>
            <span className="text-[11px] text-ink-2">
              {tide.moonPhase}・月齢 <span className="num">{tide.moonAge.toFixed(1)}</span>
            </span>
            <span className="ml-auto text-[10px] text-ink-3">
              潮位差 <span className="num">{(tide.todayRange ?? 0).toFixed(2)}m</span>
            </span>
          </div>
          <p className="mt-1 text-[10.5px] text-ink-3">{tideNameHint(tide.tideName)}</p>

          <div className="mt-2 border border-rule bg-paper-2/70 px-2 pt-1 pb-0.5">
            <TideChart points={tide.points} extremes={tide.extremes} nowLocal={nowLocal} />
          </div>

          {tide.extremes.length > 0 && (
            <div className="mt-2 grid grid-cols-4 gap-px bg-rule border border-rule">
              {tide.extremes.slice(0, 4).map((e, i) => (
                <div key={i} className="bg-paper-2 px-1.5 py-1.5 text-center">
                  <div className={`text-[9px] ${e.type === "high" ? "text-gold" : "text-ink-3"}`}>
                    {e.type === "high" ? "満潮" : "干潮"}
                  </div>
                  <div className="num text-[12px] leading-tight">{e.t.slice(11, 16)}</div>
                  <div className="num text-[9px] text-ink-3">{e.h.toFixed(2)}m</div>
                </div>
              ))}
            </div>
          )}
          <p className="mt-1.5 text-[10px] text-ink-3">
            最寄り潮位観測点：{tide.station}（{tide.source}）
          </p>
        </>
      ) : (
        <div className="mt-2 border border-dashed border-rule p-3 text-[11.5px] text-ink-2">
          {tideError ?? "潮位データがありません"}
        </div>
      )}

      {/* --- 天気（気象庁 予報JSON）--- */}
      {weatherError || !weather ? (
        <div className="mt-4 border border-signal/40 bg-signal/5 p-3 text-[11.5px] text-ink">
          <p className="font-semibold text-signal">天気を取得できませんでした</p>
          <p className="mt-1 text-ink-2">{weatherError ?? "時間をおいて再度お試しください。"}</p>
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-2">
            <span className="text-[10px] font-semibold tracking-wider text-ink-2">現在のコンディション</span>
            <span className="flex-1 h-px bg-rule" />
            <span className="text-[9px] text-ink-3 num">{nowLocal.slice(11, 16)} JST</span>
          </div>

          <div className="mt-2 flex items-center gap-3">
            <WeatherIcon code={weather.forecast[0]?.weatherCode ?? null} size={34} className="text-teal" />
            <div>
              <div className="num text-[26px] leading-none">
                {weather.currentTemp != null ? Math.round(weather.currentTemp) : "—"}
                <span className="text-[12px] align-top">°C</span>
              </div>
              <div className="text-[10px] text-ink-2 mt-0.5">
                {weather.forecast[0]?.weather ?? "—"}
                {weather.tempCity ? `（${weather.tempCity}の気温）` : ""}
              </div>
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-ink-2">
            風：{weather.forecast[0]?.wind ?? "—"}
            {weather.forecast[0]?.waves ? ` ／ 波：${weather.forecast[0].waves}` : ""}
          </p>
          <p className="mt-0.5 text-[10px] text-ink-3">
            {weather.subareaName}（{weather.areaName}）の予報
          </p>

          {/* 3日予報 */}
          <div className="mt-4 flex items-center gap-2">
            <span className="text-[10px] font-semibold tracking-wider text-ink-2">3日予報</span>
            <span className="flex-1 h-px bg-rule" />
          </div>
          <ul className="divide-y divide-rule/70">
            {weather.forecast.map((d, idx) => (
              <li key={d.date} className="py-1.5 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="num text-ink-2 w-[46px] shrink-0">{dayLabel(d.date, idx)}</span>
                  <WeatherIcon code={d.weatherCode} size={18} className="text-ink-2 shrink-0" />
                  <span className="min-w-0 flex-1">{d.weather ?? "—"}</span>
                </div>
                <div className="mt-0.5 pl-[54px] text-[10.5px] text-ink-2 space-y-0.5">
                  {d.wind && <p>風：{d.wind}</p>}
                  {d.waves && <p>波：{d.waves}</p>}
                  {d.pops.length > 0 && (
                    <p>
                      降水確率：{d.pops.map((p) => `${p.t.slice(11, 13)}時 ${p.value ?? "—"}%`).join("・")}
                    </p>
                  )}
                  {d.temps.length > 0 && (
                    <p className="text-ink-3">
                      気温：{d.temps.map((t) => `${t.t.slice(11, 13)}時 ${t.value != null ? Math.round(t.value) : "—"}℃`).join("・")}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* 週間予報 */}
          <div className="mt-4 flex items-center gap-2">
            <span className="text-[10px] font-semibold tracking-wider text-ink-2">週間</span>
            <span className="flex-1 h-px bg-rule" />
          </div>
          <ul className="divide-y divide-rule/70">
            {weather.weekly.map((d) => (
              <li key={d.date} className="py-1.5 grid grid-cols-[46px_24px_1fr_auto] items-center gap-2 text-[11px]">
                <span className="num text-ink-2">{dayLabel(d.date, -1)}</span>
                <WeatherIcon code={d.weatherCode} size={18} className="text-ink-2" />
                <span className="text-ink-3 text-[10px]">
                  {d.pop != null ? `降水 ${d.pop}%` : ""}
                  {d.reliability ? `（信頼度 ${d.reliability}）` : ""}
                </span>
                <span className="num text-right">
                  <span className="text-signal">{d.tempMax != null ? Math.round(d.tempMax) : "—"}</span>
                  <span className="text-ink-3"> / </span>
                  <span className="text-teal">{d.tempMin != null ? Math.round(d.tempMin) : "—"}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[10px] text-ink-3">
            週間予報の気温は{weather.tempCity ? `${weather.tempCity}の` : ""}最高・最低気温です。
            風速（m/s）・突風・水温・気圧・湿度は気象庁の予報JSONにないため表示しません。
          </p>
          {weather.updatedAt && (
            <p className="mt-1 text-[10px] text-ink-3">
              更新：{weather.updatedAt.replace("T", " ").slice(0, 16)}（出典：{weather.source}）
            </p>
          )}
        </>
      )}
    </section>
  );
}
