"use client";

import { Busy } from "@/app/christmas/busy";
import { LoadingCard } from "@/app/christmas/scene";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { AdjustPhoto, PhotoPicker, type GiftAttachment } from "@/app/christmas/photo";
import { centered, type PhotoLayout, type Point } from "@/app/christmas/photo-layout";
import { attachPhoto, type SavedGift } from "@/app/christmas/photo-upload";
import { saveGift } from "@/app/christmas/publish";
import { readDraft, saveDraft, removeDraft, type Draft } from "@/app/christmas/drafts";
import { shareEntry } from "@/app/christmas/delivery";
import { Bouquet, Florist } from "@/app/christmas/bouquet";
import { newCraft } from "@/app/christmas/craft";
import { WishNotes } from "@/app/christmas/wishes";
import { finishes, pack, starters } from "@/app/christmas/arrangement";
import { reserveWishes, startingTree } from "@/app/christmas/tree-layout";
import { formats, type ShareEntry, type Kind, type Present } from "@/app/christmas/gifts";
import { Keepsake, Opening } from "@/app/christmas/reveal";
import { Share } from "@/app/christmas/share";
import { Letter, LetterOptions, FoldLetter } from "@/app/christmas/letter";
import { freshLetter, letterDetails } from "@/app/christmas/stationery";
import { Choice, Tree } from "@/app/christmas/decorations";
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
  if (initial === undefined) return <LoadingCard label="Preparing your workspace" />;
  return <Editor {...props} initial={initial} warning={warning} />;
}

