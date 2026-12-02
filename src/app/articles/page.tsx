import { getDb } from "@/lib/db";

type Article = {
  title: string;
  slug: string;
  excerpt: string;
  language: "vi" | "en";
  published_at: Date | null;
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const language = lang === "en" ? "en" : "vi";
  let articles: Article[] = [];
  let unavailable = false;
  try {
    const [results] = await getDb().query(
      "SELECT title, slug, excerpt, language, published_at FROM posts WHERE status = 'published' AND language = ? ORDER BY published_at DESC",
      [language],
    );
    articles = results as Article[];
  } catch (error) {
    console.error("Published articles could not be loaded:", error);
    unavailable = true;
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <a href="/" className="font-extrabold tracking-widest text-slate-900">MIRAVA</a>
          <div className="flex gap-3 text-sm"><a className="text-slate-600 hover:text-mirava-600" href="/articles?lang=vi">VI</a><a className="text-slate-600 hover:text-mirava-600" href="/articles?lang=en">EN</a></div>
        </div>
      </header>
      <section className="mx-auto max-w-5xl px-5 py-12">
        <a href="/" className="text-sm font-semibold text-mirava-600">← MIRAVA</a>
        <h1 className="mt-4 text-3xl font-extrabold text-slate-900">{language === "vi" ? "Bài viết & Góc nhìn" : "Articles & Insights"}</h1>
        <p className="mt-2 text-slate-600">{language === "vi" ? "Kiến thức doanh nghiệp, quản trị SME và đấu thầu." : "Business, SME management, and bidding insights."}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {articles.map((article) => <a key={article.slug} href={`/articles/${encodeURIComponent(article.slug)}?lang=${language}`} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md">
            <span className="text-xs font-semibold uppercase tracking-wide text-mirava-600">{language === "vi" ? "MIRAVA · BÀI VIẾT" : "MIRAVA · ARTICLE"}</span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">{article.title}</h2>
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{article.excerpt}</p>
            <span className="mt-4 inline-block text-sm font-bold text-mirava-600">{language === "vi" ? "Đọc tiếp →" : "Read more →"}</span>
          </a>)}
        </div>
        {unavailable && <p role="alert" className="mt-8 rounded-lg border border-amber-300 bg-amber-50 p-6 text-amber-950">{language === "vi" ? "Không thể tải bài viết. Vui lòng kiểm tra kết nối và cấu hình MySQL." : "Articles are unavailable. Check the MySQL connection and configuration."}</p>}
        {!unavailable && articles.length === 0 && <p className="mt-8 rounded-lg border border-slate-200 bg-white p-6 text-slate-500">{language === "vi" ? "Chưa có bài viết được đăng." : "No articles have been published yet."}</p>}
      </section>
    </main>
  );
}
