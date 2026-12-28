// Vite plugin: "use server" modules become RPC proxies in the browser bundle.
//
// The storefront's data layer (src/lib/data/*) marks mutation modules with a
// "use server" directive. React islands import those functions directly. On the
// server the real module runs; in the browser each exported function is replaced
// by a stub that POSTs its arguments to /api/rpc, which runs the real function
// inside the request context (cookies, redirects) and returns the result.
import path from "node:path"

const DIRECTIVE = /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*["']use server["']/

/** Names of exported runtime values (functions/consts); type-only exports are skipped. */
export function exportedNames(code) {
  const names = new Set()
  for (const m of code.matchAll(/export\s+(?:async\s+)?function\s*\*?\s*([A-Za-z0-9_$]+)/g)) {
    names.add(m[1])
  }
  for (const m of code.matchAll(/export\s+(?:const|let|var)\s+([A-Za-z0-9_$]+)/g)) {
    names.add(m[1])
  }
  for (const m of code.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(",")) {
      const trimmed = part.trim()
      if (!trimmed || trimmed.startsWith("type ")) continue
      const alias = trimmed.split(/\s+as\s+/).pop().trim()
      if (alias) names.add(alias)
    }
  }
  return [...names]
}

export function useServerProxy({ srcDir }) {
  const root = path.resolve(srcDir)
  return {
    name: "store-use-server-proxy",
    enforce: "pre",
    transform(code, id, options) {
      const file = id.split("?")[0]
      if (!file.startsWith(root) || !/\.(t|j)sx?$/.test(file)) return null
      if (!DIRECTIVE.test(code)) return null

      const moduleId = path
        .relative(root, file)
        .replace(/\\/g, "/")
        .replace(/\.(t|j)sx?$/, "")
      const isSsr =
        options?.ssr === true ||
        (this.environment && this.environment.config?.consumer === "server")

      if (isSsr) {
        // Mark the real module so /api/rpc only dispatches into server modules.
        return {
          code: `${code}\nexport const __STORE_SERVER_MODULE__ = ${JSON.stringify(moduleId)}\n`,
          map: null,
        }
      }

      const names = exportedNames(code).filter((n) => !n.startsWith("__"))
      const body = names
        .map(
          (name) =>
            `export const ${name} = (...args) => __rpc(${JSON.stringify(moduleId)}, ${JSON.stringify(name)}, args)`
        )
        .join("\n")
      return {
        code: `import { callServer as __rpc } from "@lib/rpc/client"\n${body}\n`,
        map: null,
      }
    },
  }
}
