import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import type { Article, CategorySlug } from "@/types";
import type { RSSItem } from "@/lib/rss-parser";
import { slugify, estimateReadingTime } from "@/lib/utils";

export interface ScoredItem extends RSSItem {
  defaultCategory: string;
  score: number;
  suggestedCategory: CategorySlug;
  country: string | null;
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
    .map(
      (item, i) =>
        `[${i}] fuente="${item.source}" defaultCat="${item.defaultCategory}" titulo="${item.title}" — ${item.description.slice(0, 200)}`
    )
    .join("\n");

  try {
    const { text } = await generateText({
      model: google("gemini-2.5-flash"),
      prompt: `Eres editor jefe de TECKNOW.NEWS, portal de noticias para profesionales y lectores informados de Latinoamerica.
Evalua cada noticia del 1 al 10 segun relevancia para nuestro publico:
- Profesionales tech, desarrolladores, PMs, CTOs en Latam Y ciudadanos informados de paises LATAM
- Temas tech: IA, cloud, fintech, startups, regulacion tech, hardware, ciencia
- Temas economia LATAM: empresas regionales (Gloria, Alicorp, BCP, Interbank, BBVA Continental, Cencosud, Falabella, Ripley, Mercado Libre, Ambev, Petrobras, Pemex, Tigo, Movistar, Claro, Bimbo, Femsa, Arcor, Grupo Modelo, Ecopetrol, Codelco, JBS, Vale, Itau, Bradesco, Santander LatAm, etc.), reguladores LATAM (Indecopi, SBS, Sunat en Peru; Cofece, IFT en Mexico; SFC en Colombia; CNV, AFIP en Argentina; CVM en Brasil; SVS, CMF en Chile), multas, sanciones, M&A, IPOs, indicadores macro nacionales (PBI, inflacion, tipo de cambio)
- Prioriza: impacto directo en la region, en la industria tech global, o en la economia/sociedad de un pais LATAM
- Penaliza: noticias muy locales de EEUU sin relevancia global, clickbait, temas triviales, prensa rosa

REGLA CLAVE DE CATEGORIZACION:
- Si el campo defaultCat="latam", la categoria DEBE ser "latam" salvo que el contenido sea claramente sobre EEUU/Europa/Asia sin conexion LATAM. Items de medios como "Gestion Economia (PE)", "El Comercio Economia (PE)", "Expansion Economia (MX)", "El Tiempo Economia (CO)", "El Cronista (AR)", "InfoMoney (BR)", "Exame (BR)", "AmericaEconomia (LATAM)", "FayerWayer", "DPL News", "Bloomberg Linea", "iProUP", "Rest of World" cubren economia/negocios/regulacion LATAM y van a "latam".
- Si la noticia menciona explicitamente un pais LATAM, empresa LATAM, regulador LATAM, o moneda LATAM (soles, pesos, reales, etc.) → categoria "latam" aunque venga de medio global.
- "negocios" / "finanzas" se reservan para noticias de empresas GLOBALES (Microsoft, Apple, OpenAI, Meta, Snowflake, etc.) sin angulo LATAM.

Categorias disponibles: tech|finanzas|negocios|global|curiosidad|latam
- latam: noticias relevantes para Latinoamerica — empresas regionales, sanciones, multas, M&A regionales, regulacion nacional LATAM, politica economica de paises LATAM, indicadores macro. Es la categoria DEFAULT para items de medios LATAM (ver regla arriba).
- finanzas: fintech global, mercados globales no LATAM, criptomonedas, economia digital sin foco LATAM
- negocios: empresas globales no LATAM, adquisiciones internacionales, estrategia corporativa global
- tech: IA, desarrollo, cloud, hardware, software (global, sin foco LATAM)
- global: geopolitica tech, regulacion internacional
- curiosidad: ciencia, espacio, innovacion inusual

Para cada noticia tambien identifica el pais en codigo ISO-3166 alpha-2 mayusculas:
- "PE" Peru, "MX" Mexico, "CL" Chile, "AR" Argentina, "BR" Brasil, "CO" Colombia, "UY" Uruguay, "PY" Paraguay, "BO" Bolivia, "EC" Ecuador, "VE" Venezuela, "CR" Costa Rica, "PA" Panama, "DO" Rep. Dominicana, "GT" Guatemala, "SV" El Salvador, "HN" Honduras, "NI" Nicaragua
- null si la noticia no es de un pais LATAM especifico (ej: noticia regional latam, global, o sobre EEUU/Europa/Asia)

Noticias:
${itemList}

Responde SOLO con JSON array valido, sin markdown ni backticks:
[{"index":0,"score":8,"category":"latam","country":"PE"}, {"index":1,"score":7,"category":"tech","country":null}, ...]`,
    });

    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];

    const parsed: {
      index: number;
      score: number;
      category: string;
      country?: string | null;
    }[] = JSON.parse(jsonMatch[0]);

    return parsed
      .filter((p) => p.index >= 0 && p.index < items.length)
      .map((p) => {
        const source = items[p.index];
        const geminiCategory = p.category as CategorySlug;
        const geminiCountry =
          p.country && typeof p.country === "string"
            ? p.country.toUpperCase()
            : null;

        // Override: items de fuentes marcadas defaultCategory="latam"
        // se publican como "latam" sin importar lo que diga Gemini.
        // Las fuentes LATAM curadas a mano son la fuente de verdad
        // (Gestion Eco, El Comercio Eco, Expansion, El Tiempo, El Cronista,
        // InfoMoney, Exame, AmericaEconomia, FayerWayer, DPL News, Rest of World).
        const finalCategory: CategorySlug =
          source.defaultCategory === "latam" ? "latam" : geminiCategory;

        // Fallback de pais: si Gemini no lo identifico, inferirlo del nombre
        // del medio (ej: "Gestion Economia (PE)" -> "PE").
        let finalCountry = geminiCountry;
        if (!finalCountry) {
          const match = source.source?.match(/\(([A-Z]{2})\)\s*$/);
          if (match && match[1] !== "LA") finalCountry = match[1];
        }

        return {
          ...source,
          score: p.score,
          suggestedCategory: finalCategory,
          country: finalCountry,
        };
      });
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

