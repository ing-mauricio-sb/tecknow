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
import { scoreRelevance, writeArticle, researchTopic } from "@/lib/gemini";
import {
  fetchGNews,
  fetchCurrentsAPI,
  fetchSpaceflightNews,
  fetchAlphaVantageNews,
} from "@/lib/news-apis";
import { fetchOGImage } from "@/lib/og-image";
import type { RSSItem } from "@/lib/rss-parser";

export const maxDuration = 300;

const MAX_ARTICLES_PER_RUN = 6;
const LATAM_TARGET_PER_RUN = 2; // mínimo blando: solo se cubre si hay candidatos LATAM que pasen el threshold
const RELEVANCE_THRESHOLD = 7;
const MAX_ITEM_AGE_HOURS = 48;
const LATAM_CANDIDATE_CAP = 10; // hasta 10 items LATAM al pool de scoring
const CURIOSIDAD_CANDIDATE_CAP = 8; // hasta 8 items de ciencia/curiosidad al pool
const OTHER_CANDIDATE_CAP = 12; // hasta 12 items tech/finanzas/negocios/global
const SCORING_BATCH_SIZE =
  LATAM_CANDIDATE_CAP + CURIOSIDAD_CANDIDATE_CAP + OTHER_CANDIDATE_CAP; // 30

function isRecent(pubDate: string): boolean {
  if (!pubDate) return true; // If no date, assume recent
  const date = new Date(pubDate);
  if (isNaN(date.getTime())) return true;
  const hoursAgo = (Date.now() - date.getTime()) / (1000 * 60 * 60);
  return hoursAgo <= MAX_ITEM_AGE_HOURS;
}

