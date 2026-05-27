import { Clock, ExternalLink, Timer, User } from "lucide-react";
import { CategoryBadge } from "@/components/ui";
import { formatRelativeTime } from "@/lib/utils";
import type { Article } from "@/types";

interface ArticleHeaderProps {
  article: Article;
}

export function ArticleHeader({ article }: ArticleHeaderProps) {
  return (
    <header className="animate-reveal-soft mb-0">
      <CategoryBadge category={article.categoria} size="md" />

      <h1 className="mt-5 max-w-[20rem] font-[family-name:var(--font-display)] text-3xl font-bold leading-[1.08] text-white sm:max-w-5xl sm:text-4xl md:text-5xl lg:text-6xl">
        {article.titulo}
      </h1>

      <p className="mt-4 max-w-[20rem] font-[family-name:var(--font-body)] text-lg leading-relaxed text-white/78 sm:max-w-3xl md:text-2xl">
        {article.subtitulo}
      </p>

      {/* Metadata */}
      <div className="glass-subtle mt-7 flex max-w-4xl flex-wrap items-center gap-3 rounded-lg p-3 font-[family-name:var(--font-ui)] text-sm text-white/68">
        <span className="flex items-center gap-1.5">
          <User size={14} />
          Redaccion TECKNOW
        </span>
        <span className="flex items-center gap-1.5">
          <Clock size={14} />
          {formatRelativeTime(article.publishedAt)}
        </span>
        <span className="flex items-center gap-1.5">
          <Timer size={14} />
          {article.readingTimeMinutes} min lectura
        </span>
        {article.fuenteOriginal && (
          <a
            href={article.fuenteOriginal}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[var(--color-accent-text)] transition-colors hover:text-white"
          >
            <ExternalLink size={14} />
            Fuente original
          </a>
        )}
      </div>
    </header>
  );
}
