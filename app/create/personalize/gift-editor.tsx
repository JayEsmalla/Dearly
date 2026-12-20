"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AdjustPhoto, PhotoPicker, type GiftAttachment } from "@/app/christmas/photo";
import { centered, type PhotoLayout, type Point } from "@/app/christmas/photo-layout";
import { attachPhoto, type SavedGift } from "@/app/christmas/photo-upload";
import { saveGift } from "@/app/christmas/publish";
import { readDraft, saveDraft, removeDraft, type Draft } from "@/app/christmas/drafts";
import { shareEntry } from "@/app/christmas/delivery";
import { Bouquet, Florist } from "@/app/christmas/bouquet";
import { pack, starters } from "@/app/christmas/arrangement";
import { reserveWishes, startingTree } from "@/app/christmas/tree-layout";
import { formats, type ShareEntry, type Kind, type Present } from "@/app/christmas/gifts";
import { Keepsake, Opening } from "@/app/christmas/reveal";
import { Share } from "@/app/christmas/share";
import { Choice, Envelope, Tree } from "@/app/christmas/decorations";
import s from "@/app/christmas/christmas.module.css";

type EditorProps = { kind: Kind; storageAvailable: boolean };

export default function GiftEditor(props: EditorProps) {
  const [initial, setInitial] = useState<Draft | null>();
  const [warning, setWarning] = useState(false);
  useEffect(() => {
    let active = true;
    readDraft(props.kind).then(draft => {
      if (active) setInitial(draft ?? null);
    }).catch(() => {
      if (active) { setWarning(true); setInitial(null); }
    });
    return () => { active = false; };
  }, [props.kind]);
  if (initial === undefined) return <main className={s.workspace}>Preparing your gift…</main>;
  return <Editor {...props} initial={initial} warning={warning} />;
}

function Editor({ kind, storageAvailable, initial, warning }: EditorProps & { initial: Draft | null; warning: boolean }) {
  const [failed, setFailed] = useState(warning);
  const [step, setStep] = useState<"arrange" | "write" | "preview">(initial?.step ?? (kind === "bouquet" ? "arrange" : "write"));
  const [items, setItems] = useState(initial?.items ?? starters[0].items);
  const [sender, setSender] = useState(initial?.sender ?? "");
  const [recipient, setRecipient] = useState(initial?.recipient ?? "");
  const [message, setMessage] = useState(initial?.message ?? "");
  const [extra, setExtra] = useState<string[]>(initial?.extra ?? []);
  const [trees, setTrees] = useState([initial?.tree ?? startingTree]);
  const tree = trees[trees.length-1];
  const ornaments = tree.slice(0,3).map(item=>item.type).join("");
  const [wrap, setWrap] = useState(initial?.wrap ?? "Kraft");
  const [ribbon, setRibbon] = useState(initial?.ribbon ?? "Red");
  const [seal, setSeal] = useState(initial?.seal ?? "Gold");
  const [tryOpening, setTryOpening] = useState(false);
  const colors = ["Red", "Gold", "Pine"];

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [entry, setEntry] = useState<ShareEntry | null>(null);
  const [changedPhoto, setChangedPhoto] = useState(false);
  const [photo, setPhoto] = useState<GiftAttachment | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [layout, setLayout] = useState<PhotoLayout>(initial?.layout ?? { crop: centered });
  const [adjusting, setAdjusting] = useState(false);
  const [saved, setSaved] = useState<SavedGift | null>(null);
  useEffect(() => {
    if (!initial?.file) return;
    const file = initial.file;
    const url = URL.createObjectURL(file);
    // Restore the browser-local file after mounting, never during server rendering.
    let active = true;
    queueMicrotask(() => { if (active) setPhoto({ file, url }); });
    return () => { active = false; URL.revokeObjectURL(url); };
  }, [initial]);

  useEffect(() => {
    if (entry || warning || (initial?.file && !photo && !changedPhoto)) return;
    if (!initial && !sender && !recipient && !message && !extra.length && !photo &&
        items === starters[0].items && tree === startingTree && wrap === "Kraft" &&
        ribbon === "Red" && seal === "Gold" && step !== "preview") return;
    saveDraft(kind, {
      step: step === "preview" ? "write" : step, sender, recipient, message, extra,
      items, tree, wrap, ribbon, seal, layout, file: photo?.file,
    }).catch(() => setFailed(true));
  }, [kind, step, sender, recipient, message, extra, items, tree, wrap, ribbon, seal, layout, photo, entry, initial, warning, changedPhoto]);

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
  async function publish() {
    if (busy || !ready) return;
    setBusy(true);
    setError("");
    try {
      const result = saved ?? await saveGift(gift);
      if (photo) {
        setSaved(result);
        await attachPhoto(result, photo.file, Boolean(saved));
      }
      setEntry(shareEntry(gift, result, location.origin));
      removeDraft(kind).catch(() => setFailed(true));
      setPhoto(null);
      window.scrollTo({top: 0, behavior: "instant"});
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
    <section className={`${s.paper} ${!entry && step !== "preview" ? s.wide : ""}`}>
      {!entry && !saved && (step === "preview" || (step === "write" && kind === "bouquet") ?
      <button disabled={busy || preparing} className={s.back} onClick={() => next(step === "preview" ? "write" : "arrange")}>← {step === "preview" ? "Edit gift" : "Edit bouquet"}</button> :
      <Link className={s.back} href="/">← All gifts</Link>)}
      {failed && <p role="status">{entry ? "Check My drafts for a remaining copy." : "Draft storage unavailable. Keep this tab open."}</p>}
      {entry ? <Share entry={entry} /> : step === "arrange" ? <>
        <Florist items={items} onChange={setItems} />
        {!hasFlower && <p role="status">Add at least one flower to continue.</p>}
        <button className={s.primary} disabled={!hasFlower} onClick={() => next("write")}>Add a note →</button>
      </> : step === "write" ?
        <form className={s.florist} onSubmit={preview}>
          {kind === "tree" ? <div>
            <h1>Decorate your tree</h1>
            <p>Drag decorations onto the tree or tap to add.</p>
            {frameControls}
            <Tree photo={editable} styles={ornaments} count={1+extra.length} editor={{
              items: tree, change: next=>setTrees(old=>[...old.slice(-49),reserveWishes(next,1+extra.length)]),
              undo: ()=>setTrees(old=>old.slice(0,-1)), canUndo: trees.length>1
            }} />
            <p>Drag to move. Tap a small decoration to remove it or a large one to change its design.</p>
          </div> : <div className={s.design}>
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
          </div>}
          <div className={s.form}>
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
            setChangedPhoto(true);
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
          {photo && <small>Anyone with the gift link or QR code can see your photo.</small>}
          <button className={s.primary} disabled={busy} onClick={publish}>{busy ? "Wrapping…" : saved ? "Retry photo upload" : error ? "Try again" : "Create link & QR code"}</button>
          {error && <div className={s.problem} role="alert">
            <p>{saved ? "Gift saved. Photo upload incomplete." : error}</p>
          </div>}
        </>}
    </section>
  </main>;
}
