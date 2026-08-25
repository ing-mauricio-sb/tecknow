# AdSense Content Quality Improvement — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform TECKNOW's article pipeline to produce high-quality, multi-source, original content that passes Google AdSense review.

**Architecture:** Enhance the existing Gemini-based ingestion pipeline with a research phase using Google Search grounding before article writing. Improve the chatbot with real-time search. Add OG image extraction, new Latam RSS sources, SEO structured data, and editorial credibility signals.

**Tech Stack:** Next.js 16, Vercel AI SDK 6 (`ai`, `@ai-sdk/google`), Google Gemini 2.5 Flash, PostgreSQL (Supabase)

**Spec:** `docs/superpowers/specs/2026-04-13-adsense-content-quality-design.md`

---

## File Map

| Action | File | Responsibility |
|--------|------|----------------|
| Modify | `src/lib/gemini.ts` | Add `researchTopic()`, rewrite `writeArticle()` prompt |
| Modify | `src/app/api/cron/ingest/route.ts` | Integrate research phase, OG images, reduce batch size, add maxDuration |
| Modify | `src/app/api/chat/route.ts` | Add Google Search grounding to chatbot |
| Create | `src/lib/og-image.ts` | Extract Open Graph images from source URLs |
| Modify | `src/lib/rss-sources.ts` | Add 8 Latam/Spanish RSS sources |
| Modify | `src/components/seo/ArticleJsonLd.tsx` | Add BreadcrumbList, improve author, add metaDescription support |
| Modify | `src/app/[slug]/page.tsx` | Add breadcrumbs UI, byline, use metaDescription in metadata |
| Modify | `src/components/article/ArticleHeader.tsx` | Add "Redaccion TECKNOW" byline |
| Modify | `src/app/sobre-nosotros/page.tsx` | Rewrite for editorial credibility |
| Modify | `next.config.ts` | Allow remote images from any HTTPS source |
| Modify | `src/lib/news-apis.ts` | Ensure API sources also pass through research pipeline |

---

### Task 1: Add RSS Sources for Latam and Spanish-Language Coverage

**Files:**
- Modify: `src/lib/rss-sources.ts`

- [ ] **Step 1: Add Latam and Spanish tech sources**

In `src/lib/rss-sources.ts`, add these entries to the `RSS_SOURCES` array, right before the closing `];`:

```typescript
  // ── Medios tech en espanol ──
  {
    name: "Xataka",
    url: "https://www.xataka.com/feedburner.xml",
    defaultCategory: "tech",
  },
  {
    name: "WWWhats New",
    url: "https://wwwhatsnew.com/feed/",
    defaultCategory: "tech",
  },

  // ── Latam tech y startups ──
  {
    name: "FayerWayer",
    url: "https://www.fayerwayer.com/feed/",
    defaultCategory: "latam",
  },
  {
    name: "DPL News",
    url: "https://dplnews.com/feed/",
    defaultCategory: "latam",
  },

  // ── Finanzas y fintech ──
  {
    name: "iProUP",
    url: "https://www.iproup.com/rss",
    defaultCategory: "finanzas",
  },
  {
    name: "Bloomberg Linea",
    url: "https://www.bloomberglinea.com/feed/",
    defaultCategory: "finanzas",
  },
```

- [ ] **Step 2: Verify feeds are reachable**

Run from the project root:
```bash
cd /c/Users/mauri/Documents/Tecknow/tecknow-news && npx tsx -e "
const urls = [
  'https://www.xataka.com/feedburner.xml',
  'https://wwwhatsnew.com/feed/',
  'https://www.fayerwayer.com/feed/',
  'https://dplnews.com/feed/',
  'https://www.iproup.com/rss',
  'https://www.bloomberglinea.com/feed/',
];
Promise.allSettled(urls.map(async u => {
  const r = await fetch(u, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'TECKNOW-Bot/1.0' } });
  return { url: u, status: r.status, ok: r.ok };
})).then(results => results.forEach((r, i) => {
  if (r.status === 'fulfilled') console.log(r.value.ok ? '  OK' : '  FAIL', r.value.status, urls[i]);
  else console.log('  ERR', urls[i], r.reason?.message);
}));
"
```

Expected: Most should return OK 200. For any that fail, replace with an alternative or remove.

- [ ] **Step 3: Commit**

```bash
git add src/lib/rss-sources.ts
git commit -m "feat: add Latam and Spanish RSS sources for better category coverage"
```

---

### Task 2: Create OG Image Extraction Utility

**Files:**
- Create: `src/lib/og-image.ts`
- Modify: `next.config.ts`

- [ ] **Step 1: Create `src/lib/og-image.ts`**

