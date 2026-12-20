"use client";

import { useRef, useState, type PointerEvent } from "react";
import { pieces, addPiece, maxPieces, starters, type Piece } from "./arrangement";
import { charms, FlowerMaker, PieceArt, Petal } from "./flower";
import type { FlowerDraft } from "./drafts";
import { Art } from "./scene";
import { PhotoDetail, type GiftImage } from "./photo";
import s from "./christmas.module.css";

type Props = {
  items: Piece[];
  onChange?: (items: Piece[]) => void;
};

const meanings=["You make Christmas brighter","Thank you for being here","I love you","I’ll always be here","Wishing you happiness","A little peace for you"];

function pieceWidth(piece: Piece) {
  return pieces[piece.type].size * (piece.size === 1 ? 0.8 : piece.size === 2 ? 1.2 : 1);
}

function positioned(piece:Piece,x:number,y:number):Piece {
  const margin=Math.ceil(pieceWidth(piece)/2);
  return {...piece,x:Math.round(Math.max(margin,Math.min(100-margin,x))),
    y:Math.round(Math.max(margin,Math.min(piece.type>=6?94:58,y)))};
}

export function Bouquet({items, onChange, ribbon, wrap, photo, tie, keepsakePetal,children}: Props & { children?:React.ReactNode; keepsakePetal?:boolean; tie?:boolean; ribbon?: string; wrap?: string; photo?: GiftImage }) {
  const board = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const start=useRef({x:0,y:0});
  const [drag, setDrag] = useState<Piece | null>(null);
  const current = active === null ? null : items[active];
  const [tied,setTied]=useState(false);
  const [pull,setPull]=useState(0);
  function update(index: number, next: Piece) {
    onChange?.(items.map((piece,i) => i === index ? next : piece));
  }
  function dragPiece(e: PointerEvent<HTMLButtonElement>, index: number) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !board.current) return;
    if (!drag && Math.hypot(e.clientX-start.current.x,e.clientY-start.current.y)<5)return;
    const rect = board.current.getBoundingClientRect();
    setDrag(positioned(items[index], 100*(e.clientX-rect.left)/rect.width, 100*(e.clientY-rect.top)/rect.height));
  }
  const displayed = items.map((item,i) => i === active && drag ? drag : item);
  return <>
    <div ref={board} className={s.board} aria-label="Christmas bouquet" onClick={e=>{
      if (!onChange || (e.target!==e.currentTarget && !(e.target instanceof SVGElement))) return;
      if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
        board.current?.animate([{rotate:"0deg"},{rotate:"-4deg"},{rotate:"3deg"},{rotate:"-1deg"},{rotate:"0deg"}],{duration:520});
      }
      setActive(null);
    }}>
      <svg className={s.stems} viewBox="0 0 100 100" aria-hidden="true">
        {displayed.map(({type,x,y},i) => type < 6 && <path key={i} d={`M${x} ${y} Q${(x+50)/2} 50 ${50+(i%5)-2} 89`} stroke="#475f2f" strokeWidth="1.25" fill="none"/>)}
      </svg>
      <div className={s.wrap} data-color={wrap} />
      {photo && <PhotoDetail photo={photo} style="polaroid" />}
      <div className={s.ribbon} data-color={ribbon} data-tie={tie} data-tied={tied}>
        {tie ? <button type="button" aria-label={tied?"Untie bow":"Tie bow"} onClick={()=>setTied(!tied)}
          onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={e=>{
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            const rect=e.currentTarget.getBoundingClientRect();
            setPull(Math.min(1,Math.abs((e.clientX-rect.left)/rect.width-.5)*2));
          }}
          onPointerCancel={()=>setPull(0)}
          onPointerUp={()=>setPull(0)}>
          <span style={{transform:"scaleX("+(1+pull*.45)+")"}}><Art name="felt-bow" /></span>
        </button>:<Art name="felt-bow" />}
        {keepsakePetal && !items.some(item=>item.petals) && <Petal color="0"/>}
      </div>
      {children}
      {displayed.map(({type,x,y}, i) => {
        const {art, label, layer} = pieces[type];
        const angle = type < 3 ? (x-50)*.45 : type >= 6 ? (i*83)%360 : (x-50)*1.5 + (i%3-1)*10;
        const piece=displayed[i];
        const width=pieceWidth(piece);
        const style = { top: y+"%", left: x+"%", width: width+"%", zIndex: piece.front?6:layer+1, transform: `translate(-50%,-50%) rotate(${angle+(piece.turn??0)*30}deg)` };
        return onChange ? (
          <button type="button" key={i} style={style} aria-label={(piece.petals?"Handmade flower":piece.charm?charms[piece.charm]:label) + " " + (i+1)} aria-pressed={active === i}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            onPointerDown={e => {
              if(!e.isPrimary)return;
              start.current={x:e.clientX,y:e.clientY};
              setActive(i);
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => dragPiece(e,i)}
            onPointerUp={() => {
              if (drag) update(i,drag);
              setDrag(null);
            }}
            onPointerCancel={() => setDrag(null)}
            onKeyDown={e => {
              if (e.key.startsWith("Arrow")) {
                e.preventDefault();
                update(i,positioned(items[i],x+(e.key === "ArrowRight" ? 2 : e.key === "ArrowLeft" ? -2 : 0),
                  y+(e.key === "ArrowDown" ? 2 : e.key === "ArrowUp" ? -2 : 0)));
              }
            }}>
            <PieceArt piece={piece} art={art} />
          </button>
        ) : <span key={i} style={style}><PieceArt piece={piece} art={art} /></span>;
      })}
    </div>
    {tie && <small>{tied?"Bow tied!":"Pull or tap the bow to tie it."}</small>}
    {onChange && current && active!==null && <div className={s.tools}>
      <button type="button" onClick={()=>update(active,{...current,turn:((current.turn??0)+1)%12})}>Rotate</button>
      <button type="button" onClick={()=>update(active,positioned({...current,size:((current.size??0)+1)%3},current.x,current.y))}>Size · {["M","S","L"][current.size??0]}</button>
      <button type="button" aria-pressed={!!current.front} onClick={()=>update(active,{...current,front:!current.front})}>In front</button>
    </div>}
    {onChange && current && !current.charm && meanings[current.type] && <p>“{meanings[current.type]}”</p>}
    {onChange && <div className={s.adjust}>
      <span>{items.length} / {maxPieces} pieces</span>
      <button type="button" disabled={!current} onClick={() => {
        onChange(items.filter((_,i) => i !== active));
        setActive(null);
      }}>Remove{current && " " + (current.petals?"flower":current.charm?charms[current.charm]:pieces[current.type].label).toLowerCase()}</button>
    </div>}
  </>;
}

