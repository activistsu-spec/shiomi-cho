"use client";

import { useEffect, useState } from "react";
import { portTitle } from "@/lib/port";
import type { FishingAdvice, Port, SeasonMatch } from "@/lib/types";

interface Props {
  port: Port;
  regionLabel: string;
  matches: SeasonMatch[];
  month: number;
}

const SECTION_LABELS: { key: keyof FishingAdvice; label: string }[] = [
  { key: "target", label: "ターゲット" },
  { key: "rig", label: "リグ・仕掛け" },
  { key: "method", label: "釣り方" },
  { key: "point", label: "ポイント" },
  { key: "tips", label: "コツ" },
  { key: "caution", label: "注意点" },
];

type Status = "idle" | "loading" | "ok" | "error";

export default function AdviceSection({ port, regionLabel, matches, month }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [advice, setAdvice] = useState<FishingAdvice | null>(null);
  const [model, setModel] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStatus("idle");
    setAdvice(null);
    setError(null);
  }, [port.i]);

  const fishParam = matches.slice(0, 10).map((m) => m.species.name).join(",");
  const query = new URLSearchParams({
    n: portTitle(port),
    p: port.p,
    region: regionLabel,
    k: port.k,
    m: String(month),
    fish: fishParam,
  });

  const load = async () => {
    setStatus("loading");
    setError(null);
    try {
      const res = await fetch(`/api/advice?${query.toString()}`);
      const json = (await res.json()) as Partial<FishingAdvice> & { error?: string; model?: string };
      if (!res.ok || json.error) {
        setError(json.error ?? "AI アドバイスの取得に失敗しました。");
        setStatus("error");
        return;
      }
      setAdvice({
        target: json.target ?? [],
        rig: json.rig ?? [],
        method: json.method ?? [],
        point: json.point ?? [],
        tips: json.tips ?? [],
        caution: json.caution ?? [],
      });
      setModel(json.model ?? "");
      setStatus("ok");
    } catch (err) {
      setError(String((err as Error)?.message ?? err));
      setStatus("error");
    }
  };

  return (
    <section aria-labelledby="advice-heading">
      <div className="flex items-center gap-2">
        <h3 id="advice-heading" className="eyebrow">
          AIアドバイス
        </h3>
        <span className="flex-1 h-px bg-rule" />
      </div>

      {status === "idle" && (
        <button
          type="button"
          onClick={load}
          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 border border-teal text-teal bg-teal/[0.04] text-[12px] rounded-[2px] hover:bg-teal hover:text-paper-2 transition-colors"
        >
          <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M8 1.5l1.5 3.6 3.6 1.5-3.6 1.5L8 11.7 6.5 8.1 2.9 6.6l3.6-1.5L8 1.5zM12.8 10.2l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7z"
              fill="currentColor"
            />
          </svg>
          AIアドバイスを見る（{month}月・リグ／ターゲット／釣り方）
        </button>
      )}

      {status === "loading" && (
        <div className="mt-2 border border-rule bg-paper px-3 py-3 text-[11.5px] text-ink-3">
          <span className="inline-block animate-pulse">AI が {portTitle(port)} の釣りプランを作成しています…</span>
        </div>
      )}

      {status === "error" && (
        <div className="mt-2 border border-harbor/50 bg-harbor/[0.06] px-3 py-2.5">
          <p className="text-[11.5px] text-ink-2 leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-1.5 border border-ink/30 px-2 py-1 text-[10.5px] text-ink-2 hover:border-ink hover:bg-paper transition-colors"
          >
            再試行
          </button>
        </div>
      )}

      {status === "ok" && advice && (
        <div className="mt-2 border border-teal/40 bg-teal/[0.03] px-3 py-2.5">
          <div className="space-y-2.5">
            {SECTION_LABELS.filter(({ key }) => advice[key].length > 0).map(({ key, label }) => (
              <div key={key}>
                <div className="text-[10px] font-semibold tracking-wide text-teal">{label}</div>
                <ul className="mt-1 space-y-1 text-[11.5px] leading-relaxed text-ink-2">
                  {advice[key].map((line, i) => (
                    <li key={i} className="flex gap-1.5">
                      <span className="text-teal/70 shrink-0 select-none">▸</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-teal/20 pt-2">
            <span className="text-[9.5px] text-ink-3">Gemini による参考情報。釣果・安全を保証するものではありません。</span>
            <button
              type="button"
              onClick={load}
              className="shrink-0 border border-rule px-2 py-1 text-[10px] text-ink-2 hover:border-ink hover:bg-paper transition-colors"
            >
              再取得
            </button>
          </div>
          {model && <p className="mt-1 text-[9px] text-ink-3/70 num">{model}</p>}
        </div>
      )}
    </section>
  );
}
