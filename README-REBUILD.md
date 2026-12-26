# 潮見帖 — 権利クリーン再構築（SHIOMI-DESIGN-003 v1.3）

北海道のみ・権利クリーンなデータに作り直した潮見帖。設計書は Google ドライブの「潮見帖-rebuild」フォルダの `shiomicho-rebuild-design-hokkaido-2026-12-25.md`（SHIOMI-DESIGN-003 v1.3）と `shiomicho-rebuild-design-rights-clean-2026-12-25.md`（SHIOMI-DESIGN-002 v1.2）。

## 何が変わったか（2026-12-26）

- **港データ**：`public/data/ports.json` は北海道のみ 343 件（漁港 302・港湾 41）。水産庁の漁港一覧と照合した `ports-hokkaido-reconciled-v3-2026-12-26.csv` が元。座標は OpenStreetMap から取り直したもので、25 件は 2026-12-26 に一港ずつ手作業で確かめた（23 件が OSM 採用、1 件が新しい座標、2 件が現行値のまま）。座標なしの 16 件は、地図・一覧から外すようにした（`components/AppShell.tsx`）。データ自体は `ports.json` に残っている。手作業の対応付けが済んだら戻す。
  - 国土数値情報（C02/C09）のデータは使っていない。`data/source/` は削除済み。
- **魚データ**：`public/data/fish-species.json` は北海道の魚 53 種。北海道で釣れない 12 種を削除し、コマイ・ソウハチ・ガヤ・シマゾイ・サクラマスなど 12 種を追加した。11 種は「道南のみ」で残してある。カレイはマガレイ・クロガシラガレイ・イシガレイに分けた。ホッケとニシンの釣れる月も直した。詳しくは `fish-hokkaido-notes-2026-12-26.md`（Google ドライブ「潮見帖-rebuild」）。
- **潮汐**：新しい `GET /api/tide` を作った。気象庁の潮位表（年間テキストファイル、2026年分と2027年分、北海道 30 観測点）から `scripts/build_tide.py` で `data/generated/tide-YYYY.json` を作り、満潮・干潮の時刻と潮位、月齢・月相・潮回り（大潮・中潮・小潮・長潮・若潮）をあらかじめ計算してある。`station=<観測点名>` で 48 時間分の潮位と満干潮を返す。港には最寄り潮位観測点を割り当て済み（327 件中 326 件。サロマ湖は湖なので潮なし）。最寄り観測点がない港は「潮位データがありません」と表示する。Open-Meteo Marine の海面高度から潮位を作る使い方はやめた（`lib/tide.ts` の推算関数は削除）。
- **天気**：気象庁の予報 JSON（`GET /api/weather?area=<予報区コード>`）で作った。サーバー側で `https://www.jma.go.jp/bosai/forecast/data/forecast/{area}.json` を取る。API キーは要らない。港ごとに最寄りの予報区コード（`forecast_area`）と一次細分区（`forecast_subarea`）の対応表を `ports.json` に入れた。返すのは 3 日先までの天気・風（文章）・波高（文章）・降水確率・気温と、7 日先までの週間予報。風速（m/s）・突風・水温・気圧・湿度は気象庁の JSON にないので出さない。取れなかったときは `502 {"error":"天気データを取得できませんでした"}` を返し、画面は「天気を取得できませんでした」と出す。ブラウザ直取得のフォールバックは作っていない。Open-Meteo の無料枠（`api.open-meteo.com` / `marine-api.open-meteo.com`）はどこにも使っていない。
- **釣具店**：設計書 §4.2 のとおり「保留」。`public/data/shops.json`（Google Place ID つき）は出典・利用条件が未確認のため、アプリからは読まない。店の表示は出さない（サイドバーに「出典確認中のため表示していません」と出す）。現地調査のチェックリストは Google ドライブ「潮見帖-rebuild」の `shops-hokkaido-survey-2026-12-26.csv` と `shops-hokkaido-survey-guide-2026-12-26.md`。
- **出典表示**：港詳細のフッターに、港データ（OpenStreetMap・水産庁 漁港一覧）、潮位（気象庁 潮位表）、天気（気象庁ホームページ）を出した。
- **アフィリエイト**：`affiliate_enabled: false` のまま（`config.json`）。出さない。
- **設定**：`config.json`（リポジトリのルート）に `weather_provider: "jma-forecast"`、`tide_provider: "jma_tide_table"`、`port_source: "openstreetmap_and_jfa_list"` を書いた。

## まだやっていないこと

- **Open-Meteo 有料への乗り換え**：収益が出てから。`config.json` の `weather_provider` を `"open-meteo-paid"` に変え、環境変数 `OPEN_METEO_API_KEY` を設定するだけで乗り換えられる（`lib/weather-build.ts` の有料プラン用組み立てと、専用エンドポイント `customer-api.open-meteo.com` を使う）。無料枠には戻さない。乗り換えると風速（m/s）・突風・水温・気圧・湿度・波高（数値）が出せるようになる。
- **釣具店の現地調査**：44 店が OpenStreetMap に見つからなかった。チェックリスト（上記）で現地を確認し、OSM に登録してから表示を戻す。Google のデータを OSM に写すのは禁止。1 店ずつ現地で確かめて登録する。
- **座標なしの港 14 件**の手作業での対応付け（ウトロ・オホーツク枝幸・オホーツク枝幸北は解決済み）。一覧は `ports-no-coordinate-14-2026-12-26.txt`（Google ドライブ「潮見帖-rebuild」）。
- **（旧）港 59 件の表示の仕方**（いまは `(旧)` のまま載せている。2026-12-25 の本人の判断で「このまま置いておく」）。
- **港湾の番号（H001〜H012）の整理**。
- 潮位表の取り込みは毎年 12 月中旬（例：12 月 15 日）にやる。気象庁は翌年分を春に公開する。前年分も残しておく（年をまたぐ 48 時間表示のため）。

## ローカルで動かす

```sh
npm ci
npm run build
npm start
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
```

Docker でも動く（`docker-compose.yml` と `Dockerfile` あり）。

```sh
docker compose up --build -d
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
docker compose logs -f shiomicho   # 様子を見るとき
docker compose down               # 止めるとき
```

## 確認したこと（2026-12-26）

- `npm ci` と `npm run build` が通ること。
- 本番サーバーでトップページが 200 を返すこと。
- `ports.json` が 343 件であること。
- `/api/tide?station=苫小牧` が潮位データを返すこと（苫小牧 → 苫小牧東の別名で受ける）。
- `/api/weather?area=014100` が天気データを返すこと。
- `fish-species.json` が 53 種であること。

## デプロイ

- Render の Web Service で、このフォルダをそのまま使う（`render.yaml` あり）。リポジトリのルートに置いてあるので、Root Directory の指定は要らない。
