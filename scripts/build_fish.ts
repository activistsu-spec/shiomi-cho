/**
 * data/fish-sheet.csv（Google スプレッドシートと同じ列構成）を
 * public/data/fish-species.json に変換する。
 *
 * lib/fish-sheet.ts の parseCsv + sheetRowsToSpecies を使う（/api/fish と同じ変換）。
 * regions / groups / ratingGuide / description は、既存の fish-species.json を引き継ぐ。
 *
 * 使い方（リポジトリのルートで実行）:
 *   npx tsc scripts/build_fish.ts lib/fish-sheet.ts lib/types.ts \
 *     --outDir /tmp/fishbuild --module commonjs --target es2022 \
 *     --moduleResolution node --esModuleInterop --skipLibCheck
 *   node /tmp/fishbuild/scripts/build_fish.js
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { parseCsv, sheetRowsToSpecies } from "../lib/fish-sheet";
import type { FishDataset } from "../lib/types";

const root = process.cwd();
const csvPath = path.join(root, "data", "fish-sheet.csv");
const jsonPath = path.join(root, "public", "data", "fish-species.json");

const base = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as FishDataset;
const csv = fs.readFileSync(csvPath, "utf8");
const { species, warnings } = sheetRowsToSpecies(parseCsv(csv), base.regions);

for (const w of warnings) console.warn("[build_fish]", w);
if (species.length === 0) throw new Error("変換結果が0件です");

const out: FishDataset = {
  ...base,
  updatedAt: new Date().toISOString(),
  description:
    "北海道の漁港・港湾の港内/堤防で釣れる魚の季節カレンダー。船釣りは対象外。",
  species,
};
fs.writeFileSync(jsonPath, JSON.stringify(out, null, 1) + "\n", "utf8");
console.log(`species: ${species.length} -> ${jsonPath}`);
