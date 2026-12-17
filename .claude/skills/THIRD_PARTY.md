# Third-party skills

These skills are copied from open-source projects so every Claude session working in this
repo can use them. Both projects are MIT licensed; their license text is below. Each
`evals/` folder was left out.

| Folder | Source | Commit |
|---|---|---|
| seo-audit, programmatic-seo, ai-seo, schema, site-architecture, directory-submissions, free-tools, content-strategy, competitors, link-building, product-marketing | https://github.com/coreyhaines31/marketingskills | 913b9028f33948979784d5fe012f604d42eb9b7c |
| gsc-indexing-audit, gsc-cannibalization-check, gsc-seo-weekly-report, gsc-content-opportunities (renamed with a `gsc-` prefix) | https://github.com/AminForou/mcp-gsc | c14acf58e8e6cf7b825995ede92f95533864e50c |

The marketing skills read the shared product context in `.agents/product-marketing.md`.
The `gsc-*` skills use the Search Console MCP server configured in `/.mcp.json`
(`mcp-search-console` 0.6.0, read-only unless `GSC_ALLOW_WRITE` is set). Credentials, first
match wins: a file path in `GSC_CREDENTIALS_FILE`; the credentials JSON itself in
`GSC_CREDENTIALS_JSON` (cloud sessions set this as an environment variable); or the git-ignored
file `.secrets/gsc-credentials.json`. Either a service account key or a read-only
`authorized_user` token works.

## marketingskills license

MIT License

Copyright (c) 2025 Corey Haines

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## mcp-gsc license

MIT License

Copyright (c) 2025 Amin Foroutan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
