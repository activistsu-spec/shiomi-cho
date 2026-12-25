# 潮見帖 — 権利クリーン再構築（骨組み）

いまの潮見帖（FishingPortJapan2-main）をもとに、北海道のみ・権利クリーンなデータに入れ替えた骨組み。ローカルでの Docker 動作確認用。

## 何が変わったか

- `public/data/ports.json` を差し替えた。全国 3,925 件ではなく、北海道のみ 343 件。
  - 出どころ：水産庁の漁港一覧と国土交通省の港湾一覧で照合したもの（`ports-hokkaido-reconciled-v2-2026-12-25.csv`）。
  - 座標：OpenStreetMap から 2026-12-25 に取り直したもの。163 件が OSM 採用、163 件は現行・潮見帖の座標を暫定で保持、16 件は座標なし（`la` / `lo` が null）。
  - 国土数値情報（C02/C09）のデータは使っていない。`data/source/` は削除済み。
- 座標なしの 16 件は、地図・一覧から外すようにした（`components/AppShell.tsx`）。データ自体は `ports.json` に残っている。手作業の対応付けが済んだら戻す。
- `docker-compose.yml` と `.dockerignore` を追加した。`Dockerfile` はいまのもの（node:20-slim）をそのまま使っている。

## まだやっていないこと

- 魚 51 種を北海道の魚に絞ること（`public/data/fish-species.json` はいまのまま）。
- 釣具店（`public/data/shops.json`）の免許の確認。
- 潮汐の計算を、気象庁の潮汐表からの新しい `/api/tide` に作り直すこと（いまの `lib/tide.ts` は旧 WindTide 流用のため、そのまま使わない）。
- 気象庁の潮汐観測所を、それぞれの港に割り当てること。
- （旧）港 59 件の表示の仕方（いまは `(旧)` のまま載せている）。
- 要確認の港（現行値と OSM が大きくずれているもの）の手作業での確認。
- アフィリエイトは `affiliate_enabled: false` のまま。権利の扱いがそろってから。

## ローカルで動かす

```sh
docker compose up --build -d
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
docker compose logs -f shiomicho   # 様子を見るとき
docker compose down               # 止めるとき
```

## デプロイ（あとで）

- Render の Web Service で、このフォルダをそのまま使う（`render.yaml` あり）。
- Google ドライブの `shiomi-workspace` は置き場所で、デプロイは GitHub 経由がふつう。ドライブから取り出して GitHub に上げる手順は、デプロイするときに決める。
