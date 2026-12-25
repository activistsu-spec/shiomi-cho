import { NextResponse } from "next/server";
import { fetch as undiciFetch } from "undici";
import { cacheGet, cacheSet, getDispatcher } from "@/lib/api-cache";
import type { FishingAdvice } from "@/lib/types";

export const dynamic = "force-dynamic";

const MODEL_DEFAULT = "gemini-3.8-flash";
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    target: { type: "ARRAY", items: { type: "STRING" } },
    rig: { type: "ARRAY", items: { type: "STRING" } },
    method: { type: "ARRAY", items: { type: "STRING" } },
    point: { type: "ARRAY", items: { type: "STRING" } },
    tips: { type: "ARRAY", items: { type: "STRING" } },
    caution: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: ["target", "rig", "method", "point", "tips", "caution"],
} as const;

const SECTIONS: { key: keyof FishingAdvice; label: string }[] = [
  { key: "target", label: "ターゲット" },
  { key: "rig", label: "リグ・仕掛け" },
  { key: "method", label: "釣り方" },
  { key: "point", label: "ポイント" },
  { key: "tips", label: "コツ" },
  { key: "caution", label: "注意点" },
];

function buildPrompt(name: string, pref: string, region: string, kind: string, month: number, fish: string): string {
  return [
    "あなたは日本の堤防・漁港からの釣り（投げ・サビキ・ルアー・ウキなど）に詳しいベテランの釣りガイドです。",
    "次の条件で釣りプランのアドバイスを作成してください。",
    "",
    `- 場所: ${pref} ${name}（${kind}）`,
    `- 地域区分: ${region || "全国"}`,
    `- 月: ${month}月`,
    `- この時期に期待できる魚（アプリ内データ）: ${fish || "不明"}`,
    "",
    "出力は次の6つのキーを持つJSON配列形式で、各項目は日本語・1項目30〜60字程度・各3〜5項目にしてください。",
    "- target: この時期・この場所で狙える魚と、狙える理由（魚名を必ず含める）",
    "- rig: 具体的なリグ・仕掛け（竿の長さ・道糸・オモリ・針サイズ・ルアー種類など数値も添える）",
    "- method: 釣り方（投入位置・探る層・アクション・回収テンポなど）",
    "- point: その場所で魚が付きそうな地形・構造物・潮の流れの読み方",
    "- tips: 時間帯・潮回り・エサ／ワーム選びなど回遊率を上げるコツ",
    "- caution: ライフジャケット・滑落・立入禁止・周囲の釣り人へのマナーなどの注意点",
    "",
    "初心者にも分かる表現にし、不確かなことは断定しないでください。",
  ].join("\n");
}

function sectionLabel(key: string): string {
  return SECTIONS.find((s) => s.key === key)?.label ?? key;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const name = (url.searchParams.get("n") ?? "").trim().slice(0, 60);
  const pref = (url.searchParams.get("p") ?? "").trim().slice(0, 20);
  const region = (url.searchParams.get("region") ?? "").trim().slice(0, 20);
  const kind = url.searchParams.get("k") === "h" ? "港湾・船付き場" : "漁港";
  const month = Math.min(12, Math.max(1, Number(url.searchParams.get("m")) || 1));
  const fish = (url.searchParams.get("fish") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10)
    .join("、");

  const cacheKey = `advice:${kind}:${pref}:${name}:${month}:${fish}`;
  const cached = cacheGet<FishingAdvice>(cacheKey);
  if (cached) return NextResponse.json({ ...cached, cached: true });

  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY が未設定です。環境変数に Gemini API キーを設定してください。" },
      { status: 503 }
    );
  }
  const model = (process.env.GEMINI_MODEL ?? "").trim() || MODEL_DEFAULT;

  try {
    const dispatcher = getDispatcher();
    const res = await undiciFetch(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      signal: AbortSignal.timeout(30000),
      // 社内プロキシ配下では dispatcher 経由で外部 API に到達する
      ...(dispatcher ? { dispatcher } : {}),
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildPrompt(name, pref, region, kind, month, fish) }] }],
        generationConfig: {
          temperature: 0.8,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      let message = `Gemini API エラー (${res.status})`;
      if (res.status === 400 && /API key/i.test(detail)) message = "Gemini API キーが無効です。キーを確認してください。";
      else if (res.status === 403) message = "Gemini API へのアクセスが拒否されました。キーの権限を確認してください。";
      else if (res.status === 429) message = "無料枠のレート制限に達しました。少し待ってから再試行してください。";
      else if (res.status === 404) message = `モデル「${model}」が見つかりません。GEMINI_MODEL を確認してください。`;
      console.error(`[advice] upstream ${res.status}:`, detail.slice(0, 300));
      return NextResponse.json({ error: message }, { status: 502 });
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = (data.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("")
      .trim();
    if (!text) {
      return NextResponse.json({ error: "AI から応答が得られませんでした。再試行してください。" }, { status: 502 });
    }

    const parsed = JSON.parse(text) as Partial<Record<keyof FishingAdvice, unknown>>;
    const advice: FishingAdvice = {
      target: Array.isArray(parsed.target) ? parsed.target.map(String).filter(Boolean).slice(0, 6) : [],
      rig: Array.isArray(parsed.rig) ? parsed.rig.map(String).filter(Boolean).slice(0, 6) : [],
      method: Array.isArray(parsed.method) ? parsed.method.map(String).filter(Boolean).slice(0, 6) : [],
      point: Array.isArray(parsed.point) ? parsed.point.map(String).filter(Boolean).slice(0, 6) : [],
      tips: Array.isArray(parsed.tips) ? parsed.tips.map(String).filter(Boolean).slice(0, 6) : [],
      caution: Array.isArray(parsed.caution) ? parsed.caution.map(String).filter(Boolean).slice(0, 6) : [],
    };
    if (SECTIONS.every(({ key }) => advice[key].length === 0)) {
      return NextResponse.json({ error: "AI の応答を解析できませんでした。再試行してください。" }, { status: 502 });
    }

    cacheSet(cacheKey, advice);
    return NextResponse.json({ ...advice, model, sections: SECTIONS.map(({ key, label }) => ({ key, label: sectionLabel(key) })) });
  } catch (err) {
    const msg = String((err as Error)?.message ?? err);
    console.error("[advice] failed:", msg.slice(0, 300));
    return NextResponse.json(
      { error: /timeout|abort/i.test(msg) ? "AI の応答がタイムアウトしました。再試行してください。" : "AI アドバイスの取得に失敗しました。" },
      { status: 502 }
    );
  }
}
