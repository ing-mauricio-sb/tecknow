import { notFound } from "next/navigation";
import Link from "next/link";
import * as LucideIcons from "lucide-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  getArticles,
  getArticleCount,
  getLatamCountries,
} from "@/lib/articles";
import { getCategoryBySlug } from "@/lib/categories";
import { CATEGORY_CONFIG } from "@/lib/constants";
import { getCountryInfo, REGIONAL_FLAG } from "@/lib/countries";
import { NewsCard } from "@/components/news";
import { AdSlot } from "@/components/ads";
import type { Metadata } from "next";
import type { CategorySlug } from "@/types";

const ARTICLES_PER_PAGE = 12;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; country?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug as CategorySlug);

  if (!category) return { title: "Categoria no encontrada" };

  return {
    title: `${category.name} — Noticias de ${category.name}`,
    description: category.description,
    keywords: [`noticias ${category.name.toLowerCase()}`, "tecnologia", "latinoamerica", category.slug],
    alternates: {
      canonical: `https://www.tecknow.news/categoria/${slug}`,
    },
    openGraph: {
      type: "website",
      title: `${category.name} | TECKNOW`,
      description: category.description,
      url: `https://www.tecknow.news/categoria/${slug}`,
      images: [{ url: "/og-default.svg", width: 1200, height: 630 }],
    },
  };
}