function Editor({ kind, storageAvailable, initial, warning }: EditorProps & { initial: Draft | null; warning: boolean }) {
  const [failed, setFailed] = useState(warning);
  const [step, setStep] = useState<"arrange" | "write" | "preview">(initial?.step ?? (kind === "bouquet" ? "arrange" : "write"));
  const [flower,setFlower] = useState(initial?.flower ?? {petals:"",center:0});
  const [items, setItems] = useState(initial?.items ?? starters[0].items);
  const [sender, setSender] = useState(initial?.sender ?? "");
  const [recipient, setRecipient] = useState(initial?.recipient ?? "");
  const [message, setMessage] = useState(initial?.message ?? "");
  const [extra, setExtra] = useState<string[]>(initial?.extra ?? []);
  const [craft,setCraft] = useState(initial?.craft ?? newCraft());
  const [active,setActive] = useState(0);
  const [lastPetal,setLastPetal] = useState(initial?.lastPetal ?? false);
  const messages=[message,...extra];
  const [trees, setTrees] = useState([initial?.tree ?? startingTree]);
  const tree = trees[trees.length-1];
  const ornaments = tree.slice(0,3).map(item=>item.type).join("");
  const [wrap, setWrap] = useState(initial?.wrap ?? "Kraft");
  const [ribbon, setRibbon] = useState(initial?.ribbon ?? "Red");
  const [stationery,setStationery] = useState(initial?.stationery ?? freshLetter());
  const [sealed,setSealed] = useState(false);
  const [seal, setSeal] = useState(initial?.seal ?? "Gold");
  const [tryOpening, setTryOpening] = useState(false);
  const colors = ["Red", "Gold", "Pine"];

  const [progress, setProgress] = useState("");
  const busy = !!progress;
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
    if (!initial && JSON.stringify(stationery)===JSON.stringify(freshLetter()) && !flower.petals && !flower.center && !lastPetal && JSON.stringify(craft)===JSON.stringify(newCraft()) && !sender && !recipient && !message && !extra.length && !photo &&
        items === starters[0].items && tree === startingTree && wrap === "Kraft" &&
        ribbon === "Red" && seal === "Gold" && step !== "preview") return;
    saveDraft(kind, {
      step: step === "preview" ? "write" : step, sender, recipient, message, extra,
      items, tree, flower, craft, lastPetal, wrap, ribbon, seal, stationery, layout, file: photo?.file,
    }).catch(() => setFailed(true));
  }, [kind, stationery, flower, craft, lastPetal, step, sender, recipient, message, extra, items, tree, wrap, ribbon, seal, layout, photo, entry, initial, warning, changedPhoto]);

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
    details: kind === "bouquet" ? { arrangement: pack(items), finish: finishes(items), lastPetal:lastPetal?"1":"0", ribbon, wrap } :
      kind === "tree" ? { ornaments, patches:JSON.stringify(craft.patches), lights:craft.lights, snow:craft.snow?"1":"0", treeLayout: pack(tree), wishTwo: extra[0]?.trim() ?? "", wishThree: extra[1]?.trim() ?? "" } : { seal, ...letterDetails(stationery,!!photo) },
  };
  if (editable) gift.details.photoLayout = JSON.stringify(layout);
  const ready = !preparing && gift.sender && gift.recipient && gift.message && extra.every(value => value.trim());
  const hasFlower = items.some(item => item.type < 3);
  function next(target: typeof step) {
    setStep(target);
    setTryOpening(false);
    setSealed(false);
    setError("");
    window.scrollTo({top: 0, behavior: "instant"});
  }
  async function publish() {
    if (busy || !ready) return;
    setProgress("Saving your gift");
    setError("");
    try {
      const result = saved ?? await saveGift(gift);
      if (photo) {
        setProgress("Attaching your photo");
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
      setProgress("");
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
        <Florist items={items} onChange={setItems} flower={flower} setFlower={setFlower} />
        {!hasFlower && <p role="status">Add at least one flower to continue.</p>}
        <button className={s.primary} disabled={!hasFlower} onClick={() => next("write")}>Add a note →</button>
      </> : step === "write" ?
        <form className={s.florist} data-letter={kind==="letter"} onSubmit={preview}>
          {kind === "tree" ? <div>
            <h1>Decorate your tree</h1>
            <p>Drag decorations onto the tree or tap to add.</p>
            {frameControls}
            <Tree photo={editable} styles={ornaments} count={messages.length} craft={craft} active={active} stitched={messages.map(m=>!!m.trim())}
              onPick={i=>{
                setActive(i);
                document.getElementById("wish-notes")?.scrollIntoView({block:"nearest"});
                document.querySelector<HTMLTextAreaElement>("#wish-notes textarea")?.focus({preventScroll:true});
              }} editor={{
              finish:setCraft,
              items: tree, change: next=>setTrees(old=>[...old.slice(-49),reserveWishes(next,1+extra.length)]),
              undo: ()=>setTrees(old=>old.slice(0,-1)), canUndo: trees.length>1
            }} />
            <p>Drag to move. Tap a stitched ornament to write on it. Tap a small one to remove it. Tap the star to make it shine.</p>
          </div> : <div className={s.design}>
          {kind === "bouquet" && <>
            <Bouquet tie photo={editable} items={items} ribbon={ribbon} wrap={wrap} />
            {frameControls}
            <Choice label="Wrap" options={["Kraft","Ivory","Pine"]} value={wrap} change={setWrap} />
            <Choice label="Ribbon" options={colors} value={ribbon} change={setRibbon} />
            <label className={s.option}><input type="checkbox" checked={lastPetal} onChange={e=>setLastPetal(e.target.checked)} />
              Save the last petal for {recipient.trim() || "them"}</label>
          </>}
          {kind === "letter" && <Letter gift={gift} photo={image} style={stationery} change={setStationery} />}
          </div>}
          <div className={s.form}>
          <h1>{kind === "bouquet" ? "Add a note" : kind === "tree" ? "Christmas wishes" : formats.find(item => item.id === kind)?.name}</h1>
          <div className={s.names}>
            <label>To<input placeholder="Their name" maxLength={40} value={recipient} onChange={e => setRecipient(e.target.value)} required /></label>
            <label>From<input placeholder="Your name" maxLength={40} value={sender} onChange={e => setSender(e.target.value)} required /></label>
          </div>
          {kind === "tree" ? <div id="wish-notes">
            <WishNotes messages={messages} active={active} pick={setActive} patches={craft.patches}
              write={notes=>{setMessage(notes[0]);setExtra(notes.slice(1))}}
              change={patch=>setCraft({...craft,patches:craft.patches.map((p,i)=>i===active?patch:p)})} />
          </div> :
            <label>Your {kind === "letter" ? "letter" : "note"}<span>{message.length} / 240</span>
              <textarea placeholder="This Christmas, I want you to know…" rows={kind === "letter" ? 5 : 4} value={message} maxLength={240} onChange={e => setMessage(e.target.value)} required />
            </label>}
          {kind==="letter" && <>
            <LetterOptions style={stationery} change={setStationery}/>
            <details open={!!initial?.stationery?.ps} className={s.postscript}>
              <summary>Hide a P.S. under a heart</summary>
              <label>Secret note<span>{stationery.ps.length} / 100</span>
                <textarea rows={2} maxLength={100} placeholder="One more thing I wanted to say…" value={stationery.ps}
                  onChange={e=>setStationery({...stationery,ps:e.target.value})}/>
              </label>
            </details>
          </>}
          {storageAvailable ? <PhotoPicker photo={photo} preparing={preparing} setPreparing={setPreparing} change={next => {
            setChangedPhoto(true);
            setPhoto(next);
            if(kind==="letter" && !next)setStationery({...stationery,caption:"",photo:freshLetter().photo});
            setLayout(old => next ? { position: old.position, crop: centered } : { crop: centered });
            if (next && kind !== "letter") window.scrollTo({ top: 0, behavior: "instant" });
          }} /> :
            <small>Photos are available when gift storage is connected.</small>}
          {kind==="letter" && photo && <label>On the back of the photo<span>{stationery.caption.length} / 60</span>
            <input maxLength={60} placeholder="Add a caption (optional)" value={stationery.caption}
              onChange={e=>setStationery({...stationery,caption:e.target.value})}/>
          </label>}
          <button className={s.primary} disabled={!ready}>{kind==="letter"?"Fold my letter →":"Preview gift →"}</button>
          </div>
        </form> : <>
          {tryOpening ? <Opening gift={gift} photo={image} /> : <>
            {kind==="letter" ? <FoldLetter gift={gift} change={setSeal} sealed={sealed} seal={()=>setSealed(true)}/> : <Keepsake gift={gift} photo={image} />}
            {(kind!=="letter" || sealed) &&
            <button className={s.textLink} disabled={busy} onClick={() => setTryOpening(true)}>Try opening the gift</button>}
          </>}
          {(kind!=="letter" || sealed) && <>
          {photo && <small>Anyone with the gift link or QR code can see your photo.</small>}
          <button className={s.primary} disabled={busy} aria-busy={busy} onClick={publish}>{busy ? <Busy label={progress}/> : saved ? "Retry photo upload" : error ? "Try again" : "Create link & QR code"}</button>
          {error && <div className={s.problem} role="alert">
            <p>{saved ? "Gift saved. Photo upload incomplete." : error}</p>
          </div>}
          </>}
        </>}
    </section>
  </main>;
}