export function Florist({items, onChange, flower, setFlower}: Required<Props> & {
  flower: FlowerDraft; setFlower: (flower:FlowerDraft)=>void;
}) {
  const [history, setHistory] = useState<Piece[][]>([]);
  function change(next: Piece[]) {
    setHistory([...history.slice(-49),items]);
    onChange(next);
  }
  const [tool,setTool]=useState<"flowers"|"make"|"extras">(flower.petals || flower.center ? "make" : "flowers");
  const [scatter,setScatter]=useState(false);
  const [trail,setTrail]=useState<Piece[]>([]);
  const [ghost,setGhost]=useState<Piece|null>(null);
  const holder=useRef<HTMLDivElement>(null);
  const source=useRef<{id:number;x:number;y:number;piece:Partial<Piece>}|null>(null);
  const moved=useRef(false);
  const full=items.length>=maxPieces;
  function add(piece:Partial<Piece>,point?:Piece) {
    if(full)return;
    const next=addPiece(items,piece.type??0);
    next[next.length-1]={...next[next.length-1],...piece,...point};
    change(next);
    setScatter(false);
  }
  function begin(e:PointerEvent<HTMLButtonElement>,piece:Partial<Piece>) {
    if(!e.isPrimary || e.button!==0)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    source.current={id:e.pointerId,x:e.clientX,y:e.clientY,piece};
    moved.current=false;
  }
  function drop(e:PointerEvent<HTMLDivElement>,end:boolean) {
    const from=source.current,rect=holder.current?.querySelector("."+s.board)?.getBoundingClientRect();
    if(!from || from.id!==e.pointerId || !rect)return;
    if(end)source.current=null;
    if(Math.hypot(e.clientX-from.x,e.clientY-from.y)>5)moved.current=true;
    if(!moved.current)return;
    const x=100*(e.clientX-rect.left)/rect.width,y=100*(e.clientY-rect.top)/rect.height;
    const inside=x>=0&&x<=100&&y>=0&&y<=100;
    const point=positioned({type:0,x,y,...from.piece},x,y);
    if(!end)setGhost(inside?point:null);
    else { setGhost(null); if(inside)add(from.piece,point); }
  }
  function sprinkle(e:PointerEvent<HTMLDivElement>) {
    if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
    const rect=e.currentTarget.getBoundingClientRect();
    const x=(e.clientX-rect.left)*100/rect.width,y=(e.clientY-rect.top)*100/rect.height;
    setTrail(old=>{
      const last=old.at(-1);
      if(old.length+items.length>=maxPieces || (last&&Math.hypot(last.x-x,last.y-y)<11))return old;
      return [...old,positioned({type:6+old.length%2,x,y},x,y)];
    });
  }
  return <div className={s.florist}>
    <div className={s.arrange}>
      <h1>Arrange your bouquet</h1>
      <p>{scatter?"Swipe across the bouquet to scatter petals.":"Tap or drag a piece. Select it to adjust."}</p>
      <div ref={holder} >
        <Bouquet items={ghost?[...items,ghost]:[...items,...trail]} onChange={change}>
        {scatter && <div className={s.canvas} onPointerDown={e=>{
          if(!e.isPrimary)return;
          e.currentTarget.setPointerCapture(e.pointerId); sprinkle(e);
        }} onPointerMove={sprinkle} onPointerCancel={()=>setTrail([])}
          onPointerUp={()=>{ if(trail.length)change([...items,...trail]);setTrail([]);setScatter(false); }} />}
        </Bouquet>
      </div>
    </div>
    <div className={s.supply} onPointerMove={e=>drop(e,false)} onPointerUp={e=>drop(e,true)} onPointerCancel={()=>{source.current=null;setGhost(null)}} onClickCapture={e=>{if(moved.current && e.detail){e.stopPropagation();moved.current=false}}} onPointerDownCapture={()=>{moved.current=false}}>
      <div className={s.presets}>
        {starters.map(({name, items}) => <button type="button" key={name} onClick={() => change(items)}>{name}</button>)}
      </div>
      <div className={s.tools}>
        {(["flowers","make","extras"] as const).map((id,i)=><button type="button" key={id} aria-pressed={tool===id} onClick={()=>{setTool(id);setScatter(false)}}>
          {["Stems","Make a flower","Extras"][i]}</button>)}
      </div>
      {tool==="make" ? <FlowerMaker flower={flower} change={setFlower} add={add} disabled={full} drag={begin}/> : tool==="extras" ? <>
        <div className={s.tray}>{charms.slice(1).map((label,i)=><button key={label} disabled={full} type="button"
          onPointerDown={e=>begin(e,{type:4,charm:i+1})} onClick={()=>add({type:4,charm:i+1})}>
          <Art name={"felt-"+[4,7,6,8][i]}/>{label}</button>)}</div>
        <div className={s.tools}><button type="button" disabled={full&&!scatter} aria-pressed={scatter} onClick={()=>setScatter(!scatter)}>
          {scatter?"Cancel scatter":"Scatter petals"}</button>
          <button type="button" disabled={full} onClick={()=>{
            let next=items;
            for(let i=0;i<4&&next.length<maxPieces;i++)next=addPiece(next,6+i%2);
            change(next);setScatter(false);
          }}>Sprinkle a few</button></div>
      </> : <div className={s.tray}>
        {pieces.map(({art, label},i) => <button key={art} type="button" disabled={items.length >= maxPieces} onPointerDown={e=>begin(e,{type:i})} onClick={()=>add({type:i})} aria-label={`Add ${label.toLowerCase()}`}>
          <Art name={"felt-"+art} />{label}
        </button>)}
      </div>}
      <div className={s.adjust}>
        <button type="button" disabled={!history.length} onClick={() => {
          onChange(history[history.length-1]);
          setHistory(history.slice(0,-1));
        }}>↶ Undo</button>
        <button type="button" disabled={!items.length} onClick={() => change([])}>Clear bouquet</button>
      </div>
    </div>
  </div>;
}
