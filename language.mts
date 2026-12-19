import { strict as assert } from "node:assert"

function language(code: string): "en" | "es" {
  if (code === "en" || code === "es") return code
  throw new RangeError("Expected en or es")
}

function forOrigin(input: Headers, routeLanguage: string): Headers {
  const code = language(routeLanguage)
  const output = new Headers(input)
  output.set("X-Page-Language", code)
  return output
}

function forBrowser(input: Headers, renderedLanguage: string): Headers {
  const code = language(renderedLanguage)
  const output = new Headers(input)
  output.set("Content-Language", code)
  output.delete("X-Renderer-Node")
  return output
}

const visitor = new Headers({
  "Accept-Language": "en-US",
  "X-Page-Language": "en"
})
const upstream = forOrigin(visitor, "es")
assert.equal(upstream.get("X-Page-Language"), "es")
assert.equal(upstream.get("Accept-Language"), "en-US")
assert.equal(visitor.get("X-Page-Language"), "en")

const origin = new Headers({
  "Content-Type": "text/html",
  "X-Renderer-Node": "west-2"
})
const page = forBrowser(origin, "es")
assert.equal(page.get("Content-Language"), "es")
assert.equal(page.has("X-Renderer-Node"), false)
assert.equal(page.get("Content-Type"), "text/html")
assert.equal(origin.get("X-Renderer-Node"), "west-2")

// The Spanish page was unavailable. The renderer served English.
const fallback = forBrowser(new Headers(), "en")
assert.equal(fallback.get("Content-Language"), "en")
assert.throws(() => forOrigin(visitor, "fr"), RangeError)
assert.throws(() => forBrowser(origin, ""), RangeError)
console.log("10 checks passed")
