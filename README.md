# Dearly

Make a digital Christmas gift and share it by link or downloadable QR code. Recipients can open gifts in a browser without signing in.

- **Christmas Bouquet** — Pick a starting arrangement or clear it. Add up to 32 flowers, sprigs, berries, and loose petals. Drag pieces or select them and use the arrow keys. Remove individual pieces, undo changes, and add a note.
- **Christmas Letter** — Write a personal message of up to 240 characters.
- **Christmas Tree** — Drag up to 15 decorations and three wish ornaments onto the branches. Tap the tray to add a decoration, tap a small decoration to remove it, or tap a large one to change its design. Arrow keys move focused ornaments. Recipients light the tree and tap the large ornaments to read their wishes. Previously shared trees and wish jars still open.

Preview the gift before creating the link. **My gifts** lists recent links saved in this browser and lets you retrieve the QR code. Clearing browser storage removes that list.

## Run locally

```sh
npm ci
npm run dev
```

Open the local URL printed by Next.js. Links and QR codes use the current site address. A localhost link works only on the device running Dearly. For sharing with others, deploy the app to a public HTTPS address and create gifts there.

## Storage and sharing

**Standalone gifts** work without database credentials. The full gift travels in the URL fragment at `/open#…`. Anyone with the link can read, copy, or modify its contents. Keep the entire link intact. These gifts cannot be revoked or updated after sharing. The editor also offers this option when saving fails.

**Saved gifts** use Supabase. Copy `.env.example` to `.env.local`, fill in the project keys and access secret, and apply the SQL migrations in `supabase/migrations` in order. Keep server secrets out of the browser. Configure the same environment on the deployed server.

Saved gifts have a random recipient address at `/g/[publicId]`. Send only the recipient link or its QR code. The separate management link grants editing and disabling access. Keep that link private. Signed-in senders can also access their dashboard. Existing gifts retain their original rendering.

## Checks

```sh
npm run typecheck
npm run lint
node --test tests/template-catalog.mjs
npm run build
```

The tests cover arrangement serialization, publication data, standalone links, invalid input, QR generation, and compatibility with the earlier design catalog.
