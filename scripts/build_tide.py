#!/usr/bin/env python3
"""気象庁 潮位表の年間テキストファイルを取得し、data/generated/tide-YYYY.json に変換する。

使い方:
    python3 scripts/build_tide.py [--year 2026,2027] [--out data/generated]

取得先（気象庁 潮位表 テキストデータ版）:
    https://www.data.jma.go.jp/kaiyou/data/db/tide/suisan/txt/{YYYY}/{CODE}.txt
フォーマット（気象庁「潮位表（PDF版・テキストデータ版）フォーマット」）:
    1-72カラム   毎時潮位 3桁×24時間（0時〜23時、cm、潮位表基準面上の値）
    73-78カラム  年月日 2桁×3（YY MM DD）
    79-80カラム  地点記号 2桁
    81-108カラム 満潮 時刻4桁（時分）＋潮位3桁（cm）×4
    109-136カラム 干潮 時刻4桁（時分）＋潮位3桁（cm）×4
    満（干）潮がない場合は時刻「9999」・潮位「999」。
    1行＝1日。改行コードは LF。

月齢・月相・潮回りは設計書 §5.2 の計算式で、変換時に各日分を計算しておく
（朔の基準 Date.UTC(2000, 0, 6, 18, 14, 0)、朔望月 29.530588853 日。
lib/tide.ts の moonAge / moonPhaseName / moonIllumination / classifyTide と同じ）。

取り込みのタイミング：毎年12月中旬（例：12月15日）。1月1日ではない。
気象庁は翌年版をその年の春に掲載する（2027年版は2026年3月23日に掲載）。
前の年のファイルは残しておく（48時間先の潮位を出すので、年をまたぐときは
前年と翌年の両方が要る）。
"""

import argparse
import datetime
import json
import math
import os
import sys
import time
import urllib.request

BASE_URL = "https://www.data.jma.go.jp/kaiyou/data/db/tide/suisan/txt/{year}/{code}.txt"
USER_AGENT = "ShiomichoRebuild/1.0"

# 気象庁「潮位表掲載地点一覧表」掲載地点記号（北海道30地点）
STATIONS = {
    "稚内": "WN",
    "枝幸": "KE",
    "紋別": "A0",
    "網走": "AS",
    "羅臼": "A6",
    "根室": "NM",
    "花咲": "HN",
    "霧多布": "KP",
    "釧路": "KR",
    "十勝": "B1",
    "浦河": "A9",
    "苫小牧東": "C8",
    "苫小牧西": "TM",
    "白老": "SO",
    "室蘭": "A8",
    "森": "A3",
    "函館": "HK",
    "吉岡": "Q0",
    "松前": "A5",
    "江差": "ES",
    "奥尻": "ZP",
    "奥尻港": "OR",
    "瀬棚": "SE",
    "寿都": "B6",
    "岩内": "B5",
    "忍路": "Z8",
    "小樽": "B3",
    "石狩新港": "IK",
    "留萌": "B2",
    "沓形": "F3",
}

SYNODIC = 29.530588853
NEW_MOON_REF = datetime.datetime(2000, 1, 6, 18, 14, tzinfo=datetime.timezone.utc)


def moon_age(at: datetime.datetime) -> float:
    days = (at - NEW_MOON_REF).total_seconds() / 86400
    return days % SYNODIC


def moon_phase_name(age: float) -> str:
    if age < 1.8 or age >= 28.2:
        return "新月"
    if age < 5.5:
        return "三日月"
    if age < 9.5:
        return "上弦の月"
    if age < 13.5:
        return "十三夜"
    if age < 16.6:
        return "満月"
    if age < 20.5:
        return "十八夜"
    if age < 24.0:
        return "下弦の月"
    if age < 27.0:
        return "有明月"
    return "晦日月"


def moon_illumination(age: float) -> float:
    return (1 - math.cos((2 * math.pi * age) / SYNODIC)) / 2


def classify_tide(age: float):
    a = age % SYNODIC
    if a < 3 or (14 <= a < 17):
        return ("大潮", 5)
    if a < 8 or (11 <= a < 14) or (17 <= a < 21) or a >= 29:
        return ("中潮", 4)
    if a < 11 or (21 <= a < 25):
        return ("小潮", 3)
    if a < 27:
        return ("長潮", 2)
    return ("若潮", 2)


