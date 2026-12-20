import { useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import { readLights, type Craft } from "./craft";
import { PatchArt } from "./wishes";
import { Art } from "./scene";
import type { Piece } from "./arrangement";
import { freeSpot, photoSpot, readTree, startingTree, treeLimit, treePosition } from "./tree-layout";
import { PhotoDetail, type GiftImage } from "./photo";
import s from "./christmas.module.css";

const ornaments = ["★", "♥", "❄", "✦"];
const labels = ["star", "heart", "snowflake", "sparkle", "bow", "holly", "snowman", "gingerbread", "reindeer"];
const lights = [[50,8],[38,27],[62,25],[49,31],[27,43],[70,42],[41,50],[57,50],[20,57],[77,56],[25,66],[50,70],[73,67],[13,74],[85,74],[35,80],[63,81]];

function decoration(type:number) {
  return <Art key={type} name={"felt-"+type} />;
}

type Editor = {
  finish: (craft: Craft) => void;
  items: Piece[];
  change: (next:Piece[]) => void;
  undo: () => void;
  canUndo: boolean;
};

export function Tree({ styles, layout, count, active, onPick, editor, lit = true, photo, craft, seen, stitched }: {
  craft?: Craft; seen?: number[]; stitched?: boolean[];
  photo?: GiftImage;
  styles: string; layout?: string; count: number; active?: number; onPick?: (i: number) => void; editor?: Editor; lit?: boolean;
}) {
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{id:number; x:number; y:number; moved:boolean; index:number; type:number} | null>(null);
  const suppressClick = useRef(false);
  const [ghost,setGhost] = useState<{index:number; point:Piece} | null>(null);
  const [star,setStar]=useState(false);
  const [drawing, setDrawing] = useState(false);
  const [stroke, trace] = useState("");
  const path = readLights(stroke || craft?.lights || "");
  const complete = lit && (!seen || seen.length === count);
  const bulbs = path.length ? path.map(p=>[p.x,p.y]) : lights.slice(1);
  function draw(e:PointerEvent<HTMLDivElement>, start=false) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect=e.currentTarget.getBoundingClientRect();
    const {x,y}=treePosition(0,100*(e.clientX-rect.left)/rect.width,100*(e.clientY-rect.top)/rect.height);
    trace(previous=>{
      const old=start?"":previous;
      if (old.length>=192 || (old && Math.hypot(x-Number(old.slice(-4,-2)),y-Number(old.slice(-2)))<6)) return old;
      return old+String(x).padStart(2,"0")+String(y);
    });
  }
  const saved = layout && readTree(layout);
  const items = editor?.items ?? (saved || startingTree.slice(0,3).map((p,i)=>({...p,type:Number(styles?.[i] ?? i)})));

  function place(index:number, point:Piece) {
    if (!editor) return;
    if (items.some((p,i)=>i!==index && (i<count || i>=3) && Math.hypot(p.x-point.x,p.y-point.y)<(i<3 && index<3 ? 15 : 7))) return;
    const next = items.slice();
    next[index] = point;
    editor.change(next);
  }

  function handlers(index:number,type:number) {
    if (!editor) return {};
    const adding = index===items.length;
    function position(e:PointerEvent<HTMLButtonElement>) {
      const rect=board.current!.getBoundingClientRect();
      return treePosition(type,100*(e.clientX-rect.left)/rect.width,100*(e.clientY-rect.top)/rect.height);
    }
    return {
      onPointerDown(e:PointerEvent<HTMLButtonElement>) {
        if (!e.isPrimary || e.button!==0) return;
        suppressClick.current=false;
        drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,index,type};
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove(e:PointerEvent<HTMLButtonElement>) {
        const d=drag.current;
        if (!d || d.id!==e.pointerId || (!d.moved && Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)) return;
        d.moved=true;
        setGhost({index,point:position(e)});
      },
      onPointerUp(e:PointerEvent<HTMLButtonElement>) {
        const d=drag.current;
        if (!d || d.id!==e.pointerId) return;
        drag.current=null;
        setGhost(null);
        suppressClick.current=d.moved;
        const rect=board.current!.getBoundingClientRect();
        if (d.moved && (!adding || (e.clientY>=rect.top && e.clientY<=rect.bottom && e.clientX>=rect.left && e.clientX<=rect.right))) place(index,position(e));
      },
      onPointerCancel() { drag.current=null; setGhost(null); },
      onClick(e:React.MouseEvent) {
        if (suppressClick.current && e.detail) return;
        if (adding) place(index,freeSpot(items,type));
        else if (index<3) onPick?.(index);
        else editor?.change(items.filter((_,i)=>i!==index));
      },
      onKeyDown(e:KeyboardEvent) {
        if (adding || !e.key.startsWith("Arrow")) return;
        e.preventDefault();
        const {x,y}=items[index];
        place(index,treePosition(type,x+(e.key==="ArrowRight"?2:e.key==="ArrowLeft"?-2:0),y+(e.key==="ArrowDown"?2:e.key==="ArrowUp"?-2:0)));
      }
    };
  }

  const visible=items.slice();
  if (ghost) visible[ghost.index]=ghost.point;
  return <>
    <div ref={board} className={s.tree} data-star={star}
      onClick={e=>{
        if(editor && craft && e.target===e.currentTarget) editor.finish({...craft,snow:!craft.snow});
      }} data-editor={!!editor} data-felt={!!(editor || saved)}>
      <Art name={saved || editor ? "evergreen" : "tree"} alt="Christmas tree" />
      {photo && <PhotoDetail photo={photo} style="ornament" position={photoSpot(items, count)} />}
      {path.length>0 && <svg className={s.wire} viewBox="0 0 100 100" aria-hidden="true">
        <polyline points={path.map(p=>p.x+","+p.y).join(" ")} fill="none" stroke="#d9ae65" strokeWidth=".7"/>
      </svg>}
      {editor && <button className={s.star} type="button" aria-label="Light the star" onClick={()=>setStar(!star)} aria-pressed={star}>
        {star && <Art name="felt-0" />}
      </button>}
      {complete && <i className={s.topLight} style={{left:"50%",top:"8%"}} />}
      {lit && bulbs.map(([x,y],i) => (!seen || seen.includes(Math.floor(i*count/bulbs.length))) &&
        <i key={i} style={{left:x+"%",top:y+"%",animationDelay:(i%12)*25+"ms"}} />)}
      {(craft?.snow || (seen && complete)) && <div className={s.flurry} aria-hidden="true">
        {Array.from({length:26},(_,i)=><span key={i} style={{left:(i*37%98)+"%",top:(i*17%97)+"%",animationDelay:-(i%9)*.4+"s"}}>✻</span>)}
      </div>}
      {drawing && <div className={s.canvas} onPointerDown={e=>{
        if (!e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId); draw(e,true);
      }} onPointerMove={e=>draw(e)} onPointerCancel={()=>trace("")}
        onPointerUp={()=>{ if (stroke.length>=8 && craft) {editor?.finish({...craft,lights:stroke});setDrawing(false)} trace(""); }} />}
      {visible.map(({type,x,y},i)=>{
        if(i>=count && i<3) return null;
        const wish=i<3;
        const style={left:x+"%",top:y+"%",zIndex:ghost?.index===i?5:wish?3:1};
        const className=wish?s.bauble:s.tiny;
        if(!wish && (!editor || i===items.length)) return <span key={i} className={className} style={style} data-style={type} aria-hidden="true">{decoration(type)}</span>;
        return <button type="button" key={i} className={className} style={style} data-style={type}
          aria-label={(editor ? wish ? "Write on ornament " : "Remove "+labels[type]+" " : "Open wish ")+(i+1)}
          aria-pressed={wish ? active===i : undefined}
          data-stitched={wish && (stitched?.[i] || seen?.includes(i))}
          data-moving={ghost?.index===i} onClick={()=>onPick?.(i)} {...handlers(i,type)}>
          {wish && craft ? <PatchArt patch={craft.patches[i]} /> : editor || saved ? decoration(type) : ornaments[type]}
        </button>;
      })}
    </div>
    {editor && <>
      {craft && <div className={s.tools}>
        <button type="button" aria-pressed={drawing} onClick={()=>{trace("");setDrawing(!drawing)}}>{drawing?"Cancel drawing":"Draw lights"}</button>
        {craft.lights && <button type="button" onClick={()=>editor.finish({...craft,lights:""})}>Reset lights</button>}
        <button type="button" aria-pressed={craft.snow} onClick={()=>editor.finish({...craft,snow:!craft.snow})}>{craft.snow?"Stop snow":"Let it snow"}</button>
      </div>}
      {drawing && <p role="status">Trace a string of lights across the branches.</p>}
      <div className={s.palette} role="group" aria-label="Add decorations">
        {labels.map((label,type)=><button type="button" key={label} aria-label={"Add "+label} disabled={items.length>=treeLimit}
          {...handlers(items.length,type)}><span className={s.tiny} data-style={type}>{decoration(type)}</span></button>)}
      </div>
      <div className={s.adjust}>
        <button type="button" disabled={!editor.canUndo} onClick={editor.undo}>↶ Undo</button>
        <small role="status">{items.length-3} / {treeLimit-3} decorations</small>
        <button type="button" disabled={items.length===3} onClick={()=>editor.change(items.slice(0,3))}>Clear</button>
      </div>
    </>}
  </>;
}

