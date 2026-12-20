"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import "@fontsource/kalam/latin-400.css";
import "@fontsource/dancing-script/latin-600.css";
import "@fontsource/patrick-hand/latin-400.css";
import { Art } from "./scene";
import { Choice, Envelope } from "./decorations";
import { arrows, useDrag, type GiftImage } from "./photo";
import { addSticker, marginSpot, papers, scripts, stickerLimit, stickers, type Stationery, type Sticker } from "./stationery";
import type { Present } from "./gifts";
import s from "./christmas.module.css";
import l from "./letter.module.css";

type Update = (style:Stationery)=>void;
type Props = { style:Stationery; change?:Update; gift:Present; photo?:GiftImage };

function Patch({item,move,select,selected}:{
  item:Sticker; move?:(p:Sticker)=>void; select:()=>void; selected:boolean;
}) {
  const [dragging,setDragging]=useState<Sticker>();
  const drag=useDrag(button=>{
    const {width,height}=button.parentElement!.getBoundingClientRect();
    return (dx,dy)=>setDragging({...item,...marginSpot(item.x+dx*100/width,item.y+dy*100/height)});
  });
  const {type,x,y}=dragging??item;
  const position={left:x+"%",top:y===8?"8cqw":y===92?"calc(100% - 8cqw)":y+"%",rotate:(x<50?-12:12)+"deg"};
  const art=<Art name={"felt-"+type}/>;
  if (!move) return <span className={l.sticker} style={position}>{art}</span>;
  return <button type="button" className={l.sticker} style={position} aria-pressed={selected}
    aria-label={stickers[type]+" sticker"} {...drag.events}
    onPointerUp={e=>{drag.events.onPointerUp(e);if(dragging)move(dragging);setDragging(undefined)}}
    onPointerCancel={()=>setDragging(undefined)}
    onClick={e=>{if(!e.detail||!drag.moved.current)select()}}
    onKeyDown={e=>arrows(e,(dx,dy)=>move({...item,...marginSpot(x+dx*5,y+dy*5)}))}>
    {art}
  </button>;
}

function Secret({text}:{text:string}) {
  const [open,setOpen]=useState(false);
  const [offset,setOffset]=useState(0);
  const drag=useDrag(()=> (dx,dy)=>setOffset(Math.min(70,Math.hypot(dx,dy))));
  return <div className={l.secret} aria-live="polite">
    {open ? <p><b>P.S.</b> {text}</p> :
      <button type="button" {...drag.events}
        onPointerUp={e=>{drag.events.onPointerUp(e); if(offset>20)setOpen(true);setOffset(0)}}
        onPointerCancel={()=>setOffset(0)}
        onClick={e=>{if(!e.detail||!drag.moved.current)setOpen(true)}}>
        <span style={{translate:offset+"px 0",rotate:offset+"deg"}}><Art name="felt-1" /></span>
        Peel for a P.S.
      </button>}
  </div>;
}

function Print({style,photo,change}:{style:Stationery;photo:GiftImage;change?:Update}) {
  const [back,flip]=useState(false);
  const viewer=useRef<HTMLDialogElement>(null);
  const [ghost,place]=useState<Stationery["photo"]>();
  const point=ghost??style.photo;
  const drag=useDrag(button=>{
    const track=button.parentElement!;
    const width=track.clientWidth-button.offsetWidth;
    const height=track.clientHeight-button.offsetHeight;
    return (dx,dy)=>place({...point,x:limit(point.x+dx*100/width),y:limit(point.y+dy*100/height)});
  });
  function limit(v:number){return Math.max(0,Math.min(100,Math.round(v)))}
  const caption=style.caption.trim();
  return <>
    <div className={l.track}>
      <button type="button" aria-label={caption?(back?"Show photo":"Flip photo"):"Enlarge photo"}
        className={l.print} data-edit={!!change} data-clip={point.clip} data-back={back && !!caption}
        style={{left:point.x+"%",top:point.y+"%",translate:-point.x+"% "+(-point.y)+"%",rotate:point.angle+"deg"}}
        {...(change?drag.events:{})}
        onPointerUp={e=>{if(change){drag.events.onPointerUp(e);if(ghost)change({...style,photo:ghost});place(undefined)}}}
        onPointerCancel={()=>place(undefined)}
        onKeyDown={e=>change && arrows(e,(dx,dy)=>change({...style,photo:{...point,x:limit(point.x+dx*8),y:limit(point.y+dy*12)}}))}
        onClick={e=>{
          if(change && e.detail && drag.moved.current)return;
          if(caption)flip(!back);else viewer.current?.showModal();
        }}>
        <span className={l.front}><Image src={photo.src} alt={photo.alt} width={350} height={350} unoptimized draggable={false}/></span>
        <span className={l.reverse}>{caption}</span>
      </button>
    </div>
    <div className="sr-only" aria-live="polite">{back?caption:""}</div>
    <div className={l.printLinks}>
      {caption && <button type="button" onClick={()=>flip(!back)}>{back?"Flip back":"Flip to read"}</button>}
      <button type="button" onClick={()=>viewer.current?.showModal()}>View full photo</button>
    </div>
    <dialog className={s.photoViewer} aria-label="Full gift photo" ref={viewer}
      onClick={e=>{if(e.target===viewer.current)viewer.current.close()}}>
      <Image src={photo.src} alt={photo.alt} width={1200} height={1200} unoptimized />
      <button type="button" className={s.close} aria-label="Close photo" onClick={()=>viewer.current?.close()}>×</button>
    </dialog>
  </>;
}

