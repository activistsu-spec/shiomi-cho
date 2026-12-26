import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  eslint: { ignoreDuringBuilds: true },
  // APIルートが実行時に fs で読むファイルは、Next.js の自動追跡では
  // 拾われないことがある。ローカルでは動いても、Netlify や Vercel の
  // サーバーレス関数ではファイルが同梱されず ENOENT になるため、ここで
  // 明示しておく。/api/tide は data/generated/tide-YYYY.json、
  // /api/weather は config.json、/api/fish は public/data/fish-species.json を読む。
  outputFileTracingIncludes: {
    "/api/tide": ["./data/generated/tide-*.json"],
    "/api/weather": ["./config.json"],
    "/api/fish": ["./public/data/fish-species.json"],
  },
  async headers() {
    return [
      {
        // 港・魚データは内容が変わらない限り長めにキャッシュさせる
        source: "/data/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" },
        ],
      },
    ];
  },
};

export default nextConfig;