```typescript
export async function fetchOGImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "TECKNOW-Bot/1.0 (+https://www.tecknow.news)" },
      signal: AbortSignal.timeout(5000),
      redirect: "follow",
    });
    if (!res.ok) return null;

    const html = await res.text();

    // Try og:image first, then twitter:image
    const ogMatch = html.match(
      /<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i
    ) || html.match(
      /<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:image["']/i
    );

    if (ogMatch?.[1]) return ogMatch[1];

    const twMatch = html.match(
      /<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i
    ) || html.match(
      /<meta[^>]*content=["']([^"']+)["'][^>]*name=["']twitter:image["']/i
    );

    return twMatch?.[1] ?? null;
  } catch {
    return null;
  }
}
```

- [ ] **Step 2: Update `next.config.ts` to allow remote images from any HTTPS host**

Replace the existing `images` config:

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/og-image.ts next.config.ts
git commit -m "feat: add OG image extraction and allow remote images"
```

---

### Task 3: Rewrite Gemini Pipeline — Research + Article Writing

**Files:**
- Modify: `src/lib/gemini.ts`

This is the most critical task. Replace the entire content of `gemini.ts`.

- [ ] **Step 1: Rewrite `src/lib/gemini.ts` with research phase and improved article writing**

```typescript
import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import type { Article, CategorySlug } from "@/types";
import type { RSSItem } from "@/lib/rss-parser";
import { slugify, estimateReadingTime } from "@/lib/utils";

export interface ScoredItem extends RSSItem {
  defaultCategory: string;
  score: number;
  suggestedCategory: CategorySlug;
}

const ARTICLE_TYPES = ["analisis", "explainer", "comparativa", "reporte"] as const;
type ArticleType = (typeof ARTICLE_TYPES)[number];

function pickArticleType(): ArticleType {
  return ARTICLE_TYPES[Math.floor(Math.random() * ARTICLE_TYPES.length)];
}

const STRUCTURE_PROMPTS: Record<ArticleType, string> = {
  analisis: `Estructura tipo ANALISIS:
## [Titulo de seccion sobre el hecho]
(Describe que paso con datos concretos)
## Contexto y antecedentes
(Background, historia relevante, actores involucrados)
## Implicaciones tecnicas
(Que significa esto para desarrolladores, ingenieros, PMs)
## Impacto en Latinoamerica
(Regulacion, adopcion, oportunidades y riesgos para la region)`,

  explainer: `Estructura tipo EXPLAINER:
## Que es [tema] y por que importa ahora
(Definicion accesible, por que es noticia hoy)
## Como funciona
(Mecanismo tecnico explicado con claridad)
## Que cambia para los profesionales tech
(Impacto practico, que deben saber o hacer)
## Que viene despues
(Proximos pasos, timeline, que observar)`,

  comparativa: `Estructura tipo COMPARATIVA:
## El panorama actual
(Situacion que genera la comparacion)
## [Opcion/Actor A] vs [Opcion/Actor B]
(Comparacion directa con datos, ventajas, desventajas)
## Los datos hablan
(Cifras, benchmarks, estadisticas concretas)
## Que significa para Latam
(Cual es mas relevante para la region y por que)`,

  reporte: `Estructura tipo REPORTE DE DATOS:
## Los numeros clave
(Datos y cifras principales de la noticia)
## Analisis de la tendencia
(Que patron revela esto, hacia donde va)
## Contexto regional
(Como se compara con Latam, datos locales si existen)
## Perspectiva a futuro
(Predicciones informadas, que vigilar)`,
};

export async function scoreRelevance(
  items: (RSSItem & { defaultCategory: string })[]
): Promise<ScoredItem[]> {
  if (items.length === 0) return [];

  const itemList = items
    .map((item, i) => `[${i}] "${item.title}" — ${item.description.slice(0, 200)}`)
    .join("\n");

  try {
    const { text } = await generateText({
      model: google("gemini-2.5-flash"),
      prompt: `Eres editor jefe de TECKNOW.NEWS, portal tech para ingenieros de Latinoamerica.
Evalua cada noticia del 1 al 10 segun relevancia para nuestro publico:
- Profesionales tech, desarrolladores, PMs, CTOs en Latam
- Temas: IA, cloud, fintech, startups, regulacion tech, hardware, ciencia
- Prioriza noticias con impacto directo en la region o en la industria tech global
- Penaliza noticias muy locales de EEUU sin relevancia global, clickbait, o temas triviales

Categorias disponibles: tech|finanzas|negocios|global|curiosidad|latam
- latam: noticias especificamente sobre Latinoamerica, startups latam, regulacion regional
- finanzas: fintech, mercados, criptomonedas, economia digital
- negocios: empresas, adquisiciones, estrategia corporativa
- tech: IA, desarrollo, cloud, hardware, software
- global: geopolitica tech, regulacion internacional
- curiosidad: ciencia, espacio, innovacion inusual

Noticias:
${itemList}

Responde SOLO con JSON array valido, sin markdown ni backticks:
[{"index":0,"score":8,"category":"tech"}, ...]`,
    });

    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];

    const parsed: { index: number; score: number; category: string }[] =
      JSON.parse(jsonMatch[0]);

    return parsed
      .filter((p) => p.index >= 0 && p.index < items.length)
      .map((p) => ({
        ...items[p.index],
        score: p.score,
        suggestedCategory: p.category as CategorySlug,
      }));
  } catch (err) {
    console.error("Gemini scoring failed:", err);
    return [];
  }
}

