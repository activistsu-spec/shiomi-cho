# 潮見帖（しおみちょう）— 北海道の漁港・港湾の釣り情報マップ

北海道の漁港・港湾 334か所（漁港 296・港湾 38）を地図にマークし、港を選ぶと
その港で釣れる魚（月別）、潮位、天気・風・波が見られるサイトの再構築版。

## データの出典（権利クリーン版）

- 港の座標：OpenStreetMap（© OpenStreetMap contributors）
- 漁港の名称・種類：水産庁「漁港一覧」
- 地図の背景：国土地理院タイル
- 潮位：気象庁 潮位表（`data/generated/tide-YYYY.json`、毎年12月中旬に取り込む）
- 天気・風・波：気象庁の予報JSON（`weather_provider: "jma-forecast"`）
- 釣具店：出典確認中のため表示していない
- アフィリエイト：出していない（`affiliate_enabled: false`）

国土数値情報（C02/C09）のデータは使っていない。Open-Meteoの無料枠も使っていない。
アフィリエイトで収益が出たら、天気をOpen-Meteo有料プランに乗り換える（設定を変えるだけ）。

## 動かし方

```bash
docker compose up --build
```

ブラウザで http://localhost:3000 を開く。

## くわしいこと

- `README-REBUILD.md` — 再構築版の内容と残っている作業
- `docs/rights.md` — 出典・利用条件の一覧
- 設計書：Google Driveフォルダ「潮見帖-rebuild」（SHIOMI-DESIGN-002 v1.2 / SHIOMI-DESIGN-003 v1.3）
