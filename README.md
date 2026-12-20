# Dearly

Make a digital Christmas gift and share it by link or downloadable QR code. Recipients can open gifts in a browser without signing in.

- **Christmas Bouquet** — Arrange up to 32 pieces. Add ready-made stems or build a six-petal flower with four colors and three centers. Drag from the tray or tap to add. Select a piece to resize, rotate or bring it forward. Extras include felt charms and a petal brush. On the note screen, tap or pull the bow and optionally save a final petal for the recipient. It completes the first handmade flower or lands on the bow. Recipients can skip straight to the note.
- **Christmas Letter** — Pick paper and handwriting, write up to 240 characters and decorate the margins with up to eight felt stickers. Add an optional P.S. beneath a peelable heart. Drag the Polaroid, rotate it and add a caption on the back. Fold and press the seal before sharing. Recipients can skip the envelope animation, flip the photo or open it full size. The P.S. is a playful reveal that anyone with the link can read.
- **Christmas Tree** — Hang up to 15 decorations and one to three stitched ornaments. Tap an ornament to write a wish, a thank you, a memory, a promise or a note of comfort. Customize the tint and initials. Draw lights on the branches or use the default lights. Each revealed note lights part of the tree. Recipients can read all wishes immediately and optionally turn on bells. Earlier Christmas gifts still open.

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
