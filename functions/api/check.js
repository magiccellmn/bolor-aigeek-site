// AI Geek — сайтын AI-д уншигдах байдлын үнэгүй шалгалт.
// Cloudflare Pages Function: POST /api/check  { "url": "example.mn" }
// Зөвхөн тухайн домэйны 4 нээлттэй хаягийг (/, /robots.txt, /sitemap.xml, /llms.txt) уншина.
// Оруулсан хаяг, үр дүнг хаана ч хадгалахгүй (10 минутын түр санахаас бусад).

const UA = "AIGeekCheck/1.0 (+https://bolor.aigeek.mn/shalgalt/)";
const TIMEOUT_MS = 8000;
const MAX_BYTES = 600 * 1024;
const CACHE_SECONDS = 600;

const BOTS = [
  { ua: "GPTBot", owner: "OpenAI", use: "загвар сургах" },
  { ua: "OAI-SearchBot", owner: "OpenAI", use: "ChatGPT-ийн хайлт" },
  { ua: "ChatGPT-User", owner: "OpenAI", use: "хэрэглэгчийн хүсэлтээр хуудас нээх" },
  { ua: "ClaudeBot", owner: "Anthropic", use: "загвар сургах" },
  { ua: "Claude-SearchBot", owner: "Anthropic", use: "Claude-ийн хайлт" },
  { ua: "PerplexityBot", owner: "Perplexity", use: "Perplexity-ийн хайлт" },
  { ua: "Google-Extended", owner: "Google", use: "Gemini-д ашиглах зөвшөөрөл" },
  { ua: "Googlebot", owner: "Google", use: "Google хайлт, AI Overviews" },
  { ua: "Bingbot", owner: "Microsoft", use: "Bing хайлт, Copilot" },
];

export async function onRequestPost(context) {
  const { request } = context;

  // Зөвхөн өөрийн сайтаас ирсэн хүсэлтийг хүлээн авна.
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json({ error: "forbidden" }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request", message: "Хүсэлт буруу байна." }, 400);
  }

  const target = normalizeTarget(body && body.url);
  if (!target) {
    return json(
      { error: "bad_url", message: "Сайтын хаягаа зөв оруулна уу. Жишээ нь: example.mn" },
      400
    );
  }

  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cacheKey = new Request(
    new URL("/api/check-cache/" + encodeURIComponent(target.host), request.url).toString()
  );
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  const result = await runChecks(target);
  const response = json(result, 200, { "Cache-Control": "public, max-age=" + CACHE_SECONDS });
  if (cache && result.reachable) {
    context.waitUntil(cache.put(cacheKey, response.clone()));
  }
  return response;
}

export function onRequest() {
  return json({ error: "method_not_allowed" }, 405, { Allow: "POST" });
}

// ---------- Оролт шалгах ----------

