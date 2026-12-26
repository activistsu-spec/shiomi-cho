# 権利の扱い（潮見帖・再構築版）

設計書 SHIOMI-DESIGN-002 v1.2・SHIOMI-DESIGN-003 v1.3 の §4・§5 のまとめ。詳しくは設計書を読むこと。

## 港データ

- **座標**：OpenStreetMap（© OpenStreetMap contributors）。ODbL の表示義務を守る。地図にも「© OpenStreetMap contributors」と出す。
- **漁港の名前・種別**：水産庁「漁港一覧」（令和7年4月1日・令和8年4月1日）。出典として「水産庁 漁港一覧」と表示する。
- **港湾の名前・種別**：国土交通省の港湾一覧。出典として表示する。
- **使わないもの**：国土数値情報（C02 港湾・C09 漁港）のデータ。非商用条件なので、収益化する潮見帖では使えない。`data/source/` の KSJ 圧縮ファイルは削除済み。現行の潮見帖の `ports.json`（3,925 件）も、KSJ 由来なので再構築の入力には使わない。
- **（旧）港**：統合された旧港は `(旧)` を頭に付けて載せている。表示の仕方はあとで決める。

## 釣具店

- **保留**。`public/data/shops.json` は Google Place ID つきのデータで、出典・利用条件が未確認。Google Maps Platform の規約では、Place のデータを静的なデータセットとして配布するのは認められていない。アプリからは読まない。
- **現地調査で OSM に登録する**。Google のデータを OSM に写すのは禁止。1 店ずつ現地で確かめて、`shop=fishing` などで登録する。OSM のデータを使うときは ODbL の表示義務を守る。

## 潮位

- **気象庁 潮位表**（`https://www.data.jma.go.jp/kaiyou/db/tide/suisan/`）。気象庁のコンテンツは、公共データ利用規約（第1.0版）に準拠し、出典の記載を条件に商用利用もできる。出典として「気象庁 潮位表」と表示する。
- 潮位表の値は天文潮位の予測値で、実測値とは違う。画面にもそのむねを書く。
- 気象庁の潮位表の値をそのまま表示する。独自の「釣行しやすさ指数」のような予報を作るのは、気象業務法第17条の許可が要るのでやらない。

## 天気

- **気象庁の予報 JSON**（`https://www.jma.go.jp/bosai/forecast/data/forecast/{area}.json`）。同じく公共データ利用規約に準拠し、出典の記載を条件に商用利用もできる。出典として「気象庁ホームページ」と表示する。公式の API ではないので、URL や中身が予告なく変わることがある。
- **Open-Meteo の無料枠は使わない**。無料枠は非商用条件。乗り換えは有料プラン（Standard、€29/月）で、専用エンドポイント `customer-api.open-meteo.com` と API キーを使う。収益が出てから。
- 日本気象協会 tenki.jp の API は法人・団体向けのみで、個人では申し込めない。

## 地図

- Leaflet + OpenStreetMap のタイル。© OpenStreetMap contributors の表示を守る。
- Google マップを使う場合（GoogleMap.tsx）は、Google Maps Platform の規約に従う。

## アフィリエイト

- `affiliate_enabled: false` のまま。権利の扱いがそろってから。記事に [PR] の印だけ入れて、リンクはまだ入れない。
