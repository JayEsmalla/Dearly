# Dearly

Make a digital Christmas gift and share it by link or downloadable QR code. Recipients can open gifts in a browser without signing in.

- **Christmas Bouquet** — Pick a starting arrangement or clear it. Add up to 32 flowers, sprigs, berries, and loose petals. Drag pieces or select them and use the arrow keys. Remove individual pieces, undo changes, and add a note.
- **Christmas Letter** — Write a personal message of up to 240 characters.
- **Christmas Tree** — Drag up to 15 decorations and three wish ornaments onto the branches. Tap the tray to add a decoration, tap a small decoration to remove it, or tap a large one to change its design. Arrow keys move focused ornaments. Recipients light the tree and tap the large ornaments to read their wishes. Previously shared trees and wish jars still open.

Preview the gift before creating the link. **My drafts** keeps one unfinished design per gift type in IndexedDB on this browser, including the prepared photo. Publishing clears that draft. Copy the recipient link or download the QR before leaving.

## Run locally

```sh
npm ci
npm run dev
```

Open the local URL printed by Next.js. Links and QR codes use the current site address. A localhost link works only on the device running Dearly. For sharing with others, deploy the app to a public HTTPS address and create gifts there.

## Storage and sharing

**Existing standalone gifts** still open at `/open#…`. The original link remains readable and cannot be revoked. New gifts use short links and require an active Supabase project.

**Saved gifts** use Supabase. Copy `.env.example` to `.env.local`, fill in the project keys and access secret, and apply the SQL migrations in `supabase/migrations` in order. Keep server secrets out of the browser. Configure the same environment on the deployed server.

Saved gifts have a random recipient address at `/g/[publicId]`. Send only the recipient link or its QR code. No accounts or management links are created. Anyone with the recipient link can see the gift and its photo.

## Checks

```sh
npm run typecheck
npm run lint
node --test tests/template-catalog.mjs
npm run build
```

The tests cover arrangement serialization, publication data, standalone links, invalid input, QR generation, and photo preparation.