export function Letter({gift,style,change,photo}:Props) {
  const [active,select]=useState<number|null>(null);
  const chosen=active===null?undefined:style.stickers[active];
  return <div className={l.letter}>
    <div className={l.sheet} data-paper={style.paper} data-script={style.script}>
      <div className={l.flourish} aria-hidden="true">✦</div>
      <div className={l.greeting}>Merry Christmas{gift.recipient?", "+gift.recipient:""}!</div>
      <div className={l.lines} data-empty={!gift.message}>{gift.message||"Your letter will appear here…"}</div>
      <div className={l.sign}>With love, {gift.sender||"…"}</div>
      {photo && <Print style={style} change={change} photo={photo} />}
      {style.ps.trim() && <Secret text={style.ps.trim()} />}
      {style.stickers.map((item,i)=><Patch key={i} item={item} selected={i===active}
        select={()=>select(active===i?null:i)} move={change?p=>change({...style,stickers:style.stickers.map((old,j)=>j===i?p:old)}):undefined} />)}
    </div>
    {change && <>
      {chosen && <button type="button" className={s.textLink} onClick={()=>{
        change({...style,stickers:style.stickers.filter((_,i)=>i!==active)}); select(null);
      }}>Remove {stickers[chosen.type].toLowerCase()} sticker</button>}
      <details className={l.tray}>
        <summary>Felt stickers <span>{style.stickers.length} / {stickerLimit}</span></summary>
        <div>{stickers.map((name,type)=><button type="button" key={name} disabled={style.stickers.length>=stickerLimit}
          aria-label={"Add "+name.toLowerCase()+" sticker"} onClick={()=>{
            change({...style,stickers:addSticker(style.stickers,type)});select(style.stickers.length);
          }}><Art name={"felt-"+type}/></button>)}</div>
        <small>Drag along the edges or use arrow keys. Tap to select.</small>
      </details>
      {photo && <div className={l.photoTools}>
        <span>Drag to move</span>
        <button type="button" onClick={()=>change({...style,photo:{...style.photo,angle:style.photo.angle>=8?-8:style.photo.angle+4}})}>Rotate</button>
        <button type="button" onClick={()=>change({...style,photo:{...style.photo,clip:!style.photo.clip}})}>{style.photo.clip?"Use tape":"Use clip"}</button>
      </div>}
    </>}
  </div>;
}

export function LetterOptions({style,change}:{style:Stationery;change:Update}) {
  return <div className={l.options}>
    <div role="group" aria-label="Paper"><strong>Paper</strong>
      {papers.map((name,i)=><button type="button" key={name} aria-label={name+" paper"} data-paper={i}
        aria-pressed={i===style.paper} onClick={()=>change({...style,paper:i})}>
        <span aria-hidden="true">{i===style.paper?"✓":""}</span>{name}
      </button>)}
    </div>
    <div role="group" aria-label="Handwriting"><strong>Writing</strong>
      {scripts.map((name,i)=><button key={name} type="button" data-script={i}
        aria-pressed={style.script===i} onClick={()=>change({...style,script:i})}>{name}</button>)}
    </div>
  </div>;
}

export function FoldLetter({gift,change,sealed,seal}:{gift:Present;change:(color:string)=>void;sealed:boolean;seal:()=>void}) {
  return <div className={l.fold} data-sealed={sealed}>
    <h1>{sealed?"Sealed with love":"Choose your seal"}</h1>
    <div className={l.mail}>
      <div className={l.folded} data-paper={gift.details.paper} data-script={gift.details.script} aria-hidden="true">
        Merry Christmas, {gift.recipient}!<br/>{gift.message}
      </div>
      <button type="button" aria-label="Press the seal" disabled={sealed} onClick={seal}>
        <Envelope seal={gift.details.seal}/>
      </button>
    </div>
    {!sealed && <>
      <Choice label="Seal" options={["Red","Gold","Pine"]} value={gift.details.seal} change={change}/>
      <button type="button" className={s.primary} onClick={seal}>Press to seal ♥</button>
    </>}
  </div>;
}