export function normalizeTarget(raw) {
  if (typeof raw !== "string") return null;
  let value = raw.trim();
  if (!value || value.length > 300) return null;
  if (!/^https?:\/\//i.test(value)) value = "https://" + value;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.port || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (host.length > 253 || !host.includes(".")) return null;
  if (!/^[a-z0-9.-]+$/.test(host)) return null; // IPv6 болон хачин тэмдэгтийг хасна
  if (/^[0-9.]+$/.test(host)) return null; // IPv4 хаягийг хасна
  if (/(^|\.)(localhost|local|internal|lan|home|test|invalid|example)$/.test(host)) return null;
  return { host, origin: "https://" + host };
}

// ---------- Татах ----------

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": UA, Accept: "text/html,text/plain,application/xml;q=0.9,*/*;q=0.5" },
    });
    let text = "";
    if (res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8", { fatal: false });
      let received = 0;
      while (received < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        text += decoder.decode(value, { stream: true });
      }
      try {
        await reader.cancel();
      } catch {}
    }
    return {
      ok: res.ok,
      status: res.status,
      finalUrl: res.url || url,
      contentType: (res.headers.get("content-type") || "").toLowerCase(),
      xRobots: (res.headers.get("x-robots-tag") || "").toLowerCase(),
      text,
    };
  } catch (err) {
    return { ok: false, status: 0, finalUrl: url, contentType: "", xRobots: "", text: "", failed: true };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- robots.txt ----------

export function parseRobots(text) {
  const groups = [];
  const sitemaps = [];
  let current = null;
  let lastWasAgent = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const field = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (field === "user-agent") {
      if (!lastWasAgent || !current) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (field === "allow" || field === "disallow") {
      if (current) current.rules.push({ allow: field === "allow", pattern: value });
      lastWasAgent = false;
    } else if (field === "sitemap") {
      if (value) sitemaps.push(value);
    } else {
      lastWasAgent = false;
    }
  }
  return { groups, sitemaps };
}

function patternMatches(pattern, path) {
  if (!pattern) return false;
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const source = body
    .split("*")
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp("^" + source + (anchored ? "$" : "")).test(path);
}

// Тухайн crawler нүүр хуудсыг ("/") унших эрхтэй эсэх.
export function isAllowed(robots, botUa, path = "/") {
  const name = botUa.toLowerCase();
  let matched = robots.groups.filter((g) => g.agents.includes(name));
  if (!matched.length) matched = robots.groups.filter((g) => g.agents.includes("*"));
  let best = null;
  for (const group of matched) {
    for (const rule of group.rules) {
      if (!patternMatches(rule.pattern, path)) continue;
      const len = rule.pattern.length;
      if (!best || len > best.len || (len === best.len && rule.allow && !best.allow)) {
        best = { len, allow: rule.allow };
      }
    }
  }
  return best ? best.allow : true;
}

// ---------- HTML шинжлэх ----------

function attr(tag, name) {
  const m = tag.match(new RegExp("\\b" + name + "\\s*=\\s*(\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i"));
  return m ? (m[2] ?? m[3] ?? m[4] ?? "").trim() : "";
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function collectTypes(node, out, depth = 0) {
  if (!node || depth > 6) return;
  if (Array.isArray(node)) {
    for (const item of node) collectTypes(item, out, depth + 1);
    return;
  }
  if (typeof node !== "object") return;
  const t = node["@type"];
  if (typeof t === "string") out.add(t);
  else if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && out.add(x));
  if (node["@graph"]) collectTypes(node["@graph"], out, depth + 1);
}

export function analyzeHtml(html) {
  const metas = html.match(/<meta\b[^>]*>/gi) || [];
  const metaContent = (key, value) => {
    for (const tag of metas) {
      if (attr(tag, key).toLowerCase() === value) return decodeEntities(attr(tag, "content"));
    }
    return "";
  };

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1].replace(/\s+/g, " ").trim()) : "";

  const htmlTag = (html.match(/<html\b[^>]*>/i) || [""])[0];
  const lang = attr(htmlTag, "lang");

  let canonical = "";
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    if (attr(tag, "rel").toLowerCase().split(/\s+/).includes("canonical")) {
      canonical = attr(tag, "href");
      break;
    }
  }

  const h1Count = (html.match(/<h1\b/gi) || []).length;

  const types = new Set();
  let jsonLdBlocks = 0;
  const ldRe = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = ldRe.exec(html))) {
    jsonLdBlocks++;
    try {
      collectTypes(JSON.parse(m[1]), types);
    } catch {}
  }

  const visibleText = decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();

  return {
    title,
    description: metaContent("name", "description"),
    metaRobots: metaContent("name", "robots").toLowerCase(),
    ogTitle: metaContent("property", "og:title"),
    lang,
    canonical,
    h1Count,
    jsonLdBlocks,
    jsonLdTypes: [...types].slice(0, 12),
    textLength: visibleText.length,
  };
}

// ---------- Шалгалт ба оноо ----------

const ENTITY_TYPES = /^(Organization|LocalBusiness|Corporation|Person|WebSite|EducationalOrganization|Store|Restaurant|MedicalOrganization|ProfessionalService|NGO|GovernmentOrganization)$/;

export async function runChecks(target) {
  const [home, robotsRes, llmsRes, sitemapRes] = await Promise.all([
    fetchText(target.origin + "/"),
    fetchText(target.origin + "/robots.txt"),
    fetchText(target.origin + "/llms.txt"),
    fetchText(target.origin + "/sitemap.xml"),
  ]);

  const base = { host: target.host, checkedAt: new Date().toISOString() };

  if (home.failed || !home.ok || !home.contentType.includes("html")) {
    // Нүүр хуудас нээгдээгүй ч robots.txt уншигдсан бол crawler-ийн хүснэгтийг үзүүлнэ.
    const robotsReadable = robotsRes.ok && !robotsRes.contentType.includes("html");
    const partialRobots = robotsReadable ? parseRobots(robotsRes.text) : null;
    return {
      ...base,
      reachable: false,
      homeStatus: home.status,
      bots: partialRobots
        ? BOTS.map(({ ua, owner, use }) => ({ ua, owner, use, allowed: isAllowed(partialRobots, ua) }))
        : null,
      message: home.failed
        ? "Сайтад холбогдож чадсангүй. Хаягаа шалгаад дахин оролдоно уу."
        : "Нүүр хуудас " + home.status + " хариу өглөө. Сайт автомат хандалтыг хааж байж магадгүй.",
    };
  }

  const page = analyzeHtml(home.text);
  const checks = [];
  const add = (id, title, points, max, status, detail) =>
    checks.push({ id, title, points, max, status, detail });

  // 1. HTTPS, нүүр хуудас
  const https = home.finalUrl.startsWith("https://");
  add(
    "https",
    "Нүүр хуудас нээлттэй, HTTPS-тэй",
    https ? 15 : 8,
    15,
    https ? "pass" : "warn",
    https
      ? "Нүүр хуудас хэвийн нээгдэж байна."
      : "Нүүр хуудас нээгдэж байгаа ч HTTPS рүү шилжээгүй байна."
  );

  // 2. noindex
  const noindex = /noindex|none/.test(page.metaRobots) || /noindex|none/.test(home.xRobots);
  add(
    "index",
    "Хайлтад индекслэгдэхийг хориглоогүй",
    noindex ? 0 : 10,
    10,
    noindex ? "fail" : "pass",
    noindex
      ? "Нүүр хуудсанд noindex тохиргоо байна. Хайлтын систем, AI хайлт энэ хуудсыг харуулахгүй."
      : "noindex тохиргоо илрээгүй."
  );

  // 3. AI crawler-ууд
  const hasRobots = robotsRes.ok && !robotsRes.contentType.includes("html");
  const robots = parseRobots(hasRobots ? robotsRes.text : "");
  const bots = BOTS.map((b) => ({ ...b, allowed: isAllowed(robots, b.ua) }));
  const blocked = bots.filter((b) => !b.allowed);
  const botPoints = Math.round((25 * (bots.length - blocked.length)) / bots.length);
  add(
    "bots",
    "AI crawler-уудад нээлттэй (robots.txt)",
    botPoints,
    25,
    blocked.length === 0 ? "pass" : blocked.length === bots.length ? "fail" : "warn",
    !hasRobots
      ? "robots.txt файл олдсонгүй. Энэ тохиолдолд crawler-ууд хориггүй гэж үзнэ."
      : blocked.length === 0
      ? "Шалгасан " + bots.length + " crawler бүгд нүүр хуудсыг унших эрхтэй."
      : "robots.txt дараах crawler-уудыг хааж байна: " + blocked.map((b) => b.ua).join(", ") + "."
  );

  // 4. Агуулга HTML дотор байгаа эсэх
  const textOk = page.textLength >= 600;
  const textSome = page.textLength >= 200;
  add(
    "content",
    "Агуулга JavaScript-гүйгээр уншигдана",
    textOk ? 15 : textSome ? 8 : 0,
    15,
    textOk ? "pass" : textSome ? "warn" : "fail",
    textOk
      ? "Нүүр хуудасны HTML-д " + page.textLength + " тэмдэгт бичвэр байна."
      : "Нүүр хуудасны HTML-д ердөө " +
        page.textLength +
        " тэмдэгт бичвэр байна. Агуулга JavaScript-ээр ачаалагддаг бол олон AI crawler түүнийг уншихгүй."
  );

  // 5. Гарчиг, тайлбар
  const hasTitle = page.title.length >= 5;
  const hasDesc = page.description.length >= 30;
  add(
    "meta",
    "Гарчиг ба тайлбар (title, description)",
    (hasTitle ? 5 : 0) + (hasDesc ? 5 : 0),
    10,
    hasTitle && hasDesc ? "pass" : hasTitle || hasDesc ? "warn" : "fail",
    hasTitle && hasDesc
      ? "Гарчиг, тайлбар хоёул байна."
      : !hasTitle && !hasDesc
      ? "Гарчиг, тайлбар хоёул дутуу байна."
      : hasTitle
      ? "Гарчиг байна, харин meta description алга эсвэл хэт богино."
      : "Тайлбар байна, харин title алга эсвэл хэт богино."
  );

  // 6. Бүтэцлэгдсэн өгөгдөл
  const hasEntity = page.jsonLdTypes.some((t) => ENTITY_TYPES.test(t));
  add(
    "schema",
    "Бүтэцлэгдсэн өгөгдөл (JSON-LD)",
    hasEntity ? 10 : page.jsonLdBlocks ? 6 : 0,
    10,
    hasEntity ? "pass" : page.jsonLdBlocks ? "warn" : "fail",
    hasEntity
      ? "Байгууллага эсвэл хүнийг тодорхойлсон өгөгдөл байна: " + page.jsonLdTypes.join(", ") + "."
      : page.jsonLdBlocks
      ? "JSON-LD байгаа ч байгууллага, хүнийг тодорхойлсон төрөл (Organization, Person гэх мэт) алга."
      : "JSON-LD өгөгдөл олдсонгүй. Байгууллагын нэр, хаяг, үйлчилгээг машинд ойлгомжтой хэлбэрээр зарлаагүй байна."
  );

  // 7. Sitemap
  const sitemapOk =
    robots.sitemaps.length > 0 ||
    (sitemapRes.ok && /<(urlset|sitemapindex)\b/i.test(sitemapRes.text));
  add(
    "sitemap",
    "Sitemap",
    sitemapOk ? 10 : 0,
    10,
    sitemapOk ? "pass" : "fail",
    sitemapOk
      ? "Sitemap олдлоо."
      : "robots.txt-д Sitemap заагаагүй, /sitemap.xml ч олдсонгүй."
  );

  // 8. Суурь тэмдэглэгээ
  const basics = [page.canonical ? 1 : 0, page.lang ? 1 : 0, page.h1Count >= 1 ? 1 : 0];
  const basicsSum = basics[0] + basics[1] + basics[2];
  const missing = [];
  if (!page.canonical) missing.push("canonical холбоос");
  if (!page.lang) missing.push("хэлний тэмдэглэгээ (lang)");
  if (page.h1Count < 1) missing.push("үндсэн гарчиг (h1)");
  add(
    "basics",
    "Суурь тэмдэглэгээ (canonical, lang, h1)",
    [0, 2, 4, 5][basicsSum],
    5,
    basicsSum === 3 ? "pass" : basicsSum === 0 ? "fail" : "warn",
    basicsSum === 3 ? "Гурвуулаа байна." : "Дутуу: " + missing.join(", ") + "."
  );

  // Оноонд орохгүй, мэдээллийн чанартай
  const llmsOk = llmsRes.ok && !llmsRes.contentType.includes("html") && llmsRes.text.trim().length > 20;

  const score = checks.reduce((sum, c) => sum + c.points, 0);

  return {
    ...base,
    reachable: true,
    score,
    title: page.title.slice(0, 160),
    checks,
    bots: bots.map(({ ua, owner, use, allowed }) => ({ ua, owner, use, allowed })),
    info: {
      robotsTxt: hasRobots,
      llmsTxt: llmsOk,
    },
  };
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}
