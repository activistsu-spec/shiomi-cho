import type { Port } from "./types";

export function portTitle(p: Port): string {
  if (p.n.endsWith("港")) return p.n;
  return p.n + (p.k === "f" ? "漁港" : "港");
}

export function portKindLabel(p: Port): string {
  return p.k === "f" ? "漁港" : "港湾";
}

export function portTypeLabel(p: Port): string {
  return p.t || portKindLabel(p);
}

/** 港の利用制限ラベル（表示順：立ち入り禁止 → 釣り禁止 → サケ・マス規制） */
export function banLabels(p: Port): { key: "access" | "fishing" | "salmon"; text: string }[] {
  if (!p.ban) return [];
  const out: { key: "access" | "fishing" | "salmon"; text: string }[] = [];
  if (p.ban.access) out.push({ key: "access", text: "立ち入り禁止区域有" });
  if (p.ban.fishing) out.push({ key: "fishing", text: "釣り禁止区域有" });
  if (p.ban.salmon) out.push({ key: "salmon", text: "サケ・マス規制有" });
  return out;
}

export function formatDate(iso?: string): string {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${y}年${Number(m)}月${Number(d)}日`;
}

export function meters(v?: number): string {
  if (v == null) return "—";
  return `${v.toLocaleString("ja-JP")} m`;
}
