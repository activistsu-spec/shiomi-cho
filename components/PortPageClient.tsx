"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PortDetail from "@/components/PortDetail";
import { jstNowLocal } from "@/lib/tide";
import type { FishDataset, LatLon, Port } from "@/lib/types";

interface Props {
  port: Port;
  windtideUrl?: string;
}

export default function PortPageClient({ port, windtideUrl }: Props) {
  const router = useRouter();
  const [fish, setFish] = useState<FishDataset | null>(null);
  const currentMonth = useMemo(() => Number(jstNowLocal().slice(5, 7)), []);
  const [month, setMonth] = useState(currentMonth);
  const [me, setMe] = useState<LatLon | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch("/api/fish");
        if (r.ok) {
          const data = (await r.json()) as FishDataset;
          if (alive) setFish(data);
          return;
        }
      } catch {
        /* フォールバックへ */
      }
      try {
        const r = await fetch("/data/fish-species.json");
        if (r.ok && alive) setFish((await r.json()) as FishDataset);
      } catch {
        /* 取得できなければ魚情報なしで動かす */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const locate = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError("このブラウザは位置情報に対応していません");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMe({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setLocationError(
          err.code === err.PERMISSION_DENIED
            ? "位置情報の利用が許可されていません。ブラウザの設定から許可してください。"
            : "現在地を取得できませんでした。電波状況を確認して再度お試しください。"
        );
      },
      { timeout: 12000, maximumAge: 60000 }
    );
  }, []);

  return (
    <div className="min-h-dvh flex flex-col bg-paper">
      <header className="shrink-0 h-[var(--header-h)] border-b border-ink/15 bg-paper-2/95">
        <div className="h-full px-2.5 sm:px-4 flex items-center gap-2 sm:gap-3">
          <Link href="/" className="flex shrink-0 items-center gap-2 text-ink whitespace-nowrap">
            <span className="font-display text-[17px] tracking-[0.02em]">潮見帖</span>
            <span className="hidden sm:inline eyebrow align-middle">SHIOMI-CHO</span>
          </Link>
          <div className="ml-auto">
            <Link
              href={`/?p=${port.i}`}
              className="inline-flex shrink-0 items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-teal text-paper-2 text-[11.5px] sm:text-[12px] whitespace-nowrap hover:bg-teal-2 transition-colors"
            >
              近くの漁港を見る
            </Link>
          </div>
        </div>
      </header>
      <div className="flex-1 min-h-0">
        <PortDetail
          port={port}
          fish={fish}
          me={me}
          month={month}
          currentMonth={currentMonth}
          onMonthChange={setMonth}
          onResetMonth={() => setMonth(currentMonth)}
          onClose={() => router.push("/")}
          onRouteGeometry={() => {}}
          locating={locating}
          locationError={locationError}
          onRequestLocation={locate}
          windtideUrl={windtideUrl}
        />
      </div>
    </div>
  );
}
