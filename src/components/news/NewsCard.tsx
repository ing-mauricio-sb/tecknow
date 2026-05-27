"use client";

import Link from "next/link";
import Image from "next/image";
import { Clock, ArrowRight } from "lucide-react";
import { CategoryBadge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/lib/utils";
import { useInView } from "@/hooks/useInView";
import { staggerStyle } from "@/lib/animations";
import type { ArticleSummary } from "@/types";

interface NewsCardProps {
  article: ArticleSummary;
  variant?: "featured" | "default" | "compact";
  index?: number;
}

export function NewsCard({
  article,
  variant = "default",
  index = 0,
}: NewsCardProps) {
  const { ref, isInView } = useInView({ threshold: 0.1 });

  if (variant === "featured") {
    return (
      <Link href={`/${article.slug}`} className="group block">
        <article
          ref={ref}
          className={cn(
            "story-card relative min-h-[480px] overflow-hidden rounded-lg border border-white/[0.1] bg-[var(--color-bg-surface)] shadow-[0_24px_90px_rgba(0,0,0,0.34)] transition-all duration-500 hover:-translate-y-1 hover:border-[var(--color-border-hover)] md:min-h-[540px]",
            isInView ? "animate-fade-scale opacity-100" : "opacity-100"
          )}
        >
          {article.imagenUrl ? (
            <Image
              src={article.imagenUrl}
              alt={article.titulo}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, 60vw"
              priority
            />
          ) : (
            <div className="absolute inset-0 bg-[var(--color-bg-elevated)]" />
          )}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_24%_18%,rgba(216,180,254,0.22),transparent_30%),linear-gradient(180deg,rgba(9,10,18,0.04)_0%,rgba(9,10,18,0.42)_38%,rgba(9,10,18,0.94)_100%)]" />

          <div className="absolute inset-x-0 bottom-0 z-10 p-5 md:p-7 lg:p-8">
            <CategoryBadge category={article.categoria} size="md" />
            <h2 className="mt-4 max-w-[19rem] font-[family-name:var(--font-display)] text-2xl font-bold leading-[1.08] text-white sm:max-w-3xl sm:text-3xl md:text-4xl lg:text-5xl">
              {article.titulo}
            </h2>
            <p className="mt-3 line-clamp-2 max-w-[19rem] font-[family-name:var(--font-body)] text-base leading-relaxed text-white/78 sm:max-w-2xl md:text-lg">
              {article.subtitulo}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="glass-subtle flex items-center gap-1.5 rounded-lg px-3 py-2 font-[family-name:var(--font-ui)] text-xs text-white/78">
                <Clock size={13} />
                {formatRelativeTime(article.publishedAt)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-2 font-[family-name:var(--font-ui)] text-xs font-bold text-[var(--color-accent-dark)] transition-transform group-hover:translate-x-1">
                Leer analisis <ArrowRight size={13} />
              </span>
            </div>
          </div>
        </article>
      </Link>
    );
  }

  if (variant === "compact") {
    return (
      <Link href={`/${article.slug}`} className="group block">
        <article className="story-card flex gap-3 overflow-hidden rounded-lg p-2 transition-all duration-200 hover:bg-white/[0.06]">
          {article.imagenUrl && (
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
              <Image
                src={article.imagenUrl}
                alt={article.titulo}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="64px"
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h4 className="line-clamp-2 font-[family-name:var(--font-display)] text-sm font-semibold leading-snug text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-accent-text)]">
              {article.titulo}
            </h4>
            <span className="mt-1 flex items-center gap-1 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)]">
              <Clock size={10} />
              {formatRelativeTime(article.publishedAt)}
            </span>
          </div>
        </article>
      </Link>
    );
  }

  return (
    <Link href={`/${article.slug}`} className="group block h-full">
      <article
        ref={ref}
        className={cn(
          "glass-card story-card h-full overflow-hidden rounded-lg transition-all duration-300 hover:-translate-y-1.5",
          isInView ? "animate-fade-up opacity-100" : "opacity-100"
        )}
        style={isInView ? staggerStyle(index) : undefined}
      >
        <div className="relative aspect-[16/10] overflow-hidden">
          {article.imagenUrl ? (
            <Image
              src={article.imagenUrl}
              alt={article.titulo}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
              loading="lazy"
            />
          ) : (
            <div className="h-full w-full bg-[var(--color-bg-elevated)]" />
          )}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[var(--color-bg-primary)]/70 to-transparent" />
        </div>

        <div className="p-4">
          <CategoryBadge category={article.categoria} />
          <h3 className="mt-2 line-clamp-2 font-[family-name:var(--font-display)] text-lg font-bold leading-snug text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-accent-text)]">
            {article.titulo}
          </h3>
          <p className="mt-2 line-clamp-3 font-[family-name:var(--font-ui)] text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {article.resumen[0]}
          </p>
          <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)]">
            <Clock size={12} />
            {formatRelativeTime(article.publishedAt)}
            <span className="text-[var(--color-border)]">&middot;</span>
            {article.readingTimeMinutes} min lectura
          </div>
        </div>
      </article>
    </Link>
  );
}
