"use client";

export { GiftPhotoFrame } from "./photo";
import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";
import { PhotoDetail, type GiftImage } from "./photo";
import { readPhotoLayout } from "./photo-layout";
import { Bouquet } from "./bouquet";
import { readBouquet } from "./arrangement";
import { readCraft, wishes as topics } from "./craft";
import { Letter } from "./letter";
import { readLetter } from "./stationery";
import { Petal } from "./flower";

import { Art, Header, Night } from "./scene";
import { Tree, Envelope } from "./decorations";
import type { Present } from "./gifts";
import s from "./christmas.module.css";

let audio:AudioContext | undefined;
function chime(n:number) {
  try {
    audio ??= new AudioContext();
    if (audio.state==="suspended") void audio.resume().catch(()=>{});
    const note=audio.createOscillator(), volume=audio.createGain(), now=audio.currentTime;
    note.frequency.value=[523,659,784,1047][n%4];
    volume.gain.setValueAtTime(0,now);
    volume.gain.linearRampToValueAtTime(.09,now+.012);
    volume.gain.exponentialRampToValueAtTime(.0001,now+.7);
    note.connect(volume).connect(audio.destination);
    note.start();note.stop(now+.72);
  } catch { /* Sound is optional. */ }
}

function wishes(gift: Present) {
  return [gift.message, gift.details.wishTwo, gift.details.wishThree].filter(Boolean);
}

export function Keepsake({ gift, photo, firstWish = 0, all=false, sound=false }: { gift: Present; photo?: GiftImage; firstWish?: number; all?:boolean; sound?:boolean }) {
  const [page, setPage] = useState(firstWish);
  const { kind, recipient, sender, details, message } = gift;
  const notes = wishes(gift);
  const items = readBouquet(details.arrangement ?? "",details.finish);
  const craft=readCraft(details);
  const [seen,setSeen]=useState<number[]>(all?notes.map((_,i)=>i):[firstWish]);
  const [list,showList]=useState(all);
  function pick(i:number) {
    setPage(i);
    showList(false);
    if(!seen.includes(i))setSeen([...seen,i]);
    if(sound)chime(i);
  }
  const next=notes.findIndex((_,i)=>!seen.includes(i));
  const tree = kind === "tree";
  const framed = photo && { ...photo, layout: readPhotoLayout(details.photoLayout, tree) };
  const multiple = (tree || kind === "jar") && notes.length > 1;
  if(kind==="letter" && details.stationery==="1") {
    return <div className={s.unfoldLetter}><Letter gift={gift} photo={photo} style={readLetter(details)} /></div>;
  }
  return <div className={s.keepsake} data-kind={kind}>
    {tree ? <Tree photo={framed} styles={details.ornaments} layout={details.treeLayout} count={notes.length} active={page} craft={craft} seen={craft?seen:undefined} onPick={pick} /> :
      kind === "bouquet" && items.length ? <Bouquet photo={framed} items={items} keepsakePetal={details.lastPetal==="1"} ribbon={details.ribbon} wrap={details.wrap} /> : <Art name={kind === "jar" ? kind : "felt-"+kind} />}
    <h2>Merry Christmas, {recipient}!</h2>
    {tree && craft && <small aria-live="polite">{seen.length===notes.length?"All lit up!":seen.length+" of "+notes.length+" lit · Tap another ornament"}</small>}
    {multiple && !craft && <small>Wish {page+1} of {notes.length}{tree && " · Tap an ornament"}</small>}
    <div className={kind === "letter" && photo ? s.letterSheet : undefined}>
      {tree && craft ? <div aria-live="polite">
        {notes.map((note,i)=>(list || page===i) && <div className={s.wishTag} key={i}>
          <strong>{topics[craft.patches[i].topic].title}</strong>
          <p className={s.message}>{note}</p>
        </div>)}
      </div> : <p key={page} className={s.message} aria-live="polite">{multiple ? notes[page] : message}</p>}
      {kind === "letter" && photo && <PhotoDetail photo={photo} style="insert" />}
      <p className={s.signature}>With love, {sender}</p>
    </div>
    {multiple && !list && <button type="button" className={s.secondary} onClick={()=>pick(next<0?(page+1)%notes.length:next)}>{next<0 && page===notes.length-1?"Read again":"Next wish →"}</button>}
    {multiple && craft && <button type="button" className={s.textLink} onClick={()=>{
      if(!list)setSeen(notes.map((_,i)=>i)); showList(!list);
    }}>{list?"One at a time":"Read all wishes"}</button>}
  </div>;
}

const actions = { tree: "Light up the tree", letter: "Break the seal", bouquet: "Untie the ribbon", jar: "Open your gift" };

type RevealProps = { gift: Present; photo?: GiftImage; children?: React.ReactNode };

