import { google } from "@ai-sdk/google";
import { generateText, generateObject } from "ai";
import { z } from "zod";
import type { Article, CategorySlug } from "@/types";
import type { RSSItem } from "@/lib/rss-parser";
import { slugify, estimateReadingTime } from "@/lib/utils";

// Schema tipado para writeArticle — reemplaza el JSON.parse manual y elimina
// los SyntaxError "Expected ',' or '}'" que perdian ~30% de los items.
// El AI SDK maneja structured output via function-calling de Gemini.
const ArticleOutputSchema = z.object({
  titulo: z.string().min(5),
  subtitulo: z.string().min(5),
  resumen: z.array(z.string()).min(2).max(6),
  urgencia: z.enum(["breaking", "normal", "evergreen"]).default("normal"),
  tags: z.array(z.string()).min(2).max(10),
  country: z.string().regex(/^[A-Z]{2}$/).nullable().optional(),
  cuerpo: z.string().min(500),
  porQueImporta: z.string().min(50),
  preguntasChat: z
    .array(
      z.object({
        pregunta: z.string().min(5),
        respuesta: z.string().min(10),
      })
    )
    .min(2)
    .max(7),
});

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
- curiosidad: ciencia, espacio, descubrimientos medicos y biotech, inventos universitarios LATAM (estudiantes/investigadores creando dispositivos, prototipos, soluciones locales), investigacion academica iberoamericana, breakthroughs globales (NASA, CERN, universidades chinas/europeas), innovacion inusual. Los items de medios "Pesquisa FAPESP (BR)", "InvDes Ciencia (MX)", "Ciencia en Chile (CL)", "Pesquisa Javeriana (CO)", "DiCYT (ES)", "Xataka Ciencia", "Muy Interesante", "Phys.org", "ScienceDaily" van a "curiosidad" salvo que sean claramente tech corporativo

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

        // Override: items de fuentes con defaultCategory curado a mano
        // (latam, curiosidad) se respetan sobre lo que diga Gemini.
        // Las fuentes son la fuente de verdad para esas categorias editoriales.
        const overrideCategories: CategorySlug[] = ["latam", "curiosidad"];
        const finalCategory: CategorySlug = overrideCategories.includes(
          source.defaultCategory as CategorySlug
        )
          ? (source.defaultCategory as CategorySlug)
          : geminiCategory;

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

  const isLatam = item.suggestedCategory === "latam";
  const isCuriosidad = item.suggestedCategory === "curiosidad";

  const latamInstruction = isLatam
    ? `

ENFOQUE LATAM (esta noticia es de categoria "latam"):
- Si la noticia es sobre un pais especifico LATAM (${item.country ?? "regional"}), dedica al menos un parrafo completo al contexto local: regulador relevante, empresas del sector, antecedentes, marco normativo.
- Si es sobre una empresa o sector LATAM, incluye datos macro recientes del pais o del mercado regional.
- La seccion "Por que importa" debe centrarse en el lector del pais involucrado y en la region.
- No uses la formula de "impacto en Latam" generica — se concreto con cifras, nombres y antecedentes.`
    : "";

  const curiosidadInstruction = isCuriosidad
    ? `

ENFOQUE CIENCIA/CURIOSIDAD (esta noticia es de categoria "curiosidad"):
- Si es un invento o investigacion universitaria LATAM (estudiante, profesor, equipo de un pais especifico), destaca el nombre de la institucion, los autores, el problema que resuelve y por que es relevante localmente.
- Si es un descubrimiento cientifico global (NASA, CERN, China, etc.), explica el metodo y el impacto practico — evita jerga academica innecesaria.
- Incluye fuentes academicas o de prensa cientifica cuando cites datos (DOI, journal, agencia).
- La seccion "Por que importa" debe explicar el impacto en la region o en el lector general, no solo en la comunidad cientifica.`
    : "";

  const prompt = `Eres periodista senior de TECKNOW.NEWS, portal para profesionales tech y lectores informados de Latinoamerica.
Redacta un articulo COMPLETO en ESPANOL sintetizando la fuente original y la investigacion adicional.

FUENTE ORIGINAL:
Titulo: ${item.title}
Descripcion: ${item.description}
URL: ${item.link}
Medio: ${item.source}
Pais asignado: ${item.country ?? "ninguno (regional/global)"}
Categoria editorial: ${item.suggestedCategory}

INVESTIGACION ADICIONAL:
${researchContext}

REGLAS DE REDACCION:
- MINIMO 800 palabras, idealmente 1000-1200. NUNCA menos de 800.
- Sintetiza MULTIPLES fuentes — no solo reescribas la fuente original
- Incluye datos concretos: cifras, fechas, porcentajes, nombres de empresas/instituciones
- Tono: profesional pero accesible. Como un colega senior explicando en la oficina
- NO uses clickbait. NO uses emojis. NO uses frases genericas como "en un mundo cada vez mas digital"
- Cita las fuentes cuando uses datos especificos ("segun Reuters...", "de acuerdo con...")
- Cada seccion debe aportar informacion nueva, no repetir lo anterior${latamInstruction}${curiosidadInstruction}

${structureGuide}

SECCION ESPECIAL — "Por que importa":
Escribe un parrafo completo (80-120 palabras) explicando el impacto especifico para el lector de Latinoamerica. Incluye al menos 1 dato o ejemplo concreto de la region o del pais involucrado.

CAMPOS DEL OBJETO DE SALIDA:
- titulo: titular informativo en espanol (max 100 chars, sin clickbait, sin comillas exteriores).
- subtitulo: contexto en una linea que complemente el titular (max 200 chars).
- resumen: array de 3 a 5 datos clave del articulo, frases cortas.
- urgencia: "normal" salvo que sea breaking-news inmediata o tema evergreen sin fecha.
- tags: array de 4 a 6 etiquetas, en minusculas, sin numeral.
- country: codigo ISO-3166 alpha-2 mayusculas (PE, MX, CL, AR, BR, CO, ES, US, CN, etc.) o null si la noticia es regional/global. Pais asignado por scoring: ${item.country ? `"${item.country}"` : "null"}. Puedes refinarlo si la investigacion revela un pais distinto.
- cuerpo: articulo completo en markdown. MINIMO 800 palabras. Usa ## para subtitulos segun la estructura indicada.
- porQueImporta: parrafo de 80-120 palabras sobre impacto en Latam.
- preguntasChat: array de 5 pares pregunta/respuesta para FAQ del chatbot del articulo.`;

  let parsed: z.infer<typeof ArticleOutputSchema>;
  try {
    const { object } = await generateObject({
      model: google("gemini-2.5-flash"),
      schema: ArticleOutputSchema,
      prompt,
    });
    parsed = object;
  } catch (err) {
    throw new Error(
      `Gemini structured generation failed for "${item.title}": ${String(err)}`
    );
  }

  // Validate minimum word count (Zod min(500) chars no garantiza 800 palabras)
  const wordCount = parsed.cuerpo.split(/\s+/).length;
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
