# Link Dictionary

[Live directory](https://link-dictionary.vercel.app) · [Refresh history](https://github.com/ItsMeCodyy/link-dictionary/actions/workflows/refresh.yml)

Search 26,000+ destinations by name, domain, topic or feature. Each result groups a website with its community links, tags and a short description. Bookmarks and display preferences stay in the browser.

![Link Dictionary in dark mode with category cards and search](docs/directory.png)

## How it works

The browser loads a static JSON catalog and builds the search index locally. Press **/** to search, filter by section inside a category, or use the bookmark icon to save a site. The interface supports light and dark themes and reduced motion.

The Node.js importer reads the [FMHY sitemap](https://fmhy.net/sitemap.xml) and parses listings with Cheerio. It keeps links from the same listing together, strips common tracking parameters and rejects URLs containing the source name. A destination can appear in multiple relevant categories. Search results collapse repeated URLs.

## Run locally

Use Node.js 24 and npm. The repository includes a current catalog, so the first launch needs no scrape.

~~~sh
npm ci
npm start
~~~

| Command | Purpose |
| --- | --- |
| npm test | Check URL filtering, duplicate handling, metadata changes and catalog integrity |
| npm run refresh | Rebuild the catalog from the current sitemap |
| npm run format | Format the frontend, importer and tests |

## Daily updates

GitHub Actions runs at **06:17 UTC** each day. You can also start **Refresh directory** from the Actions tab. A failed download, a large unexpected category drop or a failed test stops publication. The workflow commits only changed data. Vercel serves the public directory from main.

| Path | Responsibility |
| --- | --- |
| public/js/ | Search, rendering, preferences and canvas animation |
| public/styles.css | Responsive layout, themes and motion |
| scripts/catalog.js | Listing extraction, URL normalization and social grouping |
| scripts/refresh.js | Download queue, completeness checks and atomic file replacement |
| tests/ | Parser fixtures and catalog checks |
| .github/workflows/ | Scheduled refresh and publication |

## Credits

Directory listings come from [FMHY](https://fmhy.net). Descriptions use listing details and category context where individual summaries are missing. Interface icons come from [Lucide](https://lucide.dev) and brand marks from [Simple Icons](https://simpleicons.org). Favicons load on demand through Google and DuckDuckGo.
