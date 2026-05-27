export interface RSSSource {
  name: string;
  url: string;
  defaultCategory: string;
}

export const RSS_SOURCES: RSSSource[] = [
  // ── Medios de noticias tech ──
  {
    name: "TechCrunch",
    url: "https://techcrunch.com/feed/",
    defaultCategory: "tech",
  },
  {
    name: "The Verge",
    url: "https://www.theverge.com/rss/index.xml",
    defaultCategory: "tech",
  },
  {
    name: "Ars Technica",
    url: "https://feeds.arstechnica.com/arstechnica/index",
    defaultCategory: "tech",
  },
  {
    name: "Hacker News Top",
    url: "https://hnrss.org/newest?points=100",
    defaultCategory: "tech",
  },
  {
    name: "Rest of World",
    url: "https://restofworld.org/feed/",
    defaultCategory: "latam",
  },
  {
    name: "MIT Technology Review",
    url: "https://www.technologyreview.com/feed/",
    defaultCategory: "curiosidad",
  },

  // ── Blogs oficiales — IA y LLMs ──
  {
    name: "OpenAI Blog",
    url: "https://openai.com/blog/rss.xml",
    defaultCategory: "tech",
  },
  {
    name: "Anthropic Blog",
    url: "https://www.anthropic.com/feed",
    defaultCategory: "tech",
  },
  {
    name: "Google AI Blog",
    url: "https://blog.google/technology/ai/rss/",
    defaultCategory: "tech",
  },
  {
    name: "Meta AI Blog",
    url: "https://ai.meta.com/blog/rss/",
    defaultCategory: "tech",
  },

  // ── Blogs oficiales — Plataformas y Cloud ──
  {
    name: "GitHub Blog",
    url: "https://github.blog/feed/",
    defaultCategory: "tech",
  },
  {
    name: "Vercel Blog",
    url: "https://vercel.com/blog/rss.xml",
    defaultCategory: "tech",
  },
  {
    name: "Cloudflare Blog",
    url: "https://blog.cloudflare.com/rss/",
    defaultCategory: "tech",
  },
  {
    name: "AWS Blog",
    url: "https://aws.amazon.com/blogs/aws/feed/",
    defaultCategory: "negocios",
  },

  // ── Blogs oficiales — Hardware y Grandes Tech ──
  {
    name: "Apple Developer News",
    url: "https://developer.apple.com/news/rss/news.rss",
    defaultCategory: "tech",
  },
  {
    name: "Microsoft Blog",
    url: "https://blogs.microsoft.com/feed/",
    defaultCategory: "negocios",
  },
  {
    name: "NVIDIA Blog",
    url: "https://blogs.nvidia.com/feed/",
    defaultCategory: "tech",
  },
  {
    name: "Spaceflight News",
    url: "https://api.spaceflightnewsapi.net/v4/articles/?format=json&limit=10",
    defaultCategory: "curiosidad",
  },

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

  // ── Economia y negocios LATAM (RSS verificados) ──
  {
    name: "Gestion Economia (PE)",
    url: "https://gestion.pe/arcio/rss/category/economia/",
    defaultCategory: "latam",
  },
  {
    name: "El Comercio Economia (PE)",
    url: "https://elcomercio.pe/arcio/rss/category/economia/",
    defaultCategory: "latam",
  },
  {
    name: "Expansion Economia (MX)",
    url: "https://expansion.mx/rss/economia",
    defaultCategory: "latam",
  },
  {
    name: "El Tiempo Economia (CO)",
    url: "https://www.eltiempo.com/rss/economia.xml",
    defaultCategory: "latam",
  },
  {
    name: "El Cronista (AR)",
    url: "https://www.cronista.com/files/rss/news.xml",
    defaultCategory: "latam",
  },
  {
    name: "InfoMoney (BR)",
    url: "https://www.infomoney.com.br/feed/",
    defaultCategory: "latam",
  },
  {
    name: "Exame (BR)",
    url: "https://exame.com/feed/",
    defaultCategory: "latam",
  },
  {
    name: "AmericaEconomia (LATAM)",
    url: "https://www.americaeconomia.com/rss.xml",
    defaultCategory: "latam",
  },

  // ── Ciencia y divulgacion (RSS verificados) ──
  {
    name: "Pesquisa FAPESP (BR)",
    url: "https://revistapesquisa.fapesp.br/feed/",
    defaultCategory: "curiosidad",
  },
  {
    name: "InvDes Ciencia (MX)",
    url: "https://invdes.com.mx/feed/",
    defaultCategory: "curiosidad",
  },
  {
    name: "Ciencia en Chile (CL)",
    url: "https://www.cienciaenchile.cl/feed/",
    defaultCategory: "curiosidad",
  },
  {
    name: "Pesquisa Javeriana (CO)",
    url: "https://www.javeriana.edu.co/pesquisa/feed/",
    defaultCategory: "curiosidad",
  },
  {
    name: "DiCYT (ES)",
    url: "https://www.dicyt.com/rss",
    defaultCategory: "curiosidad",
  },
  {
    name: "Xataka Ciencia",
    url: "https://www.xatakaciencia.com/feedburner.xml",
    defaultCategory: "curiosidad",
  },
  {
    name: "Muy Interesante",
    url: "https://muyinteresante.okdiario.com/feed",
    defaultCategory: "curiosidad",
  },
  {
    name: "Phys.org",
    url: "https://phys.org/rss-feed/",
    defaultCategory: "curiosidad",
  },
  {
    name: "ScienceDaily",
    url: "https://www.sciencedaily.com/rss/all.xml",
    defaultCategory: "curiosidad",
  },
];
