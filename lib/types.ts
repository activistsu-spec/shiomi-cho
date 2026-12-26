export type PortKind = "f" | "h";

export interface PortBanEntry {
  /** 規制の範囲（どの防波堤・岸壁か、期間・魚種の限定など） */
  scope: string;
  /** 根拠となった公式ページのURL */
  source: string;
}

/** 港の利用制限（2026-12-26に全333港を公式情報で確認） */
export interface PortBan {
  /** 立ち入り禁止区域有 */
  access?: PortBanEntry;
  /** 釣り禁止区域有（港全体の釣り禁止。枝幸港のみ） */
  fishing?: PortBanEntry;
  /** サケ・マス規制有（河口規制。魚種・期間限定） */
  salmon?: PortBanEntry;
}

export interface Port {
  i: string;
  k: PortKind;
  n: string;
  p: string;
  pc: string;
  r: string;
  t: string;
  tc: number;
  a: string;
  la: number;
  lo: number;
  coord_source?: string;
  osm_feature?: string;
  distance_from_current_m?: number | "";
  old_name?: boolean;
  deferred?: boolean;
  note?: string;
  nearest_tide_station?: string;
  tide_station_distance_km?: number | null;
  forecast_area?: string;
  forecast_subarea?: string;
  ban?: PortBan;
}

export interface PortDataset {
  generatedAt: string;
  source: {
    name: string;
    fishingPort: string;
    portAndHarbor: string;
    license: string;
    coordinates?: string;
  };
  counts: { fishing: number; harbor: number; total: number };
  prefectures: { code: string; name: string }[];
  ports: Port[];
}

export interface FishRegion {
  id: string;
  name: string;
  prefectures: string[];
}

export interface Species {
  id: string;
  name: string;
  kana: string;
  aliases: string[];
  group: string;
  size: string;
  methods: string[];
  baits: string[];
  tackle: string;
  tip: string;
  caution?: string;
  /** 道南のみで釣れる魚（道央・道北・道東では釣れない）。一覧に「道南のみ」の目印を付ける */
  dounan_only?: boolean;
  season: Record<string, number[]>;
  peak?: Record<string, number[]>;
  rating: number;
}

export interface FishDataset {
  schemaVersion: number;
  updatedAt: string;
  description: string;
  regions: FishRegion[];
  groups: string[];
  ratingGuide: Record<string, string>;
  species: Species[];
}

export interface SeasonMatch {
  species: Species;
  rating: number;
  isPeak: boolean;
}

export interface FishingAdvice {
  target: string[];
  rig: string[];
  method: string[];
  point: string[];
  tips: string[];
  caution: string[];
}

export interface TideExtreme {
  t: string;
  hours: number;
  h: number;
  type: "high" | "low";
}

export interface TidePoint {
  t: string;
  h: number;
}

export interface TideInfo {
  station: string;
  source: string;
  source_url: string;
  note?: string;
  points: TidePoint[];
  extremes: TideExtreme[];
  todayRange: number | null;
  moonAge: number;
  moonPhase: string;
  moonIllum: number;
  tideName: string;
  tideScore: number;
}

export interface WeatherHour {
  t: string;
  temp: number | null;
  wind: number | null;
  windDir: number | null;
  gust: number | null;
  precipProb: number | null;
  wave: number | null;
  seaLevel: number | null;
  code: number | null;
}

export interface WeatherDay {
  date: string;
  code: number | null;
  tempMax: number | null;
  tempMin: number | null;
  precipProb: number | null;
  windMax: number | null;
  windDir: number | null;
  waveMax: number | null;
  sunrise: string | null;
  sunset: string | null;
}

export interface WeatherResponse {
  location: { lat: number; lon: number };
  updatedAt: string;
  current: {
    temp: number | null;
    apparent: number | null;
    humidity: number | null;
    pressure: number | null;
    wind: number | null;
    windDir: number | null;
    gust: number | null;
    code: number | null;
    precip: number | null;
    wave: number | null;
    seaTemp: number | null;
  };
  hourly: WeatherHour[];
  daily: WeatherDay[];
  // 潮位は /api/tide が返す。Open-Meteo Marine の海面高度は潮位に使わない。
  tide: TideInfo | null;
  tideAvailable: boolean;
}

/** 気象庁の予報JSON（JMA forecast）から作る天気レスポンス（§5.1） */
export interface JmaForecastDay {
  date: string;
  weatherCode: number | null;
  weather: string | null;
  wind: string | null;
  waves: string | null;
  pops: { t: string; value: number | null }[];
  temps: { t: string; value: number | null }[];
}

export interface JmaWeeklyDay {
  date: string;
  weatherCode: number | null;
  pop: number | null;
  tempMin: number | null;
  tempMax: number | null;
  reliability: string | null;
}

export interface JmaSubarea {
  code: string;
  name: string;
}

export interface JmaWeatherResponse {
  provider: "jma";
  area: string;
  areaName: string;
  subarea: string;
  subareaName: string;
  source: string;
  source_url: string;
  updatedAt: string;
  /** 気温の代表地点（3日予報の気温・週間予報の最高/最低気温はこの地点の値） */
  tempCity: string;
  /** 現在の気温の目安（気温の時系列のうち、現在に最も近い過去の値） */
  currentTemp: number | null;
  forecast: JmaForecastDay[];
  weekly: JmaWeeklyDay[];
  subareas: JmaSubarea[];
}

export interface RouteResponse {
  mode: string;
  distanceKm: number;
  durationMin: number;
  geometry: [number, number][];
  source: "osrm" | "straight";
  message?: string;
}

export interface LatLon {
  lat: number;
  lon: number;
}

export interface Shop {
  i: string;
  n: string;
  a: string;
  p: string;
  la: number;
  lo: number;
  gid: string;
}

export interface ShopDataset {
  generatedAt: string;
  source: string;
  count: number;
  shops: Shop[];
}

export type Selection = { kind: "port"; port: Port } | { kind: "shop"; shop: Shop } | null;

export type PlaceKind = "port" | "shop";