export async function GET(req: NextRequest) {
  // Auth check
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

    // Step 2: Filter recent + deduplicate — tres pools separados para garantizar
    // que items LATAM y curiosidad entren al pool de scoring aunque el array de
    // fuentes esté dominado por fuentes tech al inicio (TechCrunch va antes que
    // los feeds curados de LATAM y ciencia).
    const latamCandidates: typeof allItems = [];
    const curiosidadCandidates: typeof allItems = [];
    const otherCandidates: typeof allItems = [];
    for (const item of allItems) {
      if (!isRecent(item.pubDate)) continue;

      const hash = createHash("sha256")
        .update(`${item.title}|${item.link}`)
        .digest("hex");

      if (await articleHashExists(hash)) continue;

      const dc = item.defaultCategory;
      if (dc === "latam" && latamCandidates.length < LATAM_CANDIDATE_CAP) {
        latamCandidates.push(item);
      } else if (
        dc === "curiosidad" &&
        curiosidadCandidates.length < CURIOSIDAD_CANDIDATE_CAP
      ) {
        curiosidadCandidates.push(item);
      } else if (
        dc !== "latam" &&
        dc !== "curiosidad" &&
        otherCandidates.length < OTHER_CANDIDATE_CAP
      ) {
        otherCandidates.push(item);
      }

      if (
        latamCandidates.length >= LATAM_CANDIDATE_CAP &&
        curiosidadCandidates.length >= CURIOSIDAD_CANDIDATE_CAP &&
        otherCandidates.length >= OTHER_CANDIDATE_CAP
      ) {
        break;
      }
    }
    const candidates = [
      ...latamCandidates,
      ...curiosidadCandidates,
      ...otherCandidates,
    ];
    log.push(
      `${candidates.length} new candidates after dedup (${latamCandidates.length} LATAM + ${curiosidadCandidates.length} curiosidad + ${otherCandidates.length} other)`
    );

    if (candidates.length === 0) {
      return Response.json({
        message: "No new items to process",
        published: 0,
        log,
        durationMs: Date.now() - startTime,
      });
    }

    // Step 3: Score relevance with Gemini (1 batch call)
    log.push("Scoring relevance with Gemini...");
    const scored = await scoreRelevance(candidates.slice(0, SCORING_BATCH_SIZE));
    const aboveThreshold = scored
      .filter((s) => s.score >= RELEVANCE_THRESHOLD)
      .sort((a, b) => b.score - a.score);

    // Cupo blando: hasta LATAM_TARGET_PER_RUN articulos LATAM,
    // pero SOLO de los que ya pasaron el threshold (sin bajar calidad).
    // Si no hay candidatos LATAM, se publica solo non-LATAM.
    const latamPool = aboveThreshold.filter(
      (s) => s.suggestedCategory === "latam"
    );
    const nonLatamPool = aboveThreshold.filter(
      (s) => s.suggestedCategory !== "latam"
    );
    const pickedLatam = latamPool.slice(0, LATAM_TARGET_PER_RUN);
    const pickedNonLatam = nonLatamPool.slice(
      0,
      Math.max(0, MAX_ARTICLES_PER_RUN - pickedLatam.length)
    );
    const relevant = [...pickedLatam, ...pickedNonLatam].slice(
      0,
      MAX_ARTICLES_PER_RUN
    );

    log.push(
      `${scored.length} scored, ${aboveThreshold.length} above threshold (>=${RELEVANCE_THRESHOLD}) — picked ${pickedLatam.length} LATAM + ${pickedNonLatam.length} other`
    );
    // Detalle por categoria para diagnostico
    const byCategory = scored.reduce<Record<string, number>>((acc, s) => {
      const key = `${s.suggestedCategory}${s.score >= RELEVANCE_THRESHOLD ? "" : "<7"}`;
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
    log.push(
      `Scoring breakdown: ${Object.entries(byCategory)
        .map(([k, v]) => `${k}=${v}`)
        .join(", ")}`
    );
    // Top items con su score y categoria (para entender que esta priorizando)
    const top5 = scored.slice(0, 5).map(
      (s) =>
        `[${s.score}/${s.suggestedCategory}/${s.country ?? "-"}] ${s.source.slice(0, 28)} :: ${s.title.slice(0, 50)}`
    );
    log.push(`Top scored items: ${top5.join(" || ")}`);

    if (relevant.length === 0) {
      return Response.json({
        message: "No relevant items found",
        published: 0,
        log,
        durationMs: Date.now() - startTime,
      });
    }

    // Step 4: Write articles in PARALLEL with Promise.all — antes secuencial
    // (300s timeout en Vercel cortaba el 5to/6to articulo). Cada item maneja
    // su propio try/catch para no romper el batch si uno falla.
    log.push(`Processing ${relevant.length} articles in parallel...`);
    const publishResults = await Promise.all(
      relevant.map(async (item) => {
        const titlePreview = item.title.slice(0, 60);
        try {
          const researchContext = await researchTopic(item);
          const articleData = await writeArticle(item, researchContext);

          const ogImage = await fetchOGImage(item.link);
          if (ogImage) articleData.imagenUrl = ogImage;

          const created = await createArticle(articleData);

          const hash = createHash("sha256")
            .update(`${item.title}|${item.link}`)
            .digest("hex");
          await saveArticleHash(hash, item.link, item.title);

          return {
            ok: true as const,
            slug: created.slug,
            titlePreview,
            readingTimeMinutes: articleData.readingTimeMinutes,
            hasImage: Boolean(ogImage),
          };
        } catch (err) {
          return {
            ok: false as const,
            titlePreview,
            error: String(err),
          };
        }
      })
    );

    const published: string[] = [];
    for (const r of publishResults) {
      if (r.ok) {
        published.push(r.slug);
        log.push(
          `Published: ${r.slug} (${r.readingTimeMinutes} min${r.hasImage ? ", with image" : ""})`
        );
      } else {
        log.push(`Failed: ${r.titlePreview} — ${r.error}`);
      }
    }

    // Step 5: Revalidate pages
    if (published.length > 0) {
      revalidatePath("/");
      revalidatePath("/categoria/[slug]", "page");
      log.push("Pages revalidated");

      // Step 6: Push notifications (import dynamically to avoid issues if web-push not configured)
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
