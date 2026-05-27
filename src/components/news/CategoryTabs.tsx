"use client";

import { useState } from "react";
import * as LucideIcons from "lucide-react";
import { CATEGORY_CONFIG } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { NewsCard } from "./NewsCard";
import type { ArticleSummary, CategorySlug } from "@/types";

interface CategoryTabsProps {
  articlesByCategory: Record<CategorySlug, ArticleSummary[]>;
}

const tabCategories: CategorySlug[] = [
  "tech",
  "finanzas",
  "negocios",
  "global",
  "curiosidad",
  "latam",
];

export function CategoryTabs({ articlesByCategory }: CategoryTabsProps) {
  const [active, setActive] = useState<CategorySlug>("tech");

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 lg:px-8">
      <div className="mb-7 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-[family-name:var(--font-mono)] text-xs uppercase text-[var(--color-accent-text)]">
            Inteligencia por vertical
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold md:text-3xl">
            Explorar por categoria
          </h2>
        </div>
        <p className="max-w-md font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-muted)]">
          Cambia el foco sin perder contexto: tecnologia, mercados, negocios y ciencia en una sola lectura.
        </p>
      </div>

      {/* Tabs */}
      <div className="glass-subtle mb-8 flex gap-1 overflow-x-auto rounded-lg p-1.5 scrollbar-hide">
        {tabCategories.map((slug) => {
          const config = CATEGORY_CONFIG[slug];
          const IconComponent = LucideIcons[
            config.icon as keyof typeof LucideIcons
          ] as React.ComponentType<{ size: number }>;

          return (
            <button
              key={slug}
              onClick={() => setActive(slug)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-md px-4 py-2.5 font-[family-name:var(--font-ui)] text-sm font-bold transition-all duration-200",
                active === slug
                  ? "bg-white text-[var(--color-accent-dark)] shadow-[0_10px_24px_rgba(0,0,0,0.2)]"
                  : "text-[var(--color-text-muted)] hover:bg-white/[0.06] hover:text-[var(--color-text-secondary)]"
              )}
            >
              {IconComponent && <IconComponent size={16} />}
              <span className="hidden sm:inline">{config.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div key={active} className="animate-tab-in">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(articlesByCategory[active] || []).slice(0, 6).map((article, i) => (
            <NewsCard key={article.id} article={article} index={i} />
          ))}
        </div>
        {(!articlesByCategory[active] ||
          articlesByCategory[active].length === 0) && (
          <p className="py-12 text-center font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-muted)]">
            No hay articulos en esta categoria aun.
          </p>
        )}
      </div>
    </section>
  );
}
