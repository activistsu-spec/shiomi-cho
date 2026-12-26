import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PortPageClient from "@/components/PortPageClient";
import { portTitle } from "@/lib/port";
import { seasonMatches } from "@/lib/fish";
import { jstNowLocal } from "@/lib/tide";
import type { FishDataset, Port, PortDataset } from "@/lib/types";
import portsData from "@/public/data/ports.json";
import fishData from "@/public/data/fish-species.json";

export const dynamicParams = false;

const dataset = portsData as unknown as PortDataset;
const fish = fishData as unknown as FishDataset;

function hasCoords(p: Port): boolean {
  const la = (p as unknown as { la: number | null }).la;
  const lo = (p as unknown as { lo: number | null }).lo;
  return la != null && lo != null;
}

function findPort(id: string): Port | undefined {
  const p = dataset.ports.find((x) => x.i === id);
  if (!p || !hasCoords(p)) return undefined;
  return p;
}

export function generateStaticParams() {
  return dataset.ports.filter(hasCoords).map((p) => ({ id: p.i }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const port = findPort(id);
  if (!port) return {};
  const month = Number(jstNowLocal().slice(5, 7));
  const matches = seasonMatches(fish, port.r, month);
  const names = matches.slice(0, 5).map((m) => m.species.name);
  const title = `${portTitle(port)}の釣り情報｜潮見帖`;
  const description =
    names.length > 0
      ? `${portTitle(port)}（北海道）の釣り情報。${month}月は${names.join("・")}などが狙えます。潮位、天気、現在地からの距離とルートを確認できます。`
      : `${portTitle(port)}（北海道）の釣り情報。今の時期に釣れる魚、潮位、天気、現在地からの距離とルートを確認できます。`;
  return { title, description };
}

export default async function PortPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const port = findPort(id);
  if (!port) notFound();
  const windtideUrl =
    process.env.WINDTIDE_URL || process.env.NEXT_PUBLIC_WINDTIDE_URL || "";
  return <PortPageClient port={port} windtideUrl={windtideUrl || undefined} />;
}
