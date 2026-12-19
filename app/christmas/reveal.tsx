"use client";

import Link from "next/link";
import { useState } from "react";
import { PhotoDetail, type GiftImage } from "./photo";
import { readPhotoLayout } from "./photo-layout";
import { Bouquet } from "./bouquet";
import { unpack } from "./arrangement";
import { Art, Header, Night } from "./scene";
import { Tree, Envelope } from "./decorations";
import type { Present } from "./gifts";
import s from "./christmas.module.css";

function wishes(gift: Present) {
  return [gift.message, gift.details.wishTwo, gift.details.wishThree].filter(Boolean);
}

export function Keepsake({ gift, photo, firstWish = 0 }: { gift: Present; photo?: GiftImage; firstWish?: number }) {
  const [page, setPage] = useState(firstWish);
  const { kind, recipient, sender, details, message } = gift;
  const notes = wishes(gift);
  const items = unpack(details.arrangement ?? "");
  const tree = kind === "tree";
  const framed = photo && { ...photo, layout: readPhotoLayout(details.photoLayout, tree) };
  const multiple = (tree || kind === "jar") && notes.length > 1;
  return <div className={s.keepsake} data-kind={kind}>
    {tree ? <Tree photo={framed} styles={details.ornaments} layout={details.treeLayout} count={notes.length} active={page} onPick={setPage} /> :
      kind === "bouquet" && items.length ? <Bouquet photo={framed} items={items} ribbon={details.ribbon} wrap={details.wrap} /> : <Art name={kind === "jar" ? kind : "felt-"+kind} />}
    <h2>Merry Christmas, {recipient}!</h2>
    {multiple && <small>Wish {page+1} of {notes.length}{tree && " · Tap an ornament"}</small>}
    <div className={kind === "letter" && photo ? s.letterSheet : undefined}>
      <p key={page} className={s.message} aria-live="polite">{multiple ? notes[page] : message}</p>
      {kind === "letter" && photo && <PhotoDetail photo={photo} style="insert" />}
      <p className={s.signature}>With love, {sender}</p>
    </div>
    {multiple && <button type="button" className={s.secondary} onClick={() => setPage((page+1)%notes.length)}>{page === notes.length-1 ? "Read again" : "Next wish →"}</button>}
  </div>;
}

const actions = { tree: "Light up the tree", letter: "Break the seal", bouquet: "Untie the ribbon", jar: "Open your gift" };

type RevealProps = { gift: Present; photo?: GiftImage; publicId?: string; children?: React.ReactNode };

export function Opening({ gift, publicId, photo, children }: RevealProps) {
  const [stage,setStage] = useState<"closed"|"opening"|"open">("closed");
  const [firstWish, setFirstWish] = useState(0);
  function unwrap() {
    if (stage !== "closed") return;
    setStage("opening");
    window.setTimeout(() => setStage("open"), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420);
    if (publicId) void fetch(`/api/gifts/${encodeURIComponent(publicId)}/open`, { method: "POST", keepalive: true }).catch(() => undefined);
  }
  const {kind,details} = gift;
  if (stage === "open") return <><Keepsake gift={gift} photo={photo} firstWish={firstWish} />{children}</>;
  return <div className={s.wrapped} data-opening={stage === "opening"}>
    <div className={s.object} onClick={kind === "tree" ? undefined : unwrap}>
      {kind === "tree" ? <Tree count={wishes(gift).length} styles={details.ornaments} layout={details.treeLayout} lit={stage === "opening"} onPick={index => { setFirstWish(index); unwrap(); }} /> :
        kind === "letter" ? <Envelope seal={details.seal} /> :
        kind === "bouquet" ? <Bouquet items={unpack(details.arrangement)} ribbon={details.ribbon} wrap={details.wrap} /> :
        <Art name="box" />}
    </div>
    <h1>For {gift.recipient}</h1>
    <p>A Christmas gift from {gift.sender}</p>
    <button className={s.primary} disabled={stage==="opening"} onClick={unwrap}>{actions[kind]}</button>
  </div>;
}

export function Reveal({ gift, publicId, photo, children }: RevealProps) {
  return <Night>
    <Header simple />
    <main className={s.workspace}>
      <article className={s.paper} aria-live="polite">
        <Opening gift={gift} photo={photo} publicId={publicId}>
          {children}
          <Link href="/" className={s.textLink}>Make a Christmas gift</Link>
        </Opening>
      </article>
    </main>
  </Night>;
}
