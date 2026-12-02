import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/lib/db";

type Article = { title: string; excerpt: string; body: string; language: "vi" | "en"; published_at: Date | null };

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const findArticle = cache(async (slug: string, language: string): Promise<Article | null> => {
  const [results] = await getDb().query(
    "SELECT title, excerpt, body, language, published_at FROM posts WHERE slug = ? AND language = ? AND status = 'published' LIMIT 1",
    [slug, language],
  );
  return (results as Article[])[0] ?? null;
});

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const [{ slug }, { lang }] = await Promise.all([params, searchParams]);
  try {
    const article = await findArticle(slug, lang === "en" ? "en" : "vi");
    return article ? { title: `${article.title} | MIRAVA`, description: article.excerpt } : {};
  } catch (error) {
    console.error("Article metadata could not be loaded:", error);
    return {};
  }
}

export default async function ArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, { lang }] = await Promise.all([params, searchParams]);
  const language = lang === "en" ? "en" : "vi";
  let article: Article | null;
  try {
    article = await findArticle(slug, language);
  } catch (error) {
    console.error("Article could not be loaded:", error);
    return <main className="mx-auto min-h-screen max-w-3xl px-5 py-16"><a href="/articles" className="font-semibold text-mirava-600">← Articles</a><p role="alert" className="mt-6 rounded-md border border-amber-300 bg-amber-50 p-5 text-amber-950">Article content is temporarily unavailable. Check the MySQL connection and try again.</p></main>;
  }
  if (!article) notFound();

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-5 py-5"><a href="/" className="font-extrabold tracking-widest text-slate-900">MIRAVA</a></div>
      </header>
      <article className="mx-auto max-w-3xl px-5 py-12">
        <a href={`/articles?lang=${language}`} className="text-sm font-semibold text-mirava-600">← {language === "vi" ? "Tất cả bài viết" : "All articles"}</a>
        <h1 className="mt-5 text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">{article.title}</h1>
        <p className="mt-4 border-l-4 border-mirava-600 pl-4 text-lg leading-relaxed text-slate-600">{article.excerpt}</p>
        <div className="mt-8 whitespace-pre-wrap text-base leading-8 text-slate-700">{article.body}</div>
      </article>
    </main>
  );
}
