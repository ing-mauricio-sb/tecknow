# TECKNOW: Mejora de Calidad de Contenido para AdSense

**Fecha:** 2026-04-13
**Objetivo:** Resolver el rechazo de AdSense por "contenido de bajo valor" mejorando la calidad, originalidad y profundidad del contenido generado automaticamente.

---

## Problema

Google AdSense rechazo tecknow.news por "contenido de bajo valor". El analisis revelo 6 problemas criticos:

1. Articulos de 300-500 palabras (minimo requerido: 600+)
2. Reescritura de 1 sola fuente sin analisis original
3. Estructura identica en todos los articulos (scaled content abuse)
4. Sin senales E-E-A-T (autor generico "TECKNOW")
5. Categorias vacias (latam, finanzas sin fuentes dedicadas)
6. Sin imagenes en articulos

## Solucion

### 1. Pipeline Multi-Fuente con Google Search Grounding

**Archivo:** `src/lib/gemini.ts`

#### 1a. Nueva funcion `researchTopic()`

Antes de escribir un articulo, Gemini investiga el tema usando Google Search:

```typescript
export async function researchTopic(item: ScoredItem): Promise<string> {
  const { text } = await generateText({
    model: google("gemini-2.5-flash"),
    tools: {
      google_search: google.tools.googleSearch({}),
    },
    prompt: `Investiga sobre: "${item.title}"
    
    Busca:
    1. Al menos 2 fuentes adicionales sobre este tema
    2. Datos, cifras o estadisticas relevantes
    3. Contexto para Latinoamerica (regulacion, adopcion, impacto)
    4. Opiniones de expertos o analistas
    
    Devuelve un resumen estructurado de tu investigacion con las fuentes encontradas.`,
  });
  return text;
}
```

#### 1b. Prompt `writeArticle()` mejorado

Recibe fuente original + investigacion. Genera 800-1200 palabras.

Cambios clave en el prompt:
- Input: fuente original + `researchContext` de `researchTopic()`
- Longitud: 800-1200 palabras (antes 300-500)
- Debe sintetizar multiples fuentes, no solo reescribir
- Seccion "porQueImporta" expandida a parrafo completo con datos de Latam
- 5 preguntas FAQ con respuestas de 2-3 oraciones (antes 3 preguntas con respuesta corta)
- Nuevo campo `metaDescription`: 155 chars optimizado para SEO
- Nuevo campo `articleType`: indica el formato usado

Estructuras variadas (el prompt recibe 1 de 4 tipos aleatorio):
- **analisis**: Hecho → Contexto → Implicaciones → Latam
- **explainer**: Que es → Como funciona → Por que importa → Que sigue
- **comparativa**: Situacion A vs B → Datos → Ganador → Impacto
- **reporte**: Datos clave → Analisis → Tendencia → Prediccion

#### 1c. Variacion de longitud y estructura

- Bullets de resumen: entre 3 y 5 (aleatorio)
- Longitud del cuerpo: varia segun tipo de articulo
- Tags: entre 4 y 6 (antes siempre 4)

### 2. Chatbot con Busqueda en Tiempo Real

**Archivo:** `src/app/api/chat/route.ts`

Agregar `google.tools.googleSearch({})` al `streamText` para que el chatbot pueda buscar informacion actual.

**System prompt actualizado:**
```
Eres el asistente de TECKNOW.NEWS. Tienes acceso al articulo y a busqueda web.

ARTICULO BASE: [contexto del articulo]

REGLAS:
- Prioriza informacion del articulo para preguntas sobre el contenido
- Usa busqueda web para: actualizaciones recientes, datos complementarios, preguntas que van mas alla del articulo
- Cuando uses busqueda web, menciona que buscaste informacion actualizada
- Responde en espanol, tono profesional-tecnico
- Maximo 250 palabras por respuesta (antes 150)
```

Cambiar `streamText` a:
```typescript
const result = streamText({
  model: google("gemini-2.5-flash"),
  system: systemPrompt,
  messages,
  tools: {
    google_search: google.tools.googleSearch({}),
  },
});
```

### 3. Imagenes Automaticas

**Archivo nuevo:** `src/lib/og-image.ts`

Funcion `fetchOGImage(url: string): Promise<string | null>`:
1. Hacer fetch al URL fuente con timeout de 5s
2. Extraer `og:image` del HTML con regex
3. Validar que la URL de imagen sea accesible
4. Retornar URL o null

**Integracion en ingesta:** Antes de `createArticle`, llamar `fetchOGImage(item.link)` y asignar a `imagenUrl`.

### 4. Nuevas Fuentes RSS

**Archivo:** `src/lib/rss-sources.ts`

Agregar fuentes en espanol para cubrir categorias vacias:

