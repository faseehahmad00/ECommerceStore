import type { APIRoute } from "astro"

/** Old Next.js sitemap chunks (/sitemap/0.xml …) now live under the index. */
export const GET: APIRoute = ({ redirect }) => redirect("/sitemap.xml", 301)