  const isLatam = item.suggestedCategory === "latam";
  const latamInstruction = isLatam
    ? `

ENFOQUE LATAM (esta noticia es de categoria "latam"):
- Si la noticia es sobre un pais especifico LATAM (${item.country ?? "regional"}), dedica al menos un parrafo completo al contexto local: regulador relevante, empresas del sector, antecedentes, marco normativo.
- Si es sobre una empresa o sector LATAM, incluye datos macro recientes del pais o del mercado regional.
- La seccion "Por que importa" debe centrarse en el lector del pais involucrado y en la region.
- No uses la formula de "impacto en Latam" generica — se concreto con cifras, nombres y antecedentes.`
    : "";

  const { text } = await generateText({
    model: google("gemini-2.5-flash"),
    prompt: `Eres periodista senior de TECKNOW.NEWS, portal para profesionales tech y lectores informados de Latinoamerica.
Redacta un articulo COMPLETO en ESPANOL sintetizando la fuente original y la investigacion adicional.

FUENTE ORIGINAL:
Titulo: ${item.title}
Descripcion: ${item.description}
URL: ${item.link}
Medio: ${item.source}
Pais asignado: ${item.country ?? "ninguno (regional/global)"}

INVESTIGACION ADICIONAL:
${researchContext}

REGLAS DE REDACCION:
- MINIMO 800 palabras, idealmente 1000-1200. NUNCA menos de 800.
- Sintetiza MULTIPLES fuentes — no solo reescribas la fuente original
- Incluye datos concretos: cifras, fechas, porcentajes, nombres de empresas
- Tono: profesional pero accesible. Como un colega senior explicando en la oficina
- NO uses clickbait. NO uses emojis. NO uses frases genericas como "en un mundo cada vez mas digital"
- Cita las fuentes cuando uses datos especificos ("segun Reuters...", "de acuerdo con...")
- Cada seccion debe aportar informacion nueva, no repetir lo anterior${latamInstruction}

${structureGuide}

SECCION ESPECIAL — "Por que importa":
Escribe un parrafo completo (80-120 palabras) explicando el impacto especifico para el lector de Latinoamerica. Incluye al menos 1 dato o ejemplo concreto de la region o del pais involucrado.

Responde SOLO con JSON valido, sin markdown ni backticks, con esta estructura exacta:
{
  "titulo": "titular informativo en espanol, max 100 chars, sin clickbait",
  "subtitulo": "contexto en una linea que complemente el titular, max 200 chars",
  "resumen": [${Array.from({ length: bulletCount }, (_, i) => `"dato clave ${i + 1}"`).join(", ")}],
  "urgencia": "normal",
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
  "country": ${item.country ? `"${item.country}"` : "null"},
  "cuerpo": "articulo completo en markdown. MINIMO 800 palabras. Usa ## para subtitulos segun la estructura indicada.",
  "porQueImporta": "parrafo completo de 80-120 palabras sobre impacto en Latam",
  "preguntasChat": [
    {"pregunta": "pregunta relevante 1", "respuesta": "respuesta detallada de 2-3 oraciones"},
    {"pregunta": "pregunta relevante 2", "respuesta": "respuesta detallada de 2-3 oraciones"},
    {"pregunta": "pregunta relevante 3", "respuesta": "respuesta detallada de 2-3 oraciones"},
    {"pregunta": "pregunta relevante 4", "respuesta": "respuesta detallada de 2-3 oraciones"},
    {"pregunta": "pregunta relevante 5", "respuesta": "respuesta detallada de 2-3 oraciones"}
  ]
}

Nota sobre "country": mantener el codigo ISO-3166 alpha-2 mayusculas (PE, MX, CL, AR, BR, CO, etc.) o null si la noticia es regional/global. Puedes refinarlo si la investigacion revela un pais distinto al asignado.`,
  });

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`Gemini returned invalid JSON for: ${item.title}`);

  const parsed = JSON.parse(jsonMatch[0]);

  // Validate required fields — evita NOT NULL violations en DB
  if (!parsed.titulo || !parsed.subtitulo || !parsed.cuerpo) {
    throw new Error(
      `Article missing required fields (titulo/subtitulo/cuerpo) for: ${item.title}`
    );
  }
  if (!parsed.porQueImporta || String(parsed.porQueImporta).trim().length === 0) {
    throw new Error(
      `Article missing porQueImporta for: ${item.title}`
    );
  }

  // Validate minimum word count
  const wordCount = (parsed.cuerpo || "").split(/\s+/).length;
  if (wordCount < 600) {
    throw new Error(`Article too short (${wordCount} words) for: ${item.title}`);
  }

  const slug = slugify(parsed.titulo || item.title);

  const rawCountry =
    typeof parsed.country === "string" && parsed.country.trim().length > 0
      ? parsed.country.trim().toUpperCase()
      : null;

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
    country: rawCountry ?? item.country ?? null,
    cuerpo: parsed.cuerpo,
    porQueImporta: parsed.porQueImporta,
    preguntasChat: parsed.preguntasChat || [],
  };
}
