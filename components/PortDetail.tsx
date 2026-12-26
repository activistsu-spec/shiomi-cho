"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FishSection from "./FishSection";
import AdviceSection from "./AdviceSection";
import WeatherSection from "./WeatherSection";
import RouteSection from "./RouteSection";
import WindTideButton from "./WindTideButton";
import { formatCoord, formatKm, haversineKm } from "@/lib/geo";
import { fetchRouteDirect } from "@/lib/route-client";
import { portTitle, portTypeLabel, banLabels } from "@/lib/port";
import { regionName, seasonMatches } from "@/lib/fish";
import type { FishDataset, JmaWeatherResponse, LatLon, Port, RouteResponse, TideInfo } from "@/lib/types";

interface Props {
  port: Port;
  fish: FishDataset | null;
  me: LatLon | null;
  month: number;
  currentMonth: number;
  onMonthChange: (m: number) => void;
  onResetMonth: () => void;
  onClose: () => void;
  onRouteGeometry: (geo: [number, number][] | null) => void;
  locating: boolean;
  locationError: string | null;
  onRequestLocation: () => void;
  windtideUrl?: string;
}

export default function PortDetail({
  port,
  fish,
  me,
  month,
  currentMonth,
  onMonthChange,
  onResetMonth,
  onClose,
  onRouteGeometry,
  locating,
  locationError,
  onRequestLocation,
  windtideUrl,
}: Props) {
  const [weather, setWeather] = useState<JmaWeatherResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [tide, setTide] = useState<TideInfo | null>(null);
  const [tideError, setTideError] = useState<string | null>(null);
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [showRoute, setShowRoute] = useState(false);
  const [routeNonce, setRouteNonce] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const straightKm = useMemo(() => (me ? haversineKm(me, { lat: port.la, lon: port.lo }) : null), [me, port.la, port.lo]);
  const matches = useMemo(() => seasonMatches(fish, port.r, month), [fish, port.r, month]);

  // 天気（気象庁の予報JSON）。ブラウザ直取得のフォールバックは作らない。
  useEffect(() => {
    setWeather(null);
    setWeatherError(null);
    setWeatherLoading(true);
    const ctrl = new AbortController();
    abortRef.current?.abort();
    abortRef.current = ctrl;

    const load = async () => {
      try {
        const params = new URLSearchParams({ area: port.forecast_area ?? "" });
        if (port.forecast_subarea) params.set("subarea", port.forecast_subarea);
        const r = await fetch(`/api/weather?${params.toString()}`, { signal: ctrl.signal });
        const json = (await r.json()) as { error?: string };
        if (!r.ok) {
          if (!ctrl.signal.aborted) {
            setWeatherError(json.error ?? "天気を取得できませんでした");
            setWeatherLoading(false);
          }
          return;
        }
        if (!ctrl.signal.aborted) {
          setWeather(json as unknown as JmaWeatherResponse);
          setWeatherLoading(false);
        }
      } catch {
        if (ctrl.signal.aborted) return;
        setWeatherError("天気を取得できませんでした");
        setWeatherLoading(false);
      }
    };
    load();

    return () => ctrl.abort();
  }, [port.forecast_area, port.forecast_subarea, port.i]);

  // 潮位（気象庁 潮位表）。最寄り観測点がない港は「潮位データがありません」。
  useEffect(() => {
    setTide(null);
    setTideError(null);
    if (!port.nearest_tide_station) {
      setTideError("この港の最寄り潮位観測点がありません。潮位データがありません。");
      return;
    }
    const ctrl = new AbortController();
    const load = async () => {
      try {
        const r = await fetch(
          `/api/tide?station=${encodeURIComponent(port.nearest_tide_station as string)}`,
          { signal: ctrl.signal }
        );
        const json = (await r.json()) as { error?: string };
        if (!r.ok) {
          if (!ctrl.signal.aborted) setTideError(json.error ?? "潮位データがありません");
          return;
        }
        if (!ctrl.signal.aborted) setTide(json as unknown as TideInfo);
      } catch {
        if (ctrl.signal.aborted) return;
        setTideError("潮位データがありません");
      }
    };
    load();
    return () => ctrl.abort();
  }, [port.nearest_tide_station, port.i]);

  useEffect(() => {
    setRoute(null);
    setShowRoute(false);
  }, [port.i]);

  useEffect(() => {
    if (!me) {
      setRoute(null);
      return;
    }
    const ctrl = new AbortController();
    setRouteLoading(true);
    const from = `${me.lat},${me.lon}`;
    const to = `${port.la},${port.lo}`;
    const toPt = { lat: port.la, lon: port.lo };
    const loadRoute = async () => {
      try {
        const r = await fetch(`/api/route?from=${from}&to=${to}`, { signal: ctrl.signal });
        if (r.ok) {
          const json = (await r.json()) as RouteResponse;
          if (!ctrl.signal.aborted) {
            setRoute(json);
            setRouteLoading(false);
          }
          return;
        }
        const direct = await fetchRouteDirect(me, toPt);
        if (!ctrl.signal.aborted) {
          setRoute(direct);
          setRouteLoading(false);
        }
      } catch {
        const direct = await fetchRouteDirect(me, toPt).catch(() => null);
        if (!ctrl.signal.aborted) {
          setRoute(direct);
          setRouteLoading(false);
        }
      }
    };
    loadRoute();
    return () => ctrl.abort();
  }, [me, port.la, port.lo, port.i, routeNonce]);

  const emitGeometry = useCallback(() => {
    if (showRoute && route?.geometry?.length) onRouteGeometry(route.geometry);
    else onRouteGeometry(null);
  }, [showRoute, route, onRouteGeometry]);

  useEffect(() => {
    emitGeometry();
  }, [emitGeometry]);

  useEffect(() => {
    return () => onRouteGeometry(null);
  }, [onRouteGeometry]);

  const distance = route?.distanceKm ?? straightKm;

  return (
    <div className="h-full flex flex-col bg-paper-2">
      <header className="shrink-0 border-b border-ink/15 bg-paper-2 px-4 pt-3 pb-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={[
                  "text-[9.5px] tracking-wider px-1 py-[1px] rounded-[1px] font-semibold",
                  port.k === "f" ? "bg-port text-paper-2" : "bg-harbor text-paper-2",
                ].join(" ")}
              >
                {portTypeLabel(port)}
              </span>
              <span className="text-[10px] text-ink-3">
                {port.p}
                {port.a && port.a !== port.p ? ` ${port.a}` : ""}
              </span>
            </div>
            <h2 className="mt-1 font-display text-[24px] leading-tight tracking-tight break-words">
              {portTitle(port)}
            </h2>
            {banLabels(port).length > 0 && (
              <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                {banLabels(port).map((b) => (
                  <span key={b.key} className="text-[11px] font-bold leading-tight text-signal">
                    {b.text}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-1 flex items-center gap-2 flex-wrap text-[10px] text-ink-3">
              <span className="num">{formatCoord(port.la, port.lo)}</span>
              {distance != null && (
                <>
                  <span>·</span>
                  <span className="num text-ink-2">
                    {me ? `${route ? "車 " : "直線 "}${formatKm(distance)}` : formatKm(distance)}
                  </span>
                </>
              )}
            </div>
            {windtideUrl && (
              <WindTideButton portId={port.i} portName={portTitle(port)} baseUrl={windtideUrl} />
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="shrink-0 -mr-1 -mt-1 p-1.5 text-ink-3 hover:text-ink transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto scroll-thin px-4 py-3 space-y-5">
        {port.ban && (
          <section aria-labelledby="ban-heading">
            <div className="flex items-center gap-2">
              <h3 id="ban-heading" className="eyebrow">
                利用制限
              </h3>
              <span className="flex-1 h-px bg-rule" />
            </div>
            <div className="mt-2 space-y-2">
              {port.ban.access && (
                <div>
                  <p className="text-[12px] font-bold text-signal">立ち入り禁止区域有</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-2">
                    {port.ban.access.scope}
                  </p>
                  <p className="mt-0.5 text-[10px] text-ink-3">
                    出典：{" "}
                    <a
                      href={port.ban.access.source}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      公式ページ
                    </a>{" "}
                    （2026-12-26確認）
                  </p>
                </div>
              )}
              {port.ban.fishing && (
                <div>
                  <p className="text-[12px] font-bold text-signal">釣り禁止区域有</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-2">
                    {port.ban.fishing.scope}
                  </p>
                  <p className="mt-0.5 text-[10px] text-ink-3">
                    出典：{" "}
                    <a
                      href={port.ban.fishing.source}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      公式ページ
                    </a>{" "}
                    （2026-12-26確認）
                  </p>
                </div>
              )}
              {port.ban.salmon && (
                <div>
                  <p className="text-[12px] font-bold text-signal">サケ・マス規制有</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-2">
                    {port.ban.salmon.scope}
                  </p>
                  <p className="mt-0.5 text-[10px] text-ink-3">
                    出典：{" "}
                    <a
                      href={port.ban.salmon.source}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      公式ページ
                    </a>{" "}
                    （2026-12-26確認）
                  </p>
                </div>
              )}
              <p className="text-[10px] leading-relaxed text-ink-3">
                制限のない港も、公式情報が見つからなかっただけの場合があります。現地の看板・標識を必ず確認してください。
              </p>
            </div>
          </section>
        )}

        <FishSection
          matches={matches}
          month={month}
          currentMonth={currentMonth}
          regionLabel={regionName(fish, port.r)}
          onMonthChange={onMonthChange}
          onResetMonth={onResetMonth}
        />

        <AdviceSection port={port} regionLabel={regionName(fish, port.r)} matches={matches} month={month} />

        <WeatherSection
          weather={weather}
          weatherLoading={weatherLoading}
          weatherError={weatherError}
          tide={tide}
          tideError={tideError}
        />

        <RouteSection
          port={port}
          me={me}
          straightKm={straightKm}
          route={route}
          loading={routeLoading}
          showRoute={showRoute}
          onToggleRoute={() => setShowRoute((v) => !v)}
          onRetry={() => setRouteNonce((n) => n + 1)}
          onRequestLocation={onRequestLocation}
          locating={locating}
          locationError={locationError}
        />

        <section aria-labelledby="facility-heading">
          <div className="flex items-center gap-2">
            <h3 id="facility-heading" className="eyebrow">
              施設情報
            </h3>
            <span className="flex-1 h-px bg-rule" />
          </div>
          <dl className="mt-2 grid grid-cols-[88px_1fr] gap-x-3 gap-y-1.5 text-[11.5px]">
            <dt className="text-ink-3">種別</dt>
            <dd>{portTypeLabel(port)}</dd>
            <dt className="text-ink-3">都道府県</dt>
            <dd>{port.p}</dd>
            <dt className="text-ink-3">座標</dt>
            <dd className="num">{formatCoord(port.la, port.lo)}</dd>
            <dt className="text-ink-3">最寄り潮位観測点</dt>
            <dd>
              {port.nearest_tide_station
                ? `${port.nearest_tide_station}${
                    port.tide_station_distance_km != null ? `（約${port.tide_station_distance_km}km）` : ""
                  }`
                : "—"}
            </dd>
            <dt className="text-ink-3">出典</dt>
            <dd className="text-[10px] text-ink-3 leading-relaxed">
              港データ：OpenStreetMap・水産庁 漁港一覧 ／ 潮位：気象庁 潮位表 ／ 天気：気象庁ホームページ
            </dd>
          </dl>
        </section>

        <footer className="pb-6 pt-1 text-[10px] leading-relaxed text-ink-3 border-t border-rule/70">
          港データ：OpenStreetMap・水産庁 漁港一覧 ／ 潮位：気象庁 潮位表 ／ 天気：気象庁ホームページ。
          現地の海況・立入禁止区域・漁業関係者の指示を必ず確認してください。
        </footer>
      </div>
    </div>
  );
}
