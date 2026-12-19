"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AdjustPhoto, PhotoPicker, type GiftAttachment } from "@/app/christmas/photo";
import { centered, type PhotoLayout, type Point } from "@/app/christmas/photo-layout";
import { attachPhoto, type SavedGift } from "@/app/christmas/photo-upload";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import { Bouquet, Florist } from "@/app/christmas/bouquet";
import { pack, starters } from "@/app/christmas/arrangement";
import { reserveWishes, startingTree } from "@/app/christmas/tree-layout";
import { formats, type HistoryEntry, type Kind, type Present } from "@/app/christmas/gifts";
import { rememberGift, standalonePath, toInput } from "@/app/christmas/delivery";
import { Keepsake, Opening } from "@/app/christmas/reveal";
import { Share } from "@/app/christmas/share";
import { Choice, Envelope, Tree } from "@/app/christmas/decorations";
import s from "@/app/christmas/christmas.module.css";

export default function GiftEditor({ kind, storageAvailable }: { kind: Kind; storageAvailable: boolean }) {
  const [step, setStep] = useState<"arrange" | "write" | "preview">(kind === "bouquet" ? "arrange" : "write");
  const [items, setItems] = useState(starters[0].items);
  const [sender, setSender] = useState("");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [extra, setExtra] = useState<string[]>([]);
  const [trees, setTrees] = useState([startingTree]);
  const tree = trees[trees.length-1];
  const ornaments = tree.slice(0,3).map(item=>item.type).join("");
  const [wrap, setWrap] = useState("Kraft");
  const [ribbon, setRibbon] = useState("Red");
  const [seal, setSeal] = useState("Gold");
  const [tryOpening, setTryOpening] = useState(false);
  const colors = ["Red", "Gold", "Pine"];

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [entry, setEntry] = useState<HistoryEntry | null>(null);
  const [photo, setPhoto] = useState<GiftAttachment | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [layout, setLayout] = useState<PhotoLayout>({ crop: centered });
  const [adjusting, setAdjusting] = useState(false);
  const [saved, setSaved] = useState<SavedGift | null>(null);
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);
  const image = photo ? { src: photo.url, alt: "Gift photo" } : undefined;
  const editable = image && kind !== "letter" ? {
    ...image, layout,
    edit: {
      move: (position: Point) => setLayout(old => ({ ...old, position })),
      adjust: () => setAdjusting(true),
    },
  } : undefined;
  const frameControls = editable && <div className={s.frameControls}>
    <p>Drag the {kind === "tree" ? "photo ornament" : "Polaroid"} to move it.</p>
    <button type="button" onClick={editable.edit.adjust}>Adjust photo</button>
    {layout.position && <button type="button" onClick={() => setLayout({ crop: layout.crop })}>Reset position</button>}
  </div>;

  const gift: Present = {
    kind, recipient: recipient.trim(), sender: sender.trim(), message: message.trim(),
    details: kind === "bouquet" ? { arrangement: pack(items), ribbon, wrap } :
      kind === "tree" ? { ornaments, treeLayout: pack(tree), wishTwo: extra[0]?.trim() ?? "", wishThree: extra[1]?.trim() ?? "" } : { seal },
  };
  if (editable) gift.details.photoLayout = JSON.stringify(layout);
  const ready = !preparing && gift.sender && gift.recipient && gift.message && extra.every(value => value.trim());
  const hasFlower = items.some(item => item.type < 3);
  function next(target: typeof step) {
    setStep(target);
    setTryOpening(false);
    setError("");
    window.scrollTo({top: 0, behavior: "instant"});
  }
  function finish(sharePath: string, managementPath?: string, publicId?: string) {
    const result = {
      recipientName: gift.recipient,
      shareUrl: new URL(sharePath, location.origin).href,
      managementUrl: managementPath && new URL(managementPath, location.origin).href,
      savedAt: new Date().toISOString(), publicId,
    };
    rememberGift(result);
    setPhoto(null);
    setEntry(result);
    window.scrollTo({top: 0, behavior: "instant"});
  }
  async function saveGift(): Promise<SavedGift> {
    const session = await getSupabaseBrowser()?.auth.getSession();
    const token = session?.data.session?.access_token;
    const response = await fetch("/api/gifts", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: JSON.stringify(toInput(gift)),
    });
    const result = await response.json();
    if (!response.ok || !result.sharePath || !result.managementPath || !result.managementToken) {
      throw new Error(result.error?.message ?? "Couldn’t create a saved gift.");
    }
    return result;
  }
  async function publish() {
    if (busy || !ready) return;
    if (!storageAvailable) return finish(standalonePath(gift));
    setBusy(true);
    setError("");
    try {
      const result = saved ?? await saveGift();
      if (photo) {
        setSaved(result);
        await attachPhoto(result, photo.file, Boolean(saved));
      }
      finish(result.sharePath, result.managementPath, result.gift.publicId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn’t reach the gift service.");
    } finally {
      setBusy(false);
    }
  }
  function preview(event: FormEvent) {
    event.preventDefault();
    if (ready) next("preview");
  }
  return <main className={s.workspace}>
    {adjusting && editable && <AdjustPhoto photo={editable} round={kind === "tree"} close={crop => {
      if (crop) setLayout(old => ({ ...old, crop }));
      setAdjusting(false);
    }} />}
    {!entry && !saved && (step === "preview" || (step === "write" && kind === "bouquet") ?
      <button disabled={busy || preparing} className={s.back} onClick={() => next(step === "preview" ? "write" : "arrange")}>← {step === "preview" ? "Edit gift" : "Edit bouquet"}</button> :
      <Link className={s.back} href="/">← All gifts</Link>)}
    <section className={`${s.paper} ${!entry && (step === "arrange" || (kind === "tree" && step === "write")) ? s.wide : ""}`}>
      {entry ? <Share entry={entry} /> : step === "arrange" ? <>
        <Florist items={items} onChange={setItems} />
        {!hasFlower && <p role="status">Add at least one flower to continue.</p>}
        <button className={s.primary} disabled={!hasFlower} onClick={() => next("write")}>Add a note →</button>
      </> : step === "write" ?
        <form className={kind === "tree" ? s.florist : undefined} onSubmit={preview}>
          {kind === "tree" && <div>
            <h1>Decorate your tree</h1>
            <p>Drag decorations onto the tree or tap to add.</p>
            {frameControls}
            <Tree photo={editable} styles={ornaments} count={1+extra.length} editor={{
              items: tree, change: next=>setTrees(old=>[...old.slice(-49),reserveWishes(next,1+extra.length)]),
              undo: ()=>setTrees(old=>old.slice(0,-1)), canUndo: trees.length>1
            }} />
            <p>Drag to move. Tap a small decoration to remove it or a large one to change its design.</p>
          </div>}
          <div className={s.form}>
          {kind === "bouquet" && <>
            <Bouquet photo={editable} items={items} ribbon={ribbon} wrap={wrap} />
            {frameControls}
            <Choice label="Wrap" options={["Kraft","Ivory","Pine"]} value={wrap} change={setWrap} />
            <Choice label="Ribbon" options={colors} value={ribbon} change={setRibbon} />
          </>}
          {kind === "letter" && <>
            <Envelope seal={seal} />
            <Choice label="Seal" options={colors} value={seal} change={setSeal} />
          </>}
          <h1>{kind === "bouquet" ? "Add a note" : kind === "tree" ? "Christmas wishes" : formats.find(item => item.id === kind)?.name}</h1>
          <div className={s.names}>
            <label>To<input placeholder="Their name" maxLength={40} value={recipient} onChange={e => setRecipient(e.target.value)} required /></label>
            <label>From<input placeholder="Your name" maxLength={40} value={sender} onChange={e => setSender(e.target.value)} required /></label>
          </div>
          {kind === "tree" ? <>
            <label>First wish<input value={message} maxLength={80} placeholder="May your Christmas be filled with…" onChange={e => setMessage(e.target.value)} required /></label>
            {extra.map((wish,index) => <label key={index}>{index ? "Third wish" : "Second wish"}
              <input value={wish} maxLength={80} placeholder="I hope you find…" onChange={e => setExtra(extra.map((old,i)=> i === index ? e.target.value : old))} required />
            </label>)}
            <div className={s.adjust}>
              {extra.length < 2 && <button type="button" onClick={() => setExtra([...extra,""])}>+ Add a wish</button>}
              {!!extra.length && <button type="button" onClick={() => setExtra(extra.slice(0,-1))}>Remove last wish</button>}
            </div>
          </> :
            <label>Your {kind === "letter" ? "letter" : "note"}<span>{message.length} / 240</span>
              <textarea placeholder="This Christmas, I want you to know…" rows={kind === "letter" ? 6 : 4} value={message} maxLength={240} onChange={e => setMessage(e.target.value)} required />
            </label>}
          {storageAvailable ? <PhotoPicker photo={photo} preparing={preparing} setPreparing={setPreparing} change={next => {
            setPhoto(next);
            setLayout(old => next ? { position: old.position, crop: centered } : { crop: centered });
            if (next && kind !== "letter") window.scrollTo({ top: 0, behavior: "instant" });
          }} /> :
            <small>Photos are available when gift storage is connected.</small>}
          <button className={s.primary} disabled={!ready}>Preview gift →</button>
          </div>
        </form> : <>
          {tryOpening ? <Opening gift={gift} photo={image} /> : <>
            <Keepsake gift={gift} photo={image} />
            <button className={s.textLink} onClick={() => setTryOpening(true)}>Try opening the gift</button>
          </>}
          {!storageAvailable && <small>The gift will be stored in the link. Anyone with it can read it and it can’t be edited or disabled.</small>}
          {photo && <small>Anyone with the gift link or QR code can see your photo.</small>}
          <button className={s.primary} disabled={busy} onClick={publish}>{busy ? "Wrapping…" : saved ? "Retry photo upload" : "Create link & QR code"}</button>
          {error && photo ? <div className={s.problem} role="alert">
            <p>{saved ? "Gift saved, but the photo upload wasn’t confirmed. " : ""}{error}</p>
            {saved ? <a className={s.secondary} href={saved.managementPath}>Manage saved gift</a> :
              <p>Photos need a saved gift. Retry or remove the photo to use a standalone link.</p>}
          </div> : error && <div className={s.problem} role="alert">
            <p>{error} Try again or put the gift in the link itself. Anyone with that link can read it and it can’t be edited or disabled.</p>
            <button className={s.secondary} onClick={() => finish(standalonePath(gift))}>Create standalone link & QR</button>
          </div>}
        </>}
    </section>
  </main>;
}
