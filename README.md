# Zicheng Zhu · Webfolio

Desktop portfolio based on the supplied Figma design.

**Live website:** https://zicheng-webfolio-2026.brainyarmadillo.chatgpt.site

This repository stores the complete source. The live website remains on its existing Sites deployment. Uploading the source does not migrate or reset hosted comments, and does not enable GitHub Pages.

## Features

- English and Chinese works, résumé, and contact pages.
- Fixed paper and navigation, independently scrolling body, continuous draggable 3D paper curl, and a hidden easter egg.
- Six persistent color themes, animated geometric controls, and matching browser icons.
- Shared comments stored in Cloudflare D1. Name input is limited to 20 characters, and messages to 100, without an extra warning at the limit.
- Animated music toggle, long-title ellipsis, and an Apple Music link. Real listening synchronization is intentionally disabled. The default is **Listened to Ottolenghi 60min ago**.

## Local development

Requires Node.js 22.13 or newer, with its built-in SQLite module. No npm dependencies are required.

```sh
npm run build
npm run dev
```

Open http://127.0.0.1:4173. The local database is stored in the ignored `.local/` directory and is separate from production data.

## Source layout

- `public/`: HTML, styles, interactions, images, fonts, and icons.
- `worker/index.js`: static-asset delivery and the comments/music APIs.
- `scripts/build.mjs`: embeds public assets into `dist/server/index.js`.
- `scripts/preview.mjs`: local HTTP server with a SQLite adapter.
- `drizzle/`: database schema migrations.
- `.openai/hosting.json`: existing Sites project identity and D1 binding `DB`; no credentials.
- `scripts/music/`: optional Mac listening observer source. It has not been installed or connected.

## Hosting

The existing site runs as a Worker module through Sites with a D1 binding named `DB`. Sites applies schema migrations during publication. Preserve the current project ID and audience when updating that deployment.

GitHub Pages alone cannot run this Worker or its database APIs. This repository upload is a source backup, not a replacement for the live hosting.

The original project PDFs were not supplied. Project details show the construction page; PDF Version opens the printable résumé. The font assets are the Neue Haas Display files supplied from the owner's installed fonts.

## Credentials and data

Do not commit service tokens, Apple Music keys, environment files, local databases, or generated builds. No production comments or credentials are included here. Any optional music ingest configuration must be provided as runtime secrets. The optional Mac observer stores its device credentials in macOS Keychain.
