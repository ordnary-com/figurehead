# Development

You need Node.js 24 or later: the tests run the TypeScript source directly.

```sh
npm ci
npm test              # the library's tests
npm run typecheck
npm run build         # builds the library into dist
npm run test:package  # builds, then loads the package the way an app that installed it would
```

## The landing page

`npm run demo` builds the landing page, with the live demo, into `_site`. Serve that folder to see it:

```sh
npm run demo
python3 -m http.server -d _site
```

`npm run deploy` builds it and publishes it to [figurehead.ordnary.com](https://figurehead.ordnary.com) with Wrangler. A push to `main` does not publish it.
