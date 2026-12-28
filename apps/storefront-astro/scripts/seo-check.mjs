#!/usr/bin/env node
/**
 * Crawl a set of pages and check the SEO basics on each.
 *
 *   node scripts/seo-check.mjs [base-url]          (default http://localhost:8000)
 *
 * The country in the addresses comes from the redirect of "/".
 *
 * Checks: status, <title> and description length, one <h1>, canonical,
 * robots, hreflang (indexable pages), valid JSON-LD, <html lang>, image alt.
 * Exits 1 when any page fails, so it can run before a deploy.
 */

const BASE = (process.argv[2] || "http://localhost:8000").replace(/\/$/, "")

async function get(path, init) {
  const res = await fetch(BASE + path, { redirect: "manual", ...init })
  return { res, text: res.headers.get("content-type")?.includes("text") ? await res.text() : "" }
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`, "i"))
  return m ? m[1] : null
}

function analyse(html) {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? null
  const metas = html.match(/<meta\b[^>]*>/gi) ?? []
  const links = html.match(/<link\b[^>]*>/gi) ?? []
  const meta = (key) => {
    const tag = metas.find((t) => attr(t, "name") === key || attr(t, "property") === key)
    return tag ? attr(tag, "content") : null
  }
  const canonical = links.find((t) => attr(t, "rel") === "canonical")
  const hreflang = links.filter((t) => attr(t, "rel") === "alternate" && attr(t, "hreflang")).map((t) => attr(t, "hreflang"))
  const h1 = (html.match(/<h1\b/gi) ?? []).length
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1])
  let badJsonLd = 0
  const types = []
  for (const block of jsonLd) {
    try {
      const data = JSON.parse(block)
      const walk = (node) => {
        if (Array.isArray(node)) return node.forEach(walk)
        if (node && typeof node === "object") {
          if (node["@type"]) types.push([].concat(node["@type"]).join("+"))
          if (node["@graph"]) walk(node["@graph"])
        }
      }
      walk(data)
    } catch {
      badJsonLd += 1
    }
  }
  const imgs = html.match(/<img\b[^>]*>/gi) ?? []
  const noAlt = imgs.filter((t) => !/\balt=/i.test(t)).length
  const lang = html.match(/<html[^>]*\blang="([^"]*)"/i)?.[1] ?? null
  return {
    title,
    description: meta("description"),
    robots: meta("robots") ?? "index",
    canonical: canonical ? attr(canonical, "href") : null,
    hreflang,
    h1,
    types,
    badJsonLd,
    noAlt,
    lang,
    ogImage: meta("og:image"),
  }
}

const STATIC_PAGES = [
  // [path after the country, expected status]
  ["", 200],
  ["/store", 200],
  ["/brands", 200],
  ["/about", 200],
  ["/contact", 200],
  ["/shipping", 200],
  ["/returns", 200],
  ["/terms", 200],
  ["/privacy", 200],
  ["/search?q=a", 200],
  ["/products/this-does-not-exist", 404],
  ["/categories/this-does-not-exist", 404],
  ["/nope/nope", 404],
]

/** First link of each kind on the store page, so real pages are checked too. */
async function firstLinks(country) {
  const pages = await Promise.all(["", "/store", "/brands"].map((path) => get(country + path)))
  const html = pages.map((page) => page.text).join("")
  return ["products", "categories", "brands"]
    .map((kind) => html.match(new RegExp(`href="(${country}/${kind}/[^"#?]+)"`))?.[1])
    .filter(Boolean)
}

async function main() {
  const { res: home } = await get("/")
  const country = home.headers.get("location")?.match(/^\/[a-z]{2}/)?.[0]
  if (!country) throw new Error(`"/" does not redirect to a country (status ${home.status})`)
  const PAGES = [
    ...STATIC_PAGES.map(([path, status]) => [country + path, status]),
    ...(await firstLinks(country)).map((path) => [path, 200]),
  ]

  let failures = 0
  for (const [path, expected] of PAGES) {
    const { res, text } = await get(path)
    const problems = []
    if (res.status !== expected) problems.push(`status ${res.status}, expected ${expected}`)
    if (text) {
      const a = analyse(text)
      const indexable = !/noindex/i.test(a.robots) && expected === 200
      if (!a.title) problems.push("no <title>")
      else if (a.title.length > 70) problems.push(`title ${a.title.length} chars`)
      if (expected === 200) {
        if (!a.description) problems.push("no meta description")
        else if (a.description.length < 20 || a.description.length > 170) problems.push(`description ${a.description.length} chars`)
        if (a.h1 !== 1) problems.push(`${a.h1} <h1>`)
        if (!a.canonical) problems.push("no canonical")
        if (!a.ogImage) problems.push("no og:image")
      }
      if (expected === 404 && !/noindex/i.test(a.robots)) problems.push("404 page is indexable")
      if (indexable && a.hreflang.length && !a.hreflang.includes("x-default")) problems.push("hreflang without x-default")
      if (a.badJsonLd) problems.push(`${a.badJsonLd} invalid JSON-LD block(s)`)
      if (a.noAlt) problems.push(`${a.noAlt} <img> without alt`)
      if (!a.lang) problems.push("no <html lang>")
      const summary = `${a.robots.includes("noindex") ? "noindex" : "index"} | ${a.types.join(", ") || "-"}`
      console.log(`${problems.length ? "FAIL" : "ok  "} ${res.status} ${path}  [${summary}]`)
    } else {
      console.log(`${problems.length ? "FAIL" : "ok  "} ${res.status} ${path}`)
    }
    for (const p of problems) console.log(`       - ${p}`)
    failures += problems.length ? 1 : 0
  }

  for (const [path, type] of [
    ["/robots.txt", "text/plain"],
    ["/sitemap.xml", "xml"],
    ["/sitemaps/pages.xml", "xml"],
    ["/llms.txt", "text/markdown"],
    ["/feeds/google-merchant", "xml"],
  ]) {
    const res = await fetch(BASE + path, { redirect: "manual" })
    const ok = res.status === 200 && (res.headers.get("content-type") ?? "").includes(type)
    console.log(`${ok ? "ok  " : "FAIL"} ${res.status} ${path}`)
    failures += ok ? 0 : 1
  }

  console.log(failures ? `\n${failures} page(s) with problems` : "\nAll checks passed")
  process.exit(failures ? 1 : 0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
