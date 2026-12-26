import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "お問い合わせを送信しました — 潮見帖",
  description: "お問い合わせの送信が完了しました。",
};

export default function ContactThanksPage() {
  return (
    <main className="min-h-dvh bg-paper chart-paper">
      <div className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
        <p className="text-[11px] tracking-wide text-ink-3">
          <Link href="/" className="text-teal hover:underline">
            ← トップに戻る
          </Link>
        </p>
        <h1 className="mt-4 font-display text-[26px] leading-snug">送信しました</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed">
          ありがとうございます。内容を確認して、返信が必要な場合は数日以内にメールでお返事します。返信が不要な場合は、そのままお待ちください。
        </p>
        <p className="mt-6">
          <Link href="/contact" className="text-teal hover:underline text-[13px]">
            お問い合わせページに戻る
          </Link>
        </p>
      </div>
    </main>
  );
}
