# Dearly • The Last Petal

**Product proposal** — A sender arranges a Christmas bouquet. Those choices compose a few seconds of music. The recipient adds the last petal, completes the tune, and opens a personal letter.

## What’s already available

| Reference | What its creators describe | What that means for Dearly |
| --- | --- | --- |
| [Virtual Bouquet Maker](https://www.virtualbouquetmaker.com/guides/how-to-make-a-virtual-bouquet) | Drag individual stems, write a letter, share by QR | Keep these familiar controls. |
| [Garden Letters](https://gardenletters.net/digital-flower-bouquet) | A ribbon reveal, unfolding paper and optional music | Wrapping and a backing track alone have close precedents. |
| [SendLove](https://sendlove.io/template/premium-digital-bouquet) | Hidden messages inside each flower | Avoid asking someone to write a dozen separate notes. |
| [BloomBeats](https://devpost.com/software/bloombeats) | A project that generates a bouquet and tune from a name | Give people direct control over the tune by letting them arrange the flowers. |
| [Memollo](https://memollo.com/en/christmas) | Christmas scenes, photos, music, QR sharing | Keep the seasonal setting and fast browser entry. |

These are product descriptions. They establish precedents, not demand or proof of originality. The idea to test is whether two people contributing to the same little piece of music makes the gift feel more personal.

## One gift from two people

1. **Make it.** Keep the three existing home choices. In Christmas Bouquet, add one optional “Hear my bouquet” button. A thin gold glow travels from left to right. Moving a flower higher raises its pitch. A tiny hint appears after the first listen. No music settings or new setup screen.
2. **Write it.** Keep the current note field. Offer one optional prompt, “What moment from this year would you relive with them?” Show the actual arrangement and let the sender preview the entire recipient experience.
3. **Send it.** Keep the same link and downloadable QR code. Offer a printable tag saying “I saved the last note for you.” Keep the QR high contrast with clear space around it.
4. **Open it.** A tap starts the bells. Each flower glows on its beat. After a short phrase, a loose red petal appears beside the ribbon. The recipient can tap it, drag it into place, or activate “Add the last petal” with a keyboard. It settles on the ribbon, a warm chord plays and the letter opens.
5. **Keep it.** Replay the finished duet or read the letter immediately. In the first release, completion stays on that device. Never imply the sender was notified. For a later release, test an explicit “Send a petal back” action for database-backed gifts only.

## First release

| Order | Work | Ready when |
| --- | --- | --- |
| 1 | Prototype the reveal and try it with five pairs of friends or family. Use a silent version and a musical version in alternating order. | Each recipient can get to the letter independently. Ask what they think the sender made and whether they would replay it. |
| 2 | Add a pure arrangement-to-notes function beside `app/christmas/arrangement.ts`. Render it in the editor and recipient preview. | Moving a flower changes the sound predictably. The same saved bouquet always plays the same phrase. |
| 3 | Add the recipient sequence in `app/christmas/reveal.tsx`. Reuse the bouquet, ribbon, petal and village artwork. | Playback, completion, skip and replay work with touch, keyboard, reduced motion and muted audio. The original composition is preserved. |
| 4 | Version the experience in `app/christmas/delivery.ts`. Test saved gifts, standalone fragments and printed QR scans. | Previous gifts open unchanged. New links open on another phone with the correct names, flower positions and melody. |

### Music and storage

- Use the existing piece type, horizontal and vertical coordinates. Sort blooms from left to right with the saved array index as a tie breaker. Map height to a small pentatonic scale. Use distinct bell tones for poinsettias, winter roses and red roses.
- Keep the phrase short. Use up to seven beats, group dense arrangements into chords, and let a single flower play a short rising phrase. Give petals and greenery a quiet shimmer. Reserve a resolving chord for the recipient.
- Generate tones locally with Web Audio after a user action. Derive the animation from the same timing. Cancel timers and audio on skip, navigation or replay. Provide a visible “Read the letter” action from the start, even if audio fails.
- Add an optional version marker in the existing gift details. Derive the score at playback without storing audio, raw gestures, or extra QR payload beyond the marker. Preserve old gifts and keep the sender’s layout unchanged.
- For the first release use the same interaction for both storage modes. Cross-device replies require separate persistence. Standalone gifts must remain usable without a server-side record.

### Decision after testing

Proceed if at least four of five senders can make and share a gift within two minutes and four recipients can explain the connection between the flowers and the sound without prompting. These are proposed usability targets. If recipients miss the connection, improve the glow and timing first. If the music distracts from the note, keep the duet optional.

Leave multiplayer rooms, daily unlocks, mandatory sign-in, camera permissions and 3D rendering outside this first experiment. If the duet works, explore a letter whose lines light a village window and a wish jar whose three wishes become Christmas tree lights.
