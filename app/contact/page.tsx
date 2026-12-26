"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const TYPES = ["感想", "間違いの指摘", "掲載の相談", "その他"];

export default function ContactPage() {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const body = new URLSearchParams(new FormData(e.currentTarget) as unknown as Record<string, string>);
      body.set("form-name", "contact");
      const res = await fetch("/__forms", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      });
      if (!res.ok) throw new Error(`送信に失敗しました（${res.status}）`);
      router.push("/contact/thanks");
    } catch (err) {
      setError(err instanceof Error ? err.message : "送信に失敗しました。時間をおいて、もう一度お試しください。");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="min-h-dvh bg-paper chart-paper">
      <div className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
        <p className="text-[11px] tracking-wide text-ink-3">
          <Link href="/" className="text-teal hover:underline">
            ← トップに戻る
          </Link>
        </p>
        <h1 className="mt-4 font-display text-[26px] leading-snug">お問い合わせ</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
          潮見帖へのご意見、間違いの指摘、取材や掲載の相談はこちらからどうぞ。釣りの質問にも、できる範囲でお答えします。
        </p>
        <p className="mt-2 text-[12px] leading-relaxed text-ink-3">
          返信には、数日かかることがあります。返信が不要な場合は、内容にそのまま書いてください。
        </p>

        <form
          name="contact"
          method="POST"
          data-netlify="true"
          data-netlify-honeypot="bot-field"
          action="/__forms"
          onSubmit={onSubmit}
          className="mt-8 space-y-5"
        >
          <input type="hidden" name="form-name" value="contact" />
          <p className="hidden">
            <label>
              人間の方は空欄のままにしてください。
              <input name="bot-field" tabIndex={-1} autoComplete="off" />
            </label>
          </p>

          <div>
            <label htmlFor="contact-name" className="block text-[12px] text-ink-2">
              お名前（ハンドルネームでもかまいません）
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              className="mt-1 w-full border border-rule bg-paper-2 px-3 py-2 text-[13.5px] focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-[12px] text-ink-2">
              メールアドレス（返信に使います）
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="mt-1 w-full border border-rule bg-paper-2 px-3 py-2 text-[13.5px] focus:border-teal focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="contact-type" className="block text-[12px] text-ink-2">
              お問い合わせの種類
            </label>
            <select
              id="contact-type"
              name="type"
              className="mt-1 w-full border border-rule bg-paper-2 px-3 py-2 text-[13.5px] focus:border-teal focus:outline-none"
            >
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-[12px] text-ink-2">
              内容
            </label>
            <textarea
              id="contact-message"
              name="message"
              required
              rows={7}
              className="mt-1 w-full resize-y border border-rule bg-paper-2 px-3 py-2 text-[13.5px] focus:border-teal focus:outline-none"
            />
          </div>

          <p className="text-[11.5px] leading-relaxed text-ink-3">
            送られた個人情報は、返信と内容の確認のためだけに使い、ほかの目的には使いません。
          </p>

          {error && (
            <p role="alert" className="border border-signal/40 bg-paper-2 px-3 py-2 text-[13px] text-signal">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={sending}
            className="border border-teal bg-teal px-5 py-2 text-[13.5px] text-paper-2 transition-colors hover:bg-teal-2 disabled:opacity-50"
          >
            {sending ? "送信中…" : "送信する"}
          </button>
        </form>
      </div>
    </main>
  );
}
