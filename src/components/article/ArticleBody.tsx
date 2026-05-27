import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ArticleBodyProps {
  content: string;
}

export function ArticleBody({ content }: ArticleBodyProps) {
  return (
    <div className="article-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => (
            <h2 className="mb-4 mt-10 border-t border-white/[0.08] pt-8 font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--color-text-primary)] md:text-3xl">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-3 mt-7 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--color-text-primary)]">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-5 max-w-[68ch] font-[family-name:var(--font-body)] text-[18px] leading-[1.9] text-[var(--color-text-primary)]">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="mb-5 ml-4 list-disc space-y-2 font-[family-name:var(--font-body)] text-[18px] leading-[1.85] text-[var(--color-text-primary)]">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-5 ml-4 list-decimal space-y-2 font-[family-name:var(--font-body)] text-[18px] leading-[1.85] text-[var(--color-text-primary)]">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-1">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-bold text-[var(--color-text-primary)]">
              {children}
            </strong>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-accent-text)] underline decoration-[var(--color-accent-text)]/35 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="glass-subtle my-8 rounded-lg border-l-4 border-[var(--color-accent)] p-5 font-[family-name:var(--font-body)] text-xl italic leading-relaxed text-[var(--color-text-secondary)]">
              {children}
            </blockquote>
          ),
          code: ({ className, children }) => {
            const isBlock = className?.includes("language-");
            if (isBlock) {
              return (
                <code className="block overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[#0A0A14] p-5 font-[family-name:var(--font-mono)] text-sm leading-relaxed text-[var(--color-text-primary)]">
                  {children}
                </code>
              );
            }
            return (
              <code className="rounded bg-[var(--color-border)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-sm text-[var(--color-accent-text)]">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="my-6 overflow-hidden rounded-lg">{children}</pre>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