export function Opening({ gift, photo, children }: RevealProps) {
  const [stage,setStage] = useState<"closed"|"opening"|"open">("closed");
  const [firstWish, setFirstWish] = useState(0);
  const [sound,setSound]=useState(false);
  const [all,setAll]=useState(false);
  const object=useRef<HTMLDivElement>(null);
  const finalButton=useRef<HTMLButtonElement>(null);
  const gesture=useRef<{x:number;y:number;moved:boolean}|null>(null);
  const [offset,move]=useState({x:0,y:0});
  function drag(e:PointerEvent<HTMLButtonElement>){
    if(!gesture.current || !e.currentTarget.hasPointerCapture(e.pointerId))return;
    const x=e.clientX-gesture.current.x,y=e.clientY-gesture.current.y;
    if(Math.hypot(x,y)>5) gesture.current.moved=true;
    move({x,y});
  }
  function unwrap() {
    if (stage !== "closed") return;
    if(sound)chime(0);
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const petal=finalButton.current?.querySelector<HTMLElement>("."+s.petal);
    const target=object.current?.querySelector("."+s.leaf+":empty") ?? object.current?.querySelector("."+s.ribbon);
    if(last && petal && target && !reduced){
      const a=petal.getBoundingClientRect(),b=target.getBoundingClientRect();
      const dx=b.left+b.width/2-a.left-a.width/2;
      const dy=b.top+b.height/2-a.top-a.height/2;
      petal.animate([{transform:"translate(0,0)"},{transform:"translate("+dx+"px,"+dy+"px) rotate(-60deg) scale(1.3)"}],{duration:430,easing:"ease-in-out",fill:"forwards"});
    }
    setStage("opening");
    window.setTimeout(() => setStage("open"), reduced ? 0 : last ? 820 : 420);
  }
  const {kind,details} = gift;
  const items=readBouquet(details.arrangement??"",details.finish);
  const last=kind==="bouquet" && details.lastPetal==="1";
  const flower=items.find(item=>item.petals);
  const color=flower?.petals?.[5]??"0";
  if(last && flower?.petals && stage==="closed")flower.petals=flower.petals.slice(0,5);
  if (stage === "open") return <><Keepsake gift={gift} photo={photo} firstWish={firstWish} all={all} sound={sound} />{children}</>;
  return <div className={s.wrapped} data-last={last} data-opening={stage === "opening"}>
    <div ref={object} className={s.object} onClick={kind === "tree" ? undefined : unwrap}>
      {kind === "tree" ? <Tree craft={readCraft(details)} count={wishes(gift).length} styles={details.ornaments} layout={details.treeLayout} lit={stage === "opening" && !details.patches} onPick={index => { setFirstWish(index); unwrap(); }} /> :
        kind === "letter" ? <Envelope seal={details.seal} open={unwrap} /> :
        kind === "bouquet" ? <Bouquet items={items} keepsakePetal={last && stage==="opening"} ribbon={details.ribbon} wrap={details.wrap} /> :
        <Art name="box" />}
    </div>
    <h1>For {gift.recipient}</h1>
    <p>A Christmas gift from {gift.sender}</p>
    {last && <p className={s.promise}>I saved the last petal for you.</p>}
    <button ref={finalButton} className={s.primary} disabled={stage==="opening"} data-last={last}
      onPointerDown={e=>{
        if (!last || !e.isPrimary) return;
        gesture.current={x:e.clientX,y:e.clientY,moved:false};
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={drag}
      onPointerCancel={()=>{gesture.current=null;move({x:0,y:0})}}
      onPointerUp={e=>{
        if(!gesture.current?.moved)return;
        const rect=object.current?.getBoundingClientRect();
        if(rect && e.clientX>=rect.left && e.clientX<=rect.right && e.clientY>=rect.top && e.clientY<=rect.bottom) unwrap();
        else move({x:0,y:0});
      }}
      onClick={e=>{if(!e.detail || !gesture.current?.moved)unwrap()}}>
      {last?<><span style={{position:"relative",left:offset.x,top:offset.y}}><Petal color={color}/></span> Place the last petal</>:actions[kind]}
    </button>
    {kind==="letter" && <button type="button" className={s.textLink} onClick={()=>setStage("open")}>Read letter now</button>}
    {last && <button type="button" className={s.textLink} onClick={()=>setStage("open")}>Read the note now</button>}
    {kind==="tree" && details.patches && wishes(gift).length>1 &&
      <button className={s.textLink} onClick={()=>{setAll(true);setStage("open")}}>Read all wishes</button>}
    {(kind==="tree" || kind==="bouquet") && <button type="button" className={s.textLink} aria-pressed={sound}
      onClick={()=>{if(!sound)chime(1);setSound(!sound)}}>♪ Bells {sound?"on":"off"}</button>}
  </div>;
}

export function Reveal({ gift, photo, children }: RevealProps) {
  return <Night>
    <Header simple />
    <main className={s.workspace}>
      <article className={s.paper} aria-live="polite">
        <Opening gift={gift} photo={photo}>
          {children}
          <Link href="/" className={s.textLink}>Make a Christmas gift</Link>
        </Opening>
      </article>
    </main>
  </Night>;
}