export async function researchTopic(item: ScoredItem): Promise<string> {
  try {
    const { text } = await generateText({
      model: google("gemini-2.5-flash"),
      tools: {
        google_search: google.tools.googleSearch({}),
      },
      prompt: `Eres un investigador de TECKNOW.NEWS (portal tech para Latinoamerica).

Investiga sobre esta noticia: "${item.title}"
Descripcion: ${item.description.slice(0, 300)}
Fuente: ${item.source} — ${item.link}

BUSCA informacion complementaria:
1. Al menos 2 fuentes adicionales que hablen del mismo tema o evento
2. Datos cuantitativos: cifras, porcentajes, montos, fechas
3. Contexto para Latinoamerica: regulacion regional, adopcion en la region, empresas locales afectadas
4. Reacciones de expertos, analistas o figuras relevantes del sector

Devuelve un RESUMEN ESTRUCTURADO de tu investigacion (max 500 palabras) con las fuentes encontradas.
NO escribas el articulo final — solo el resumen de investigacion.`,
    });
    return text;
  } catch (err) {
    console.error("Research failed:", err);
    return "Investigacion no disponible.";
  }
}

export async function writeArticle(
  item: ScoredItem,
  researchContext: string
): Promise<Omit<Article, "id">> {
  const articleType = pickArticleType();
  const structureGuide = STRUCTURE_PROMPTS[articleType];
  const bulletCount = 3 + Math.floor(Math.random() * 3); // 3 to 5

  const { text } = await generateText({
    model: google("gemini-2.5-flash"),
    prompt: `Eres periodista tech senior de TECKNOW.NEWS, portal para ingenieros y profesionales tech de Latinoamerica.
Redacta un articulo COMPLETO en ESPANOL sintetizando la fuente original y la investigacion adicional.

FUENTE ORIGINAL:
Titulo: ${item.title}
Descripcion: ${item.description}
URL: ${item.link}
Medio: ${item.source}

INVESTIGACION ADICIONAL:
${researchContext}

REGLAS DE REDACCION:
- MINIMO 800 palabras, idealmente 1000-1200. NUNCA menos de 800.
- Sintetiza MULTIPLES fuentes — no solo reescribas la fuente original
- Incluye datos concretos: cifras, fechas, porcentajes, nombres de empresas
- Tono: profesional-tecnico pero accesible. Como un colega senior explicando en la oficina
- NO uses clickbait. NO uses emojis. NO uses frases genéricas como "en un mundo cada vez mas digital"
- Cita las fuentes cuando uses datos especificos ("segun Reuters...", "de acuerdo con...")
- Cada seccion debe aportar informacion nueva, no repetir lo anterior

${structureGuide}

SECCION ESPECIAL — "Por que importa":
Escribe un parrafo completo (80-120 palabras) explicando el impacto especifico para un profesional tech en Latinoamerica. Incluye al menos 1 dato o ejemplo concreto de la region.

Responde SOLO con JSON valido, sin markdown ni backticks, con esta estructura exacta:
{
  "titulo": "titular informativo en espanol, max 100 chars, sin clickbait",
  "subtitulo": "contexto en una linea que complemente el titular, max 200 chars",
  "metaDescription": "descripcion SEO de max 155 chars, incluye keyword principal y es atractiva para hacer clic",
  "resumen": [${Array.from({ length: bulletCount }, (_, i) => `"dato clave ${i + 1}"`).join(", ")}],
  "urgencia": "normal",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "cuerpo": "articulo completo en markdown. MINIMO 800 palabras. Usa ## para subtitulos segun la estructura indicada.",
  "porQueImporta": "parrafo completo de 80-120 palabras sobre impacto en Latam",
  "preguntasChat": [
    {"pregunta": "pregunta relevante 1", "respuesta": "respuesta detallada de 2-3 oraciones"},
    {"pregunta": "pregunta relevante 2", "respuesta": "respuesta detallada de 2-3 oraciones"},
    {"pregunta": "pregunta relevante 3", "respuesta": "respuesta detallada de 2-3 oraciones"},
    {"pregunta": "pregunta relevante 4", "respuesta": "respuesta detallada de 2-3 oraciones"},
    {"pregunta": "pregunta relevante 5", "respuesta": "respuesta detallada de 2-3 oraciones"}
  ]
}`,
  });

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`Gemini returned invalid JSON for: ${item.title}`);

  const parsed = JSON.parse(jsonMatch[0]);

  // Validate minimum word count
  const wordCount = (parsed.cuerpo || "").split(/\s+/).length;
  if (wordCount < 600) {
    throw new Error(`Article too short (${wordCount} words) for: ${item.title}`);
  }

  const slug = slugify(parsed.titulo || item.title);

  return {
    slug,
    titulo: parsed.titulo,
    subtitulo: parsed.subtitulo,
    resumen: parsed.resumen || [],
    categoria: item.suggestedCategory,
    urgencia: parsed.urgencia || "normal",
    tags: parsed.tags || [],
    fuenteOriginal: item.link,
    imagenUrl: null, // Set by caller after OG image fetch
    publishedAt: new Date().toISOString(),
    readingTimeMinutes: estimateReadingTime(parsed.cuerpo || ""),
    cuerpo: parsed.cuerpo,
    porQueImporta: parsed.porQueImporta,
    preguntasChat: parsed.preguntasChat || [],
  };
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /c/Users/mauri/Documents/Tecknow/tecknow-news && npx tsc --noEmit --pretty 2>&1 | head -30
```

Expected: No errors in `gemini.ts`. Other pre-existing errors are OK.

- [ ] **Step 3: Commit**

```bash
git add src/lib/gemini.ts
git commit -m "feat: add multi-source research pipeline and improved article writing prompt"
```

---

### Task 4: Update Ingestion Cron Route

**Files:**
- Modify: `src/app/api/cron/ingest/route.ts`

- [ ] **Step 1: Rewrite the cron route to integrate research, OG images, and validation**

Replace the full content of `src/app/api/cron/ingest/route.ts`:

```typescript
import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { createHash } from "crypto";
import { fetchRSSFeed } from "@/lib/rss-parser";
import { RSS_SOURCES } from "@/lib/rss-sources";
import {
  createArticle,
  articleHashExists,
  saveArticleHash,
} from "@/lib/articles";
import { scoreRelevance, researchTopic, writeArticle } from "@/lib/gemini";
import {
  fetchGNews,
  fetchCurrentsAPI,
  fetchSpaceflightNews,
  fetchAlphaVantageNews,
} from "@/lib/news-apis";
import { fetchOGImage } from "@/lib/og-image";
import type { RSSItem } from "@/lib/rss-parser";

