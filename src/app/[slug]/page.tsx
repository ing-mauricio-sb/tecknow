export const revalidate = 86400;

import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  Clock,
  ExternalLink,
  Share2,
  Sparkles,
  Timer,
} from "lucide-react";
import { getArticleBySlug, getRelatedArticles } from "@/lib/articles";
import { ArticleHeader, ArticleBody, WhyItMatters } from "@/components/article";
import { ArticleChatbot } from "@/components/article";
import { ReadingProgress } from "@/components/layout";
import { CategoryBadge } from "@/components/ui";
import { NewsCard } from "@/components/news";
import { AdSlot } from "@/components/ads";
import { ArticleJsonLd } from "@/components/seo/ArticleJsonLd";
import { formatRelativeTime } from "@/lib/utils";
import type { Metadata } from "next";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) return { title: "Articulo no encontrado" };

  return {
    title: article.titulo,
    description: article.subtitulo,
    keywords: article.tags,
    authors: [{ name: "TECKNOW" }],
    alternates: {
      canonical: `https://www.tecknow.news/${slug}`,
    },
    openGraph: {
      title: article.titulo,
      description: article.subtitulo,
      type: "article",
      publishedTime: article.publishedAt,
      modifiedTime: article.publishedAt,
      section: article.categoria,
      tags: article.tags,
      url: `https://www.tecknow.news/${slug}`,
      images: article.imagenUrl
        ? [{ url: article.imagenUrl, width: 1200, height: 630, alt: article.titulo }]
        : [{ url: "/og-default.svg", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: article.titulo,
      description: article.subtitulo,
      images: article.imagenUrl ? [article.imagenUrl] : ["/og-default.svg"],
    },
  };
}

function XShareIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function LinkedInShareIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) notFound();

  const relatedArticles = await getRelatedArticles(
    article.id,
    article.categoria
  );

  const bodyParagraphs = article.cuerpo.split("\n\n");
  const adInsertIndex = Math.min(2, Math.floor(bodyParagraphs.length / 3));
  const bodyBefore = bodyParagraphs.slice(0, adInsertIndex).join("\n\n");
  const bodyAfter = bodyParagraphs.slice(adInsertIndex).join("\n\n");

  const shareUrl = `https://www.tecknow.news/${article.slug}`;
  const shareText = encodeURIComponent(article.titulo);

  return (
    <>
      <ArticleJsonLd article={article} />
      <ReadingProgress />

      <section className="relative isolate overflow-hidden border-b border-white/[0.08]">
        {article.imagenUrl ? (
          <Image
            src={article.imagenUrl}
            alt={article.titulo}
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
        ) : (
          <div className="absolute inset-0 bg-[var(--color-bg-elevated)]" />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(216,180,254,0.22),transparent_32%),linear-gradient(180deg,rgba(9,10,18,0.58)_0%,rgba(9,10,18,0.78)_45%,rgba(9,10,18,0.98)_100%)]" />

        <div className="relative mx-auto max-w-7xl px-4 py-10 lg:px-8 lg:py-16">
          <nav
            aria-label="Breadcrumb"
            className="mb-9 font-[family-name:var(--font-ui)] text-xs text-white/58"
          >
            <ol className="glass-subtle inline-flex max-w-full items-center gap-1.5 rounded-lg px-3 py-2">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Inicio
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/categoria/${article.categoria}`}
                  className="transition-colors hover:text-white"
                >
                  {article.categoria.charAt(0).toUpperCase() + article.categoria.slice(1)}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="max-w-[180px] truncate sm:max-w-xs" aria-current="page">
                {article.titulo}
              </li>
            </ol>
          </nav>

          <ArticleHeader article={article} />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8 lg:py-14">
        <div className="lg:grid lg:grid-cols-[minmax(0,760px)_320px] lg:gap-12">
          <article className="max-w-[760px]">
            <section className="glass-subtle story-card mb-8 overflow-hidden rounded-lg p-5 md:p-6">
              <div className="mb-4 flex items-center gap-2">
                <Sparkles size={18} className="text-[var(--color-accent-text)]" />
                <h2 className="font-[family-name:var(--font-ui)] text-sm font-bold uppercase text-[var(--color-accent-text)]">
                  Resumen clave
                </h2>
              </div>
              <ul className="space-y-3">
                {article.resumen.map((bullet, i) => (
                  <li
                    key={i}
                    className="grid grid-cols-[28px_1fr] gap-3 font-[family-name:var(--font-ui)] text-[15px] leading-relaxed text-[var(--color-text-secondary)]"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-xs font-bold text-[var(--color-accent-dark)]">
                      {i + 1}
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </section>

            <WhyItMatters content={article.porQueImporta} />

            <ArticleBody content={bodyBefore} />

            <AdSlot format="fluid" />

            <ArticleBody content={bodyAfter} />

            <div className="glass-subtle mt-10 rounded-lg p-5">
              <div className="flex flex-wrap gap-2">
                {article.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/[0.09] bg-white/[0.045] px-3 py-1 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-accent-text)]/35 hover:text-[var(--color-text-primary)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1.5 font-[family-name:var(--font-ui)] text-xs font-bold uppercase text-[var(--color-text-muted)]">
                  <Share2 size={13} />
                  Compartir
                </span>
                <a
                  href={`https://x.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:bg-white/[0.07] hover:text-[var(--color-text-primary)]"
                  aria-label="Compartir en X"
                >
                  <XShareIcon />
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:bg-white/[0.07] hover:text-[var(--color-text-primary)]"
                  aria-label="Compartir en LinkedIn"
                >
                  <LinkedInShareIcon />
                </a>
                <a
                  href={article.fuenteOriginal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto flex items-center gap-1 rounded-lg px-3 py-2 font-[family-name:var(--font-ui)] text-xs font-bold text-[var(--color-text-muted)] transition-colors hover:bg-white/[0.07] hover:text-[var(--color-accent-text)]"
                >
                  <ExternalLink size={12} />
                  Fuente original
                </a>
              </div>
            </div>

            {relatedArticles.length > 0 && (
              <section className="mt-12 border-t border-white/[0.08] pt-8">
                <h2 className="mb-6 font-[family-name:var(--font-display)] text-2xl font-bold">
                  Seguir leyendo
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedArticles.map((a) => (
                    <NewsCard key={a.id} article={a} variant="compact" />
                  ))}
                </div>
              </section>
            )}
          </article>

          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-5">
              <div className="glass-subtle rounded-lg p-4">
                <h3 className="mb-4 font-[family-name:var(--font-ui)] text-xs font-bold uppercase text-[var(--color-text-muted)]">
                  Guia de lectura
                </h3>
                <div className="space-y-3 font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-secondary)]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <BookOpen size={15} className="text-[var(--color-accent-text)]" />
                      Categoria
                    </span>
                    <CategoryBadge category={article.categoria} />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <Timer size={15} className="text-[var(--color-accent-text)]" />
                      Lectura
                    </span>
                    <span>{article.readingTimeMinutes} min</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <Clock size={15} className="text-[var(--color-accent-text)]" />
                      Publicado
                    </span>
                    <span>{formatRelativeTime(article.publishedAt)}</span>
                  </div>
                </div>
              </div>

              <ArticleChatbot article={article} />

              <AdSlot format="rectangle" className="my-0" />

              {relatedArticles.length > 0 && (
                <div className="glass-subtle rounded-lg p-4">
                  <h3 className="mb-3 font-[family-name:var(--font-ui)] text-xs font-bold uppercase text-[var(--color-text-muted)]">
                    Relacionados
                  </h3>
                  <div className="space-y-1">
                    {relatedArticles.map((a) => (
                      <NewsCard key={a.id} article={a} variant="compact" />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      <div className="lg:hidden">
        <AdSlot format="auto" />
      </div>

      <div className="lg:hidden">
        <ArticleChatbot article={article} />
      </div>
    </>
  );
}
