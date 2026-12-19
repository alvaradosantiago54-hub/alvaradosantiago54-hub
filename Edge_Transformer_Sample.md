# Keep a page’s language consistent at the edge

**Technical writing sample · Santiago Alvarado · TypeScript**

A visitor opens `/es/help` with a browser set to English. The route selects Spanish. How do you tell the origin which page to render and the browser which language it received?

This standalone example uses the Fetch API’s `Headers` class. The two functions are local examples, independent of any vendor SDK. They change HTTP metadata only. The origin still has to render the page.

## What changes on each leg

| Direction | Input | Output |
| --- | --- | --- |
| Edge to origin | The route selects `es`. The visitor supplied `X-Page-Language: en`. | The origin receives `X-Page-Language: es`. The original `Accept-Language` stays intact. |
| Origin to browser | The renderer confirms it served Spanish and returns `X-Renderer-Node: west-2`. | The browser receives `Content-Language: es`. The internal node name is removed. |

If the renderer falls back to English, pass `en` to the response function. Reporting the requested language in that case would mislabel the page.

## Function reference

Both functions accept a header collection and a language code. Each returns a new `Headers` object and leaves its input unchanged. This sample supports exactly `en` and `es`. Any other value raises a `RangeError` before a copy is made.

- **`forOrigin(input, routeLanguage)`** takes the code from the matched route. It replaces any visitor-supplied value for the custom `X-Page-Language` header.
- **`forBrowser(input, renderedLanguage)`** takes the code from the renderer. It sets `Content-Language` and removes `X-Renderer-Node` if present.

```typescript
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
```

## Run the example offline

Download [`language.mts`](./language.mts) and run the following command with Node.js 24 or later. The example uses in-memory headers and makes no network requests.

```sh
node language.mts
```

```typescript
import { strict as assert } from "node:assert"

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
```

The expected output is `10 checks passed`. If the language looks wrong in a real integration, compare the matched route with the renderer’s selected language before changing either header.