export const maxDuration = 300;

const MAX_ARTICLES_PER_RUN = 3;
const RELEVANCE_THRESHOLD = 7;
const MAX_ITEM_AGE_HOURS = 48;

function isRecent(pubDate: string): boolean {
  if (!pubDate) return true;
  const date = new Date(pubDate);
  if (isNaN(date.getTime())) return true;
  const hoursAgo = (Date.now() - date.getTime()) / (1000 * 60 * 60);
  return hoursAgo <= MAX_ITEM_AGE_HOURS;
}

export async function GET(req: NextRequest) {
  const secret =
    req.headers.get("authorization")?.replace("Bearer ", "") ||
    req.nextUrl.searchParams.get("secret");

  if (secret !== process.env.CRON_SECRET) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startTime = Date.now();
  const log: string[] = [];

  try {
    // Step 1a: Fetch all RSS feeds in parallel
    log.push(`Fetching ${RSS_SOURCES.length} RSS feeds + 4 news APIs...`);
    const feedResults = await Promise.allSettled(
      RSS_SOURCES.map(async (source) => {
        const items = await fetchRSSFeed(source.url, source.name);
        return items.map((item) => ({
          ...item,
          defaultCategory: source.defaultCategory,
        }));
      })
    );

    const allItems: (RSSItem & { defaultCategory: string })[] = [];
    for (const result of feedResults) {
      if (result.status === "fulfilled") allItems.push(...result.value);
    }
    const rssCount = allItems.length;

    // Step 1b: Fetch news APIs in parallel
    const apiResults = await Promise.allSettled([
      fetchGNews(),
      fetchCurrentsAPI(),
      fetchSpaceflightNews(),
      fetchAlphaVantageNews(),
    ]);
    for (const result of apiResults) {
      if (result.status === "fulfilled") allItems.push(...result.value);
    }
    log.push(`Fetched ${rssCount} RSS + ${allItems.length - rssCount} API = ${allItems.length} total items`);

    // Step 2: Filter recent + deduplicate
    const candidates: typeof allItems = [];
    for (const item of allItems) {
      if (!isRecent(item.pubDate)) continue;

      const hash = createHash("sha256")
        .update(`${item.title}|${item.link}`)
        .digest("hex");

      if (!(await articleHashExists(hash))) {
        candidates.push(item);
        if (candidates.length >= MAX_ARTICLES_PER_RUN * 3) break;
      }
    }
    log.push(`${candidates.length} new candidates after dedup`);

    if (candidates.length === 0) {
      return Response.json({
        message: "No new items to process",
        published: 0,
        log,
        durationMs: Date.now() - startTime,
      });
    }

    // Step 3: Score relevance with Gemini
    log.push("Scoring relevance with Gemini...");
    const scored = await scoreRelevance(candidates.slice(0, 15));
    const relevant = scored
      .filter((s) => s.score >= RELEVANCE_THRESHOLD)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ARTICLES_PER_RUN);
    log.push(
      `${scored.length} scored, ${relevant.length} above threshold (>=${RELEVANCE_THRESHOLD})`
    );

    if (relevant.length === 0) {
      return Response.json({
        message: "No relevant items found",
        published: 0,
        log,
        durationMs: Date.now() - startTime,
      });
    }

    // Step 4: Research + Write + Publish each article
    const published: string[] = [];
    for (const item of relevant) {
      try {
        // 4a: Research the topic with Google Search
        log.push(`Researching: ${item.title.slice(0, 60)}...`);
        const research = await researchTopic(item);

        // 4b: Write article with research context
        log.push(`Writing article: ${item.title.slice(0, 60)}...`);
        const articleData = await writeArticle(item, research);

        // 4c: Fetch OG image from source
        const ogImage = await fetchOGImage(item.link);
        if (ogImage) {
          articleData.imagenUrl = ogImage;
          log.push(`Image found: ${ogImage.slice(0, 80)}`);
        }

        // 4d: Persist
        const created = await createArticle(articleData);

        const hash = createHash("sha256")
          .update(`${item.title}|${item.link}`)
          .digest("hex");
        await saveArticleHash(hash, item.link, item.title);

        published.push(created.slug);
        log.push(`Published: ${created.slug} (${articleData.readingTimeMinutes} min)`);
      } catch (err) {
        log.push(`Failed: ${item.title} — ${String(err)}`);
      }
    }

    // Step 5: Revalidate pages
    if (published.length > 0) {
      revalidatePath("/");
      revalidatePath("/categoria/[slug]", "page");
      log.push("Pages revalidated");

      // Step 6: Push notifications
      try {
        const { sendPushToAll } = await import("@/lib/push");
        const result = await sendPushToAll({
          title: "TECKNOW — Nueva noticia",
          body: `${published.length} articulo(s) nuevo(s) publicado(s)`,
          url: `/${published[0]}`,
        });
        log.push(`Push sent: ${result.sent} ok, ${result.failed} failed`);
      } catch (err) {
        log.push(`Push skipped: ${String(err)}`);
      }

      // Step 7: Send email to newsletter subscribers
      try {
        const { sendNewsletterToAll } = await import("@/lib/email");
        const articleLinks = relevant
          .filter((_, i) => published[i])
          .map((item, i) => ({
            titulo: published[i] ? item.title : item.title,
            slug: published[i] || "",
            categoria: item.suggestedCategory || item.defaultCategory,
          }))
          .filter((a) => a.slug);
        const emailResult = await sendNewsletterToAll(articleLinks);
        log.push(
          `Email sent: ${emailResult.sent} ok, ${emailResult.failed} failed`
        );
      } catch (err) {
        log.push(`Email skipped: ${String(err)}`);
      }
    }

    return Response.json({
      message: "Ingestion complete",
      published: published.length,
      slugs: published,
      log,
      durationMs: Date.now() - startTime,
    });
  } catch (err) {
    log.push(`Fatal error: ${String(err)}`);
    return Response.json(
      { error: "Ingestion failed", log, durationMs: Date.now() - startTime },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /c/Users/mauri/Documents/Tecknow/tecknow-news && npx tsc --noEmit --pretty 2>&1 | head -30
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/cron/ingest/route.ts
git commit -m "feat: integrate research pipeline, OG images, and article validation into cron"
```

---

### Task 5: Upgrade Chatbot with Google Search Grounding

**Files:**
- Modify: `src/app/api/chat/route.ts`

- [ ] **Step 1: Update the chatbot to use Google Search**

Replace the full content of `src/app/api/chat/route.ts`:

```typescript
import { google } from "@ai-sdk/google";
import { streamText } from "ai";
import { getArticleBySlug } from "@/lib/articles";

const DAILY_LIMIT = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

const rateLimitMap = new Map<
  string,
  { count: number; resetAt: number }
>();

function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp;
  return "unknown";
}

function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now >= entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + DAY_MS });
    return { allowed: true, remaining: DAILY_LIMIT - 1 };
  }

  if (entry.count >= DAILY_LIMIT) {
    return { allowed: false, remaining: 0 };
  }

  entry.count++;
  return { allowed: true, remaining: DAILY_LIMIT - entry.count };
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const { allowed, remaining } = checkRateLimit(ip);

  if (!allowed) {
    return new Response(
      JSON.stringify({
        error: "rate_limit",
        message: "Has alcanzado el limite de 3 preguntas por dia. Vuelve manana.",
      }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  const { messages: rawMessages, articleSlug } = await req.json();

  const messages = rawMessages.map(
    (msg: { role: string; parts?: { type: string; text?: string }[]; content?: string }) => ({
      role: msg.role,
      content:
        msg.content ??
        msg.parts
          ?.filter((p: { type: string }) => p.type === "text")
          .map((p: { text?: string }) => p.text)
          .join("") ??
        "",
    })
  );

  const article = await getArticleBySlug(articleSlug);

  if (!article) {
    return new Response("Articulo no encontrado", { status: 404 });
  }

  const faqContext = article.preguntasChat
    .map((faq) => `P: ${faq.pregunta}\nR: ${faq.respuesta}`)
    .join("\n\n");

  const systemPrompt = `Eres el asistente de noticias de TECKNOW.NEWS. Tienes acceso al articulo y a busqueda web en tiempo real.

ARTICULO BASE:
TITULO: ${article.titulo}
SUBTITULO: ${article.subtitulo}
CONTENIDO: ${article.cuerpo}
POR QUE IMPORTA: ${article.porQueImporta}
FUENTE ORIGINAL: ${article.fuenteOriginal}

PREGUNTAS FRECUENTES:
${faqContext}

REGLAS:
- Responde siempre en espanol, de forma concisa y tecnica
- Para preguntas sobre el contenido del articulo, responde con la informacion del articulo
- Para preguntas sobre actualizaciones, novedades posteriores, o temas que van mas alla del articulo, USA LA BUSQUEDA WEB para encontrar informacion actualizada
- Cuando uses busqueda web, indica brevemente que buscaste informacion actualizada
- Tono: profesional pero cercano, como un colega senior explicando
- Maximo 250 palabras por respuesta
- Si no encuentras informacion relevante ni en el articulo ni en la web, dilo honestamente`;

  const result = streamText({
    model: google("gemini-2.5-flash"),
    system: systemPrompt,
    messages,
    tools: {
      google_search: google.tools.googleSearch({}),
    },
  });

  const response = result.toUIMessageStreamResponse();
  response.headers.set("X-RateLimit-Remaining", String(remaining));
  return response;
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /c/Users/mauri/Documents/Tecknow/tecknow-news && npx tsc --noEmit --pretty 2>&1 | head -30
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/chat/route.ts
git commit -m "feat: add Google Search grounding to chatbot for real-time answers"
```

---

### Task 6: Improve SEO Structured Data

**Files:**
- Modify: `src/components/seo/ArticleJsonLd.tsx`

- [ ] **Step 1: Add BreadcrumbList and improve author in ArticleJsonLd**

Replace the full content of `src/components/seo/ArticleJsonLd.tsx`:

```typescript
import type { Article } from "@/types";
import { CATEGORY_CONFIG } from "@/lib/constants";

interface ArticleJsonLdProps {
  article: Article;
}

export function ArticleJsonLd({ article }: ArticleJsonLdProps) {
  const categoryLabel = CATEGORY_CONFIG[article.categoria]?.label || article.categoria;

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.titulo,
    description: article.subtitulo,
    image: article.imagenUrl || "https://www.tecknow.news/og-default.svg",
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    author: {
      "@type": "Person",
      name: "Redaccion TECKNOW",
      jobTitle: "Equipo Editorial",
      url: "https://www.tecknow.news/sobre-nosotros",
    },
    publisher: {
      "@type": "Organization",
      name: "TECKNOW",
      logo: {
        "@type": "ImageObject",
        url: "https://www.tecknow.news/icon-512.svg",
        width: 512,
        height: 512,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://www.tecknow.news/${article.slug}`,
    },
    articleSection: categoryLabel,
    keywords: article.tags.join(", "),
    wordCount: article.cuerpo.split(/\s+/).length,
    inLanguage: "es",
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Inicio",
        item: "https://www.tecknow.news",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: categoryLabel,
        item: `https://www.tecknow.news/categoria/${article.categoria}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: article.titulo,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
    </>
  );
}

export function OrganizationJsonLd() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    name: "TECKNOW",
    url: "https://www.tecknow.news",
    logo: {
      "@type": "ImageObject",
      url: "https://www.tecknow.news/icon-512.svg",
      width: 512,
      height: 512,
    },
    description:
      "Noticias de tecnologia, finanzas y negocios para ingenieros y profesionales de Latinoamerica.",
    sameAs: [
      "https://x.com/tecknow",
      "https://linkedin.com/company/tecknow",
      "https://github.com/tecknow",
    ],
    foundingDate: "2026",
    actionableFeedbackPolicy: "https://www.tecknow.news/contacto",
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/seo/ArticleJsonLd.tsx
git commit -m "feat: add BreadcrumbList structured data and improve author E-E-A-T signals"
```

---

### Task 7: Add Byline and Breadcrumbs to Article Page

**Files:**
- Modify: `src/components/article/ArticleHeader.tsx`
- Modify: `src/app/[slug]/page.tsx`

- [ ] **Step 1: Add byline to ArticleHeader**

In `src/components/article/ArticleHeader.tsx`, add the byline after the metadata div. Replace the entire file:

```typescript
import { Clock, ExternalLink, Timer, User } from "lucide-react";
import { CategoryBadge } from "@/components/ui";
import { formatRelativeTime } from "@/lib/utils";
import type { Article } from "@/types";

interface ArticleHeaderProps {
  article: Article;
}

export function ArticleHeader({ article }: ArticleHeaderProps) {
  return (
    <header className="animate-fade-up mb-8">
      <CategoryBadge category={article.categoria} size="md" />

      <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold leading-[1.15] tracking-tight md:text-4xl lg:text-[2.75rem]">
        {article.titulo}
      </h1>

      <p className="mt-3 font-[family-name:var(--font-body)] text-lg italic leading-relaxed text-[var(--color-text-secondary)] md:text-xl">
        {article.subtitulo}
      </p>

      {/* Metadata */}
      <div className="mt-5 flex flex-wrap items-center gap-4 border-b border-[var(--color-border)] pb-5 font-[family-name:var(--font-ui)] text-sm text-[var(--color-text-muted)]">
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
            className="flex items-center gap-1.5 text-[var(--color-accent-text)] transition-colors hover:text-[var(--color-accent-light)]"
          >
            <ExternalLink size={14} />
            Fuente original
          </a>
        )}
      </div>
    </header>
  );
}
```

- [ ] **Step 2: Add visual breadcrumbs to the article page**

In `src/app/[slug]/page.tsx`, add breadcrumb navigation at the top of the article. Find this block:

```typescript
      <div className="lg:grid lg:grid-cols-[1fr_300px] lg:gap-8">
```

Add the breadcrumbs **before** that div (inside the outer container div):

```typescript
      <div className="lg:grid lg:grid-cols-[1fr_300px] lg:gap-8">
```

becomes:

```typescript
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-6 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)]">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/" className="transition-colors hover:text-[var(--color-accent-text)]">
                Inicio
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={`/categoria/${article.categoria}`} className="transition-colors hover:text-[var(--color-accent-text)]">
                {article.categoria.charAt(0).toUpperCase() + article.categoria.slice(1)}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="truncate max-w-[200px]" aria-current="page">
              {article.titulo}
            </li>
          </ol>
        </nav>

        <div className="lg:grid lg:grid-cols-[1fr_300px] lg:gap-8">
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /c/Users/mauri/Documents/Tecknow/tecknow-news && npx tsc --noEmit --pretty 2>&1 | head -30
```

- [ ] **Step 4: Commit**

```bash
git add src/components/article/ArticleHeader.tsx src/app/[slug]/page.tsx
git commit -m "feat: add editorial byline and breadcrumb navigation to articles"
```

---

### Task 8: Rewrite "Sobre Nosotros" Page

**Files:**
- Modify: `src/app/sobre-nosotros/page.tsx`

- [ ] **Step 1: Rewrite the page to emphasize editorial credibility**

Replace the full content of `src/app/sobre-nosotros/page.tsx`:

```typescript
import type { Metadata } from "next";
import { Zap, Globe, Bot, Users, Shield, BookOpen } from "lucide-react";

export const metadata: Metadata = {
  title: "Sobre Nosotros",
  description: "TECKNOW.NEWS es el portal de noticias tech para ingenieros y profesionales de Latinoamerica. Conoce nuestro proceso editorial.",
};

export default function SobreNosotrosPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 lg:px-8">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold">
        Sobre TECKNOW
      </h1>
      <p className="mt-3 font-[family-name:var(--font-body)] text-lg italic leading-relaxed text-[var(--color-text-secondary)]">
        Noticias tech con rigor, contexto y relevancia para Latinoamerica.
      </p>

      <div className="mt-10 space-y-10 font-[family-name:var(--font-body)] text-base leading-relaxed text-[var(--color-text-secondary)]">
        <section>
          <h2 className="mb-3 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--color-text-primary)]">
            Que es TECKNOW
          </h2>
          <p>
            TECKNOW.NEWS es un portal de noticias de tecnologia, finanzas y
            negocios creado para ingenieros, desarrolladores y profesionales
            tech de Latinoamerica. Nuestro equipo editorial selecciona,
            investiga y redacta cada articulo conectando las noticias globales
            con el impacto directo en la region — explicando por que cada
            noticia importa para tu carrera y tu industria.
          </p>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="glass-card rounded-xl p-5">
            <BookOpen size={24} className="mb-3 text-[var(--color-cat-tech)]" />
            <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-[var(--color-text-primary)]">
              Investigacion multi-fuente
            </h3>
            <p className="mt-1 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)]">
              Cada articulo sintetiza multiples fuentes para ofrecer una vision completa, no solo una traduccion.
            </p>
          </div>
          <div className="glass-card rounded-xl p-5">
            <Globe size={24} className="mb-3 text-[var(--color-cat-global)]" />
            <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-[var(--color-text-primary)]">
              Contexto Latinoamericano
            </h3>
            <p className="mt-1 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)]">
              Cada articulo incluye analisis de impacto especifico para profesionales de la region.
            </p>
          </div>
          <div className="glass-card rounded-xl p-5">
            <Shield size={24} className="mb-3 text-[var(--color-accent-text)]" />
            <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-[var(--color-text-primary)]">
              Rigor editorial
            </h3>
            <p className="mt-1 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)]">
              Proceso de curaduria que filtra y evalua noticias de 24+ fuentes confiables antes de publicar.
            </p>
          </div>
          <div className="glass-card rounded-xl p-5">
            <Bot size={24} className="mb-3 text-[var(--color-cat-negocios)]" />
            <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-[var(--color-text-primary)]">
              Asistente IA por articulo
            </h3>
            <p className="mt-1 font-[family-name:var(--font-ui)] text-xs text-[var(--color-text-muted)]">
              Chatbot con acceso a busqueda web en cada articulo para resolver dudas en tiempo real.
            </p>
          </div>
        </div>

        <section>
          <h2 className="mb-3 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--color-text-primary)]">
            Nuestra mision
          </h2>
          <p>
            Ser la fuente de informacion tech mas relevante en español para
            profesionales de Latinoamerica. Un medio que habla tu idioma
            tecnico, conecta los puntos entre las noticias globales y tu
            carrera, y te permite profundizar con herramientas de IA
            integradas en cada articulo.
          </p>
        </section>

        <section>
          <h2 className="mb-3 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--color-text-primary)]">
            Nuestro proceso editorial
          </h2>
          <p>
            TECKNOW monitorea continuamente mas de 24 fuentes de noticias
            internacionales y regionales — incluyendo TechCrunch, The Verge,
            Reuters, Bloomberg Linea, blogs oficiales de OpenAI, Google, Meta,
            y medios latinoamericanos como FayerWayer e iProUP. Cada noticia
            pasa por un proceso de evaluacion de relevancia para nuestro
            publico, investigacion complementaria de multiples fuentes, y
            redaccion editorial en español con analisis de impacto regional.
            Solo las noticias que superan nuestro umbral de calidad y relevancia
            son publicadas.
          </p>
        </section>

        <section>
          <h2 className="mb-3 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--color-text-primary)]">
            Fuentes
          </h2>
          <p>
            Monitoreamos medios de tecnologia (TechCrunch, The Verge, Ars Technica,
            MIT Technology Review, Xataka), blogs oficiales de empresas tech
            (OpenAI, Anthropic, Google AI, Meta AI, GitHub, Vercel, Cloudflare,
            AWS, Apple, Microsoft, NVIDIA), medios financieros (Bloomberg Linea,
            iProUP), medios latinoamericanos (FayerWayer, DPL News, Rest of World),
            y APIs de noticias especializadas.
          </p>
        </section>

        <section>
          <h2 className="mb-3 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--color-text-primary)]">
            Contacto
          </h2>
          <p>
            Email:{" "}
            <strong className="text-[var(--color-text-primary)]">
              contacto@tecknow.news
            </strong>
          </p>
          <p className="mt-1">
            Redes:{" "}
            <a
              href="https://x.com/tecknow"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--color-accent-text)] underline underline-offset-2"
            >
              @tecknow
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/sobre-nosotros/page.tsx
git commit -m "feat: rewrite About page for editorial credibility"
```

---

### Task 9: Build and Verify

- [ ] **Step 1: Run full build**

```bash
cd /c/Users/mauri/Documents/Tecknow/tecknow-news && npm run build 2>&1
```

Expected: Build succeeds with no errors.

- [ ] **Step 2: Fix any build errors**

If there are TypeScript or build errors, fix them before proceeding.

- [ ] **Step 3: Final commit if fixes were needed**

```bash
git add -A
git commit -m "fix: resolve build errors from content quality improvements"
```

---

### Task 10: Manual Integration Test

Once the DNS propagates and the site is live:

- [ ] **Step 1: Trigger ingestion manually**

Visit: `https://www.tecknow.news/api/cron/ingest?secret=tk_cron_8f3a2b7c9d1e4f5a6b7c8d9e0f1a2b3c`

Check the JSON response for:
- `published` count > 0
- `log` entries showing "Researching..." and "Image found..."
- No "Failed" entries with "too short" errors

- [ ] **Step 2: Verify article quality**

Open a newly published article and check:
- Word count is 800+ (check reading time — should be 4+ minutes)
- Article cites multiple sources, not just one
- "Por que importa" section has Latam-specific content
- Article has an image from the source
- Breadcrumbs appear at top
- "Redaccion TECKNOW" byline is visible
- Article structure varies between articles

- [ ] **Step 3: Test chatbot with web search**

On an article page, ask the chatbot:
- A question about the article content (should use article context)
- A follow-up question like "que paso despues?" (should use Google Search)

- [ ] **Step 4: Validate structured data**

Use Google Rich Results Test on an article URL. Verify:
- NewsArticle schema is valid
- BreadcrumbList schema is valid
- Author shows "Redaccion TECKNOW"

- [ ] **Step 5: Check all categories have content**

Visit `/categoria/latam`, `/categoria/finanzas` — verify they now have articles from the new sources.
