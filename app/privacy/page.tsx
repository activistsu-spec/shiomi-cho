import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "プライバシーポリシー — 潮見帖",
  description:
    "潮見帖のプライバシーポリシー。お問い合わせフォームから送られた情報の扱い、広告とアフィリエイト、免責について定めます。",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-paper chart-paper">
      <div className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
        <p className="text-[11px] tracking-wide text-ink-3">
          <Link href="/" className="text-teal hover:underline">
            ← トップに戻る
          </Link>
        </p>
        <h1 className="mt-4 font-display text-[26px] leading-snug">プライバシーポリシー</h1>
        <p className="mt-2 text-[12px] text-ink-3">
          潮見帖（以下「当サイト」）は、利用者の個人情報の扱いについて、次のように定めます。
        </p>

        <section className="mt-8 space-y-6 text-[13.5px] leading-relaxed">
          <div>
            <h2 className="font-display text-[17px]">集める情報と、その使い道</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                お問い合わせフォームから送られた、名前（またはハンドルネーム）、メールアドレス、お問い合わせの内容は、返信と内容の確認のためだけに使います。
              </li>
              <li>
                当サイトでは、アクセスの様子を知るために、アクセス解析を使うことがあります。解析では、個人を特定できる情報は集めません。
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-[17px]">広告とアフィリエイトについて</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                当サイトでは、アフィリエイト広告を掲載することがあります。記事の中で商品を紹介するときは、リンクの近くに「PR」や「アフィリエイト広告を含みます」と書きます。
              </li>
              <li>
                広告のリンクを押して商品を買っても、買った人の個人情報が当サイトに届くことはありません。購入の手続きは、リンク先のお店で行われます。
              </li>
              <li>
                商品の値段や在庫は、記事を書いたときのものです。買うときは、リンク先のページで確かめてください。
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-[17px]">情報の第三者への提供</h2>
            <p className="mt-2">
              集めた個人情報を、本人の許可なく第三者に渡すことはありません。ただし、法令にもとづいて求められた場合は、この限りではありません。
            </p>
          </div>

          <div>
            <h2 className="font-display text-[17px]">免責について</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                当サイトに書かれた釣果や釣り方、港の情報は、調べた時点のものです。天候や海の様子、船宿の都合で変わることがあります。出船の前には、船宿や現地の情報で確かめてください。
              </li>
              <li>
                当サイトの情報を使ったことで起きたことについて、当サイトは責任を負いません。釣りは、安全に気をつけて楽しんでください。
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-display text-[17px]">プライバシーポリシーの変更</h2>
            <p className="mt-2">
              このポリシーの内容は、必要に応じて変えることがあります。変えたときは、このページでお知らせします。
            </p>
          </div>

          <dl className="mt-8 space-y-1 border-t border-rule pt-4 text-[12.5px] text-ink-2">
            <div className="flex gap-3">
              <dt className="shrink-0 text-ink-3">制定日</dt>
              <dd>2026年12月26日</dd>
            </div>
            <div className="flex gap-3">
              <dt className="shrink-0 text-ink-3">運営者</dt>
              <dd>潮見帖</dd>
            </div>
            <div className="flex gap-3">
              <dt className="shrink-0 text-ink-3">連絡先</dt>
              <dd>
                <Link href="/contact" className="text-teal hover:underline">
                  お問い合わせページ
                </Link>
                のフォームからご連絡ください。
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
