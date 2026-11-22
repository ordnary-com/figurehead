# Development

You need Node.js 24 or later: the tests run the TypeScript source directly.

```sh
npm ci
npm test              # the library's tests
npm run typecheck
npm run build         # builds the library into dist
npm run test:package  # builds, then loads the package the way an app that installed it would
```

## The demo

`npm run demo` builds the demo into `_site`. Serve that folder to see it:

```sh
npm run demo
python3 -m http.server -d _site
```

Every push to `main` publishes it to [ordnary-com.github.io/figurehead](https://ordnary-com.github.io/figurehead/).