export const revalidate = 3600;

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page: pageParam, country: countryParam } = await searchParams;
  const category = await getCategoryBySlug(slug as CategorySlug);

  if (!category) notFound();

  const isLatam = category.slug === "latam";
  const selectedCountry = isLatam && countryParam
    ? countryParam.toUpperCase()
    : undefined;

  const currentPage = Math.max(1, parseInt(pageParam || "1", 10) || 1);
  const offset = (currentPage - 1) * ARTICLES_PER_PAGE;

  const [articles, totalCount, availableCountries] = await Promise.all([
    getArticles({
      category: category.slug,
      limit: ARTICLES_PER_PAGE,
      offset,
      country: selectedCountry,
    }),
    getArticleCount(category.slug, selectedCountry),
    isLatam ? getLatamCountries(30) : Promise.resolve([] as string[]),
  ]);

  const totalPages = Math.ceil(totalCount / ARTICLES_PER_PAGE);
  const config = CATEGORY_CONFIG[category.slug];
  const IconComponent = LucideIcons[
    config.icon as keyof typeof LucideIcons
  ] as React.ComponentType<{ size: number; className?: string }>;

  const chipBaseClass =
    "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-[family-name:var(--font-ui)] text-sm transition-all";
  const chipInactiveClass =
    "border-white/[0.09] bg-white/[0.04] text-[var(--color-text-secondary)] hover:border-white/[0.18] hover:bg-white/[0.08] hover:text-white";
  const chipActiveClass =
    "border-[var(--color-cat-latam)]/40 bg-[var(--color-cat-latam)]/14 text-[var(--color-cat-latam)]";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 lg:px-8">
      {/* Category Header */}
      <header className="ambient-panel glass relative mb-10 overflow-hidden rounded-lg p-8 md:p-12">
        {IconComponent && (
          <IconComponent
            size={200}
            className="absolute -right-8 -bottom-8 opacity-[0.03]"
          />
        )}
        <div className="relative">
          <div
            className="mb-4 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-bold"
            style={{
              color: config.color,
              backgroundColor: `${config.color}15`,
            }}
          >
            {IconComponent && <IconComponent size={16} className="shrink-0" />}
            {config.label}
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold md:text-5xl">
            {category.name}
          </h1>
          <p className="mt-3 max-w-2xl font-[family-name:var(--font-ui)] text-base leading-relaxed text-[var(--color-text-secondary)]">
            {category.description}
          </p>
          <p className="mt-4 inline-flex rounded-lg border border-white/[0.08] bg-white/[0.045] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs text-[var(--color-text-muted)]">
            {totalCount} articulo{totalCount !== 1 && "s"}
          </p>
        </div>
      </header>

      <AdSlot format="horizontal" />

      {/* Country chips — only on LATAM Focus */}
      {isLatam && availableCountries.length > 0 && (
        <nav
          className="mt-8 flex flex-wrap gap-2"
          aria-label="Filtrar por pais"
        >
          <Link
            href={`/categoria/${slug}`}
            className={`${chipBaseClass} ${
              !selectedCountry ? chipActiveClass : chipInactiveClass
            }`}
            scroll={false}
          >
            Todos
          </Link>
          {availableCountries.map((code) => {
            const info = getCountryInfo(code);
            const active = selectedCountry === code;
            return (
              <Link
                key={code}
                href={`/categoria/${slug}?country=${code}`}
                className={`${chipBaseClass} ${
                  active ? chipActiveClass : chipInactiveClass
                }`}
                scroll={false}
              >
                <span aria-hidden="true">
                  {info?.flag ?? REGIONAL_FLAG}
                </span>
                {info?.name ?? code}
              </Link>
            );
          })}
          {selectedCountry && !availableCountries.includes(selectedCountry) && (
            <Link
              href={`/categoria/${slug}?country=${selectedCountry}`}
              className={`${chipBaseClass} ${chipActiveClass}`}
              scroll={false}
            >
              <span aria-hidden="true">
                {getCountryInfo(selectedCountry)?.flag ?? REGIONAL_FLAG}
              </span>
              {getCountryInfo(selectedCountry)?.name ?? selectedCountry}
            </Link>
          )}
          <span className="ml-auto inline-flex items-center font-[family-name:var(--font-mono)] text-xs text-[var(--color-text-muted)]">
            {selectedCountry
              ? `Filtrando ${getCountryInfo(selectedCountry)?.name ?? selectedCountry}`
              : `${availableCountries.length} ${availableCountries.length === 1 ? "pais" : "paises"} con cobertura reciente`}
          </span>
        </nav>
      )}
      {isLatam && availableCountries.length === 0 && !selectedCountry && (
        <p className="mt-8 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)]">
          Aun no hay paises etiquetados en los ultimos 30 dias. El filtro
          por pais aparecera cuando se publiquen noticias regionales con
          pais identificado.
        </p>
      )}

      {/* Articles grid */}
      {articles.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, i) => (
            <NewsCard key={article.id} article={article} index={i} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <p className="font-[family-name:var(--font-ui)] text-[var(--color-text-muted)]">
            {isLatam && selectedCountry
              ? `No hay articulos publicados para ${
                  getCountryInfo(selectedCountry)?.name ?? selectedCountry
                } en este momento.`
              : "No hay articulos en esta categoria aun."}
          </p>
        </div>
      )}

      {/* Pagination — preserva el filtro de pais */}
      {totalPages > 1 && (() => {
        const buildHref = (p: number) => {
          const qs = new URLSearchParams();
          qs.set("page", String(p));
          if (selectedCountry) qs.set("country", selectedCountry);
          return `/categoria/${slug}?${qs.toString()}`;
        };
        return (
          <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Paginacion">
            {currentPage > 1 ? (
              <Link
                href={buildHref(currentPage - 1)}
                className="flex items-center gap-1 rounded-lg border border-white/[0.09] px-4 py-2 font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-white/[0.07] hover:text-white"
              >
                <ChevronLeft size={16} />
                Anterior
              </Link>
            ) : (
              <span className="flex items-center gap-1 rounded-lg border border-white/[0.09] px-4 py-2 font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-muted)] opacity-40">
                <ChevronLeft size={16} />
                Anterior
              </span>
            )}

            <span className="px-4 font-[family-name:var(--font-mono)] text-sm text-[var(--color-text-muted)]">
              {currentPage} / {totalPages}
            </span>

            {currentPage < totalPages ? (
              <Link
                href={buildHref(currentPage + 1)}
                className="flex items-center gap-1 rounded-lg border border-white/[0.09] px-4 py-2 font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-white/[0.07] hover:text-white"
              >
                Siguiente
                <ChevronRight size={16} />
              </Link>
            ) : (
              <span className="flex items-center gap-1 rounded-lg border border-white/[0.09] px-4 py-2 font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-muted)] opacity-40">
                Siguiente
                <ChevronRight size={16} />
              </span>
            )}
          </nav>
        );
      })()}

      {articles.length > 3 && <AdSlot format="rectangle" />}
    </div>
  );
}