function sealPatch(seal?: string) {
  return seal === "Red" ? "felt-1" : seal === "Pine" ? "felt-5" : "felt-0";
}

export function Envelope({seal,open}: {seal?: string;open?:()=>void}) {
  const patch = sealPatch(seal);
  const start=useRef<{x:number;y:number} | null>(null);
  const [shift,setShift]=useState({x:0,y:0});
  return <div className={s.envelope} aria-hidden="true" data-peel={!!open}>
    <Art name="felt-envelope" />
    <span key={patch} style={{left:"calc(50% + "+shift.x+"px)",top:"calc(56% + "+shift.y+"px)"}}
      onPointerDown={e=>{
        if(!open || !e.isPrimary || e.button!==0)return;
        start.current={x:e.clientX,y:e.clientY};
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e=>{
        if(!start.current || !e.currentTarget.hasPointerCapture(e.pointerId))return;
        const x=e.clientX-start.current.x, y=e.clientY-start.current.y;
        setShift({x,y});
        if(Math.hypot(x,y)>42) {start.current=null;open?.()}
      }}
      onLostPointerCapture={()=>{if(start.current){start.current=null;setShift({x:0,y:0})}}}>
      <Art name={patch}/>
    </span>
  </div>;
}

export function Choice({label, options, value, change}: {
  label: string; options: string[]; value: string; change: (value:string)=>void;
}) {
  return <div className={s.choices} role="group" aria-label={label}>
    <strong>{label}</strong>
    {options.map(option => <button type="button" key={option} aria-pressed={option===value} onClick={()=>change(option)}>
      {label === "Seal" && <Art name={sealPatch(option)} />}
      {option}
    </button>)}
  </div>;
}
