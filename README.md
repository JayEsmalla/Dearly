# Dearly

<div align="center">

### Made with feeling. Sent with love.

Dearly turns personal words, photos, and audio into digital gifts that someone can unwrap in their browser.

**Mobile-first creator · 36 editable designs · No recipient account required**

</div>

---

## What Dearly feels like

Dearly is a modern correspondence studio. The sender gets a calm, focused workspace for writing and designing. The recipient gets a spacious, animated opening experience where the message takes center stage.

The visual language combines warm paper, fine ink borders, editorial typography, botanical details, and soft celebratory motion. Rose, wine, sage, and gold palettes let each gift feel romantic, elegant, cozy, playful, or quietly heartfelt.

## The experience

```mermaid
flowchart LR
    A[Choose the moment] --> B[Choose a gift format]
    B --> C[Pick one of six designs]
    C --> D[Write and personalize]
    D --> E[Wrap and preview]
    E --> F[Publish and share]
    F --> G[Recipient unwraps]
    G --> H[React or reply]
```

The creation flow takes three choices before entering the editor:

1. Choose an occasion such as a birthday, anniversary, Christmas, graduation, friendship, or thank-you.
2. Choose the shape of the gift.
3. Pick a recommended design or begin with a blank canvas.

On phones, the editor separates **Write**, **Design**, **Effects**, **Send**, and **Preview** into focused views. On larger screens, writing and the live gift preview sit side by side.

## Six ways to make a gift

| Gift format | Recipient experience | Personal touches |
| --- | --- | --- |
| ✉ Digital Letter | An intimate letter and envelope reveal | Message, signature, photos, voice, and soundtrack |
| ♡ Greeting Card | A card with a designed cover and inside message | Cover headline, note, colors, and effects |
| ✿ Virtual Flowers | A bouquet that blooms into a personal note | Flower type, bouquet style, photos, and message |
| ▧ Memory Album | A collection of moments presented as a gallery, slideshow, or timeline | Three memories, captions, and photos |
| ◇ Gift Box | Three small surprises revealed from one package | Letter, flower, and photo labels with a final note |
| ✧ Wish Jar | Notes opened individually in order or at random | Three wishes, dedication, and reveal order |

Each format has six curated designs, for **36 templates in total**. Templates include editable starting text and coordinated typography, backgrounds, layouts, decorations, and effects. Choosing a template is only a starting point; the sender can change every meaningful part.

## Designed for real moments

- Birthdays and congratulations
- Anniversaries and Valentine’s Day
- Christmas and seasonal messages
- Graduation and new chapters
- Friendship and just-because gifts
- Gratitude for family, friends, teachers, and coworkers

Recommendations respond to the occasion, recipient, and preferred feeling. Seasonal designs can add snowfall, milestone designs can use confetti, and quieter gifts can use gentle fades or minimal decoration.

## What senders can do

- Create and publish as a guest, then manage the gift through a private management link
- Sign in to view gifts, activity, responses, and reusable templates in a dashboard
- Autosave drafts in the browser and undo recent editor changes
- Add up to three photos, a background soundtrack, and a voice message
- Protect a gift with an optional PIN
- Schedule when a gift opens or when its link expires
- Preview the complete recipient journey before publishing
- Share through a private link, QR code, or the device’s share menu

## What recipients experience

Recipients open a private web link and move through an introduction, wrapped gift, animated reveal, and final message. They do not need an account or an installed application. After opening the gift, they can send a reaction or a written reply to the sender.

```text
Private link
   ↓
Personal introduction
   ↓
Wrapped gift
   ↓
Interactive reveal
   ↓
Message, memories, photos, or wishes
   ↓
Final note and response
```

## Using Dearly

Dearly is intended to be used as a hosted web application. Open the public Dearly address provided by the site owner, select **Create gift**, and follow the three-step setup. The recipient only needs the gift link you share with them.

This repository does not currently declare a public production address. A deployment owner should add the live URL near the top of this README after deployment so visitors can open Dearly directly instead of setting it up on their own computer.

## Privacy model

Published gifts use randomized links and are not listed publicly by Dearly. Optional PIN protection, scheduled opening, expiration, and gift disabling add more control. Management links are separate from recipient links and should remain private.

## Project status

Dearly implements creation, preview, publishing, opening, response, guest-management, and account-dashboard paths. The application uses Next.js, React, TypeScript, and Supabase.

Automated checks cover the 36-template catalog, presentation combinations, starter-content limits, recommendations, publishing validation, and supported gift settings. Production deployment requires configured Supabase credentials, database migrations, and a public hosting address.

---

<div align="center">

**Create → Personalize → Wrap → Send → Unwrap → Remember**

</div>
