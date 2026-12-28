// Uptime check for the shop and the admin, run by Cloudflare every 5 minutes.
// A failed check is logged with console.error, which Workers Issues records;
// an Issues automation then emails the alert (see README.md).

const checks = (env) => [
  {
    name: "Shop home page",
    url: env.SHOP_URL,
    ok: (res, body) => res.status === 200 && body.includes("</html>"),
  },
  {
    name: "Admin backend health",
    url: `${env.BACKEND_URL}/health`,
    ok: (res) => res.status === 200,
  },
]

const TIMEOUT_MS = 25_000
const RETRY_DELAY_MS = 20_000

class SiteDownError extends Error {
  constructor(check, detail) {
    super(`${check.name} is down: ${detail} (${check.url})`)
    this.name = `SiteDown: ${check.name}`
  }
}

async function probe(check) {
  try {
    const res = await fetch(check.url, {
      headers: { "user-agent": "store-uptime-monitor" },
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    })
    const body = await res.text()
    return check.ok(res, body) ? null : `HTTP ${res.status}`
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

async function runCheck(check) {
  let failure = await probe(check)
  if (failure) {
    // One retry, so a single slow response or a restart does not page anyone.
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
    failure = await probe(check)
  }
  if (failure) {
    console.error(new SiteDownError(check, failure))
    return false
  }
  console.log(`${check.name}: up`)
  return true
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(Promise.all(checks(env).map(runCheck)))
  },

  // GET the workers.dev URL to run the checks by hand.
  async fetch(_request, env) {
    const results = await Promise.all(
      checks(env).map(async (check) => ({ name: check.name, up: await runCheck(check) }))
    )
    return Response.json(results)
  },
}
