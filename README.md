# iseccbrokenyet.com

[iseccbrokenyet.com](https://iseccbrokenyet.com/) tracks elliptic-curve break claims and the evidence behind them.

## Run locally

Use Node.js 22.18 or newer.

```sh
npm test
npx wrangler dev
```

Site templates, content, CSS, JavaScript, and the `_headers` template live in `src/`. Files in `public/` are copied unchanged. `npm run build` recreates `dist/` with CSS and JavaScript embedded in the HTML. Deploy with `npx wrangler deploy` from the Cloudflare account that hosts the domain.

## Contribute

Open a pull request against [`src/content.json`](src/content.json). Include the original source, author, publication date in UTC, exact claim, and any correction.

- `claims`: rumors, unverified attacks, and responses.
- `obituaries`: unsupported declarations that deployed ECC is already practically broken. Reposts don't count.
- `progress`: papers, benchmarks, and attack cost estimates.
- `curves[].finding`: an independently verified attack at deployed parameters. Give its cost, prerequisites, and affected keys or schemes. Use `practical-break` for ordinary deployments and `scoped-attack` when extra conditions limit who is affected.
