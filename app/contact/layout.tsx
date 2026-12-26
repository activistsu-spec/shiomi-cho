import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "お問い合わせ — 潮見帖",
  description:
    "潮見帖へのご意見、間違いの指摘、取材や掲載の相談はこちらから。釣りの質問にも、できる範囲でお答えします。",
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