def parse_line(line: str, year: int, code: str):
    """1行（136カラム）を解析する。"""
    if len(line) < 136:
        raise ValueError(f"行が短い（{len(line)}カラム）: {line[:80]!r}")
    hourly = []
    for h in range(24):
        v = line[h * 3 : h * 3 + 3].strip()
        hourly.append(int(v))
    yy = int(line[72:74])
    mm = int(line[74:76])
    dd = int(line[76:78])
    stn = line[78:80]
    if 2000 + yy != year:
        raise ValueError(f"年の不一致: {yy} != {year}")
    if stn != code:
        raise ValueError(f"地点記号の不一致: {stn!r} != {code!r}")
    date = datetime.date(year, mm, dd)

    def parse_extremes(start: int):
        out = []
        for i in range(4):
            t = line[start + i * 7 : start + i * 7 + 4]
            h = line[start + i * 7 + 4 : start + i * 7 + 7]
            if t == "9999" or h.strip() == "999":
                continue
            # 時刻は「時2桁＋分2桁」だが、時・分とも空白埋め（例：「 844」＝8時44分、「 2 2」＝2時02分）
            hh = int(t[:2])
            mm = int(t[2:])
            out.append({"t": f"{hh:02d}:{mm:02d}", "h": int(h)})
        return out

    high = parse_extremes(80)
    low = parse_extremes(108)

    # 月齢はその日の正午（日本時間）で計算する
    noon_jst = datetime.datetime(year, mm, dd, 12, 0, tzinfo=datetime.timezone(datetime.timedelta(hours=9)))
    age = moon_age(noon_jst)
    name, score = classify_tide(age)
    return date.isoformat(), {
        "hourly": hourly,
        "high": high,
        "low": low,
        "moonAge": round(age, 1),
        "moonPhase": moon_phase_name(age),
        "moonIllum": round(moon_illumination(age), 2),
        "tideName": name,
        "tideScore": score,
    }


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as res:
        return res.read().decode("utf-8")


def build_year(year: int, out_dir: str, raw_dir: str) -> dict:
    stations = {}
    for name, code in STATIONS.items():
        url = BASE_URL.format(year=year, code=code)
        text = fetch_text(url)
        lines = [ln for ln in text.split("\n") if ln.strip()]
        days = {}
        for ln in lines:
            date, day = parse_line(ln, year, code)
            if date in days:
                raise ValueError(f"{name} {year}: 日付の重複 {date}")
            days[date] = day
        # 日付の連続性を確かめる
        sorted_dates = sorted(days)
        first = datetime.date.fromisoformat(sorted_dates[0])
        last = datetime.date.fromisoformat(sorted_dates[-1])
        expected = (last - first).days + 1
        if len(days) != expected:
            raise ValueError(f"{name} {year}: {len(days)}日分しかない（{first}〜{last}は{expected}日）")
        stations[name] = {"code": code, "days": days}
        print(f"  {name} ({code}): {len(days)}日分 {sorted_dates[0]}〜{sorted_dates[-1]}", flush=True)
        if raw_dir:
            os.makedirs(raw_dir, exist_ok=True)
            with open(os.path.join(raw_dir, f"{year}-{code}.txt"), "w", encoding="utf-8") as f:
                f.write(text)
        time.sleep(0.3)
    return {
        "year": year,
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "source": "気象庁 潮位表",
        "source_url": "https://www.data.jma.go.jp/kaiyou/db/tide/suisan/",
        "license": "公共データ利用規約（第1.0版）に準拠",
        "note": "天文潮位の予測値（潮位表基準面上の値、cm）。実測値とは異なります。",
        "stations": stations,
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--year", default="2026,2027", help="変換する年（カンマ区切り）")
    ap.add_argument("--out", default="data/generated", help="JSONの出力先")
    ap.add_argument("--raw", default="data/generated/raw", help="取得したtxtの保存先（空文字で保存しない）")
    args = ap.parse_args()

    here = os.path.dirname(os.path.abspath(__file__))
    repo = os.path.dirname(here)
    out_dir = os.path.join(repo, args.out)
    raw_dir = os.path.join(repo, args.raw) if args.raw else ""
    os.makedirs(out_dir, exist_ok=True)

    for year in [int(y) for y in args.year.split(",") if y.strip()]:
        print(f"{year}年分を取得中…", flush=True)
        data = build_year(year, out_dir, raw_dir)
        path = os.path.join(out_dir, f"tide-{year}.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        print(f"  -> {path} ({os.path.getsize(path) / 1024:.0f} KB)", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
