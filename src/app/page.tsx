export const revalidate = 3600;

import Link from "next/link";
import Image from "next/image";
import { MapPin, Clock, ArrowRight, Radio, Sparkles } from "lucide-react";
import { getArticles, getBreakingArticles } from "@/lib/articles";
import { CategoryBadge } from "@/components/ui";
import {
  BreakingTicker,
  NewsCard,
  CategoryTabs,
  NewsletterSignup,
} from "@/components/news";
import { AdSlot } from "@/components/ads";
import { formatRelativeTime } from "@/lib/utils";
import type { CategorySlug } from "@/types";

export default async function HomePage() {
  const [allArticles, breakingArticles] = await Promise.all([
    getArticles({ limit: 20 }),
    getBreakingArticles(),
  ]);

  const heroArticle = allArticles[0];
  const sideArticles = allArticles.slice(1, 4);
  const gridArticles = allArticles.slice(4, 10);
  const latamArticles = allArticles.filter((a) => a.categoria === "latam");

  const articlesByCategory = {} as Record<CategorySlug, typeof allArticles>;
  for (const article of allArticles) {
    if (!articlesByCategory[article.categoria]) {
      articlesByCategory[article.categoria] = [];
    }
    articlesByCategory[article.categoria].push(article);
  }

  return (
    <>
      <h1 className="sr-only">
        TECKNOW - Noticias de Tecnologia, Economia y Negocios para Latinoamerica
      </h1>

      <BreakingTicker articles={breakingArticles} />

      <section className="ambient-panel relative isolate overflow-hidden border-b border-white/[0.08]">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-8 lg:px-8 lg:pb-16">
          <div className="mb-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
            <div className="animate-reveal-soft">
              <div className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.06] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs uppercase text-[var(--color-accent-text)] backdrop-blur-xl">
                <Radio size={14} className="animate-pulse-dot" />
                TECKNOW Radar
              </div>
              <p className="mt-5 max-w-[20rem] font-[family-name:var(--font-display)] text-3xl font-bold leading-[1.08] text-white sm:max-w-4xl sm:text-4xl md:text-6xl">
                Lo que cambia el codigo, el producto y el negocio.
              </p>
              <p className="mt-4 max-w-[20rem] font-[family-name:var(--font-ui)] text-base leading-relaxed text-[var(--color-text-secondary)] sm:max-w-2xl md:text-lg">
                Noticias importantes para decidir mejor: tecnologia, finanzas,
                startups, IA y mercados en lectura ejecutiva.
              </p>
            </div>

            <div className="glass-subtle hidden max-w-[20rem] rounded-lg p-4 sm:block sm:max-w-none">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--color-accent-dark)]">
                  <Sparkles size={18} />
                </div>
                <div>
                  <p className="font-[family-name:var(--font-ui)] text-sm font-bold text-[var(--color-text-primary)]">
                    Briefing vivo
                  </p>
                  <p className="mt-1 font-[family-name:var(--font-ui)] text-sm leading-relaxed text-[var(--color-text-muted)]">
                    {allArticles.length} historias curadas para lectores que
                    necesitan contexto, no volumen.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.75fr)]">
            {heroArticle && <NewsCard article={heroArticle} variant="featured" />}

            <div className="glass rounded-lg p-4">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs uppercase text-[var(--color-accent-text)]">
                    Lecturas rapidas
                  </p>
                  <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold">
                    Senales para hoy
                  </h2>
                </div>
                <Link
                  href="/buscar"
                  className="rounded-lg p-2 text-[var(--color-text-muted)] transition-all hover:bg-white/[0.07] hover:text-white"
                  aria-label="Buscar noticias"
                >
                  <ArrowRight size={18} />
                </Link>
              </div>

              <div className="space-y-3">
                {sideArticles.map((article) => (
                  <Link
                    key={article.id}
                    href={`/${article.slug}`}
                    className="story-card group flex gap-4 overflow-hidden rounded-lg border border-white/[0.07] bg-white/[0.035] p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--color-border-hover)] hover:bg-white/[0.06]"
                  >
                    {article.imagenUrl && (
                      <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-lg">
                        <Image
                          src={article.imagenUrl}
                          alt={article.titulo}
                          fill
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                          sizes="112px"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <CategoryBadge category={article.categoria} />
                      <h3 className="mt-2 line-clamp-2 font-[family-name:var(--font-display)] text-base font-bold leading-snug text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-accent-text)]">
                        {article.titulo}
                      </h3>
                      <span className="mt-2 flex items-center gap-1.5 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)]">
                        <Clock size={12} />
                        {formatRelativeTime(article.publishedAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <AdSlot format="horizontal" />

      <section className="mx-auto max-w-7xl px-4 py-14 lg:px-8">
        <div className="mb-7 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs uppercase text-[var(--color-accent-text)]">
              Ultima seleccion
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold md:text-3xl">
              Noticias que merecen tu atencion
            </h2>
          </div>
          <p className="max-w-md font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-muted)]">
            Piezas cortas con impacto claro para equipos de software, producto y
            negocio.
          </p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {gridArticles.map((article, i) => (
            <NewsCard key={article.id} article={article} index={i} />
          ))}
        </div>
      </section>

      {latamArticles.length > 0 && (
        <section className="hairline-top bg-[var(--color-bg-surface)]/42 py-14 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-4 lg:px-8">
            <div className="mb-7 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-cat-latam)]/14 text-[var(--color-cat-latam)] ring-1 ring-[var(--color-cat-latam)]/25">
                  <MapPin size={22} aria-hidden="true" />
                </div>
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs uppercase text-[var(--color-cat-latam)]">
                    Region
                  </p>
                  <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold md:text-3xl">
                    Latam Focus
                  </h2>
                </div>
              </div>
              <p className="max-w-md font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-muted)]">
                Contexto regional para entender oportunidades, regulacion y
                mercado.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {latamArticles.slice(0, 4).map((article) => (
                <Link
                  key={article.id}
                  href={`/${article.slug}`}
                  className="glass-card story-card group overflow-hidden rounded-lg p-4 transition-all duration-300 hover:-translate-y-1"
                >
                  <CategoryBadge category={article.categoria} />
                  <h3 className="mt-3 line-clamp-2 font-[family-name:var(--font-display)] text-base font-bold leading-snug text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-accent-text)]">
                    {article.titulo}
                  </h3>
                  <p className="mt-2 line-clamp-3 font-[family-name:var(--font-ui)] text-sm leading-relaxed text-[var(--color-text-secondary)]">
                    {article.subtitulo}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 font-[family-name:var(--font-ui)] text-xs font-bold text-[var(--color-accent-text)] transition-transform group-hover:translate-x-1">
                    Leer <ArrowRight size={12} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <AdSlot format="rectangle" />

      <CategoryTabs articlesByCategory={articlesByCategory} />

      <NewsletterSignup />
    </>
  );
}