```typescript
// ── Medios tech en espanol ──
{ name: "Xataka", url: "https://www.xataka.com/feedburner.xml", defaultCategory: "tech" },
{ name: "WWWhat's New", url: "https://wwwhatsnew.com/feed/", defaultCategory: "tech" },

// ── Latam tech & startups ──
{ name: "FayerWayer", url: "https://www.fayerwayer.com/feed/", defaultCategory: "latam" },
{ name: "Contxto", url: "https://contxto.com/es/feed/", defaultCategory: "latam" },
{ name: "DPL News", url: "https://dplnews.com/feed/", defaultCategory: "latam" },
{ name: "La Republica Tech", url: "https://larepublica.pe/feeds/tecnologia", defaultCategory: "latam" },

// ── Finanzas y fintech ──
{ name: "iProUP", url: "https://www.iproup.com/rss", defaultCategory: "finanzas" },
{ name: "Bloomberg Linea", url: "https://www.bloomberglinea.com/feed/", defaultCategory: "finanzas" },
```

**Nota:** Verificar que estos RSS feeds existan y funcionen antes de agregar. Si alguno fallo, buscar alternativa.

### 5. Mejoras SEO y E-E-A-T

**Archivo:** `src/components/seo/ArticleJsonLd.tsx`

#### 5a. BreadcrumbList

Agregar schema BreadcrumbList a cada articulo:
```json
{
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "position": 1, "name": "Inicio", "item": "https://www.tecknow.news" },
    { "position": 2, "name": "Tech", "item": "https://www.tecknow.news/categoria/tech" },
    { "position": 3, "name": "Titulo del articulo" }
  ]
}
```

#### 5b. Autor mejorado

Cambiar author de Organization a una identidad editorial:
```json
{
  "@type": "Person",
  "name": "Redaccion TECKNOW",
  "jobTitle": "Equipo Editorial",
  "url": "https://www.tecknow.news/sobre-nosotros"
}
```

#### 5c. Meta description personalizada

El prompt de Gemini ahora genera un campo `metaDescription` de max 155 chars. Usar en `generateMetadata()` en `[slug]/page.tsx` en vez del subtitulo generico.

### 6. Pagina "Sobre Nosotros" Mejorada

**Archivo:** `src/app/sobre-nosotros/page.tsx`

Reescribir para enfatizar:
- Curaduria editorial (22+ fuentes, filtro de relevancia, contexto Latam)
- Proceso de verificacion y calidad
- Mision de servir a profesionales de Latam
- Evitar enfatizar que es "100% IA escribe todo"
- Tono: "equipo editorial con tecnologia avanzada" en vez de "bot que reescribe RSS"

### 7. Integracion en Pipeline de Ingesta

**Archivo:** `src/app/api/cron/ingest/route.ts`

Flujo actualizado despues del scoring:

```
Para cada item relevante:
  1. researchTopic(item)      // Investigar con Google Search
  2. fetchOGImage(item.link)  // Obtener imagen
  3. writeArticle(item, research, articleType)  // Escribir con contexto
  4. createArticle(articleData) // Guardar en DB
```

Considerar que `researchTopic` consume mas tokens y tiempo:
- Agregar `export const maxDuration = 300;` al route handler (Vercel Hobby permite hasta 300s para cron)
- Reducir `MAX_ARTICLES_PER_RUN` de 5 a 3 para dar mas tiempo por articulo
- Agregar validacion: si el cuerpo generado tiene menos de 600 palabras, descartar y loggear error

---

## Verificacion

1. **Contenido**: Ejecutar el cron manualmente (`/api/cron/ingest?secret=...`) y verificar que los articulos generados tengan 800+ palabras, multiples fuentes citadas, y estructura variada
2. **Chatbot**: Abrir un articulo, preguntar algo que NO este en el articulo (ej: "que paso despues con esto?") y verificar que busque en internet
3. **Imagenes**: Verificar que los nuevos articulos tengan `imagenUrl` no null
4. **SEO**: Usar Google Rich Results Test en un articulo para validar NewsArticle + BreadcrumbList
5. **Categorias**: Verificar que las nuevas fuentes RSS generen articulos en latam y finanzas
6. **AdSense**: Esperar 30 dias despues de los cambios, acumular 20-30 articulos de alta calidad, y re-aplicar

## Riesgos

- **Timeout de Vercel Hobby**: El research + write puede exceder 60s. Mitigacion: agregar `maxDuration: 300` al route (disponible en Hobby hasta 300s para cron).
- **Costo de tokens**: Google Search grounding consume mas tokens. Mitigacion: limitar research a 1 busqueda por articulo.
- **RSS feeds rotos**: Las fuentes en espanol pueden cambiar URLs. Mitigacion: el pipeline ya maneja errores con `Promise.allSettled`.
- **Calidad variable**: Gemini puede generar contenido inconsistente. Mitigacion: agregar validacion de longitud minima antes de publicar.
