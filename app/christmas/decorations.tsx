import { useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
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
  items: Piece[];
  change: (next:Piece[]) => void;
  undo: () => void;
  canUndo: boolean;
};

export function Tree({ styles, layout, count, active, onPick, editor, lit = true, photo }: {
  photo?: GiftImage;
  styles: string; layout?: string; count: number; active?: number; onPick?: (i: number) => void; editor?: Editor; lit?: boolean;
}) {
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{id:number; x:number; y:number; moved:boolean; index:number; type:number} | null>(null);
  const suppressClick = useRef(false);
  const [ghost,setGhost] = useState<{index:number; point:Piece} | null>(null);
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
        else if (index<3) place(index,{...items[index],type:(type+1)%4});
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
    <div ref={board} className={s.tree} data-editor={!!editor} data-felt={!!(editor || saved)}>
      <Art name={saved || editor ? "evergreen" : "tree"} alt="Christmas tree" />
      {photo && <PhotoDetail photo={photo} style="ornament" position={photoSpot(items, count)} />}
      {lit && lights.map(([x,y],i) => <i key={i} style={{left:x+"%",top:y+"%",animationDelay:i*25+"ms"}} />)}
      {visible.map(({type,x,y},i)=>{
        if(i>=count && i<3) return null;
        const wish=i<3;
        const style={left:x+"%",top:y+"%",zIndex:ghost?.index===i?5:wish?3:1};
        const className=wish?s.bauble:s.tiny;
        if(!wish && (!editor || i===items.length)) return <span key={i} className={className} style={style} data-style={type} aria-hidden="true">{decoration(type)}</span>;
        return <button type="button" key={i} className={className} style={style} data-style={type}
          aria-label={(editor ? wish ? "Change wish ornament " : "Remove "+labels[type]+" " : "Open wish ")+(i+1)}
          aria-pressed={editor || !wish ? undefined : active===i}
          data-moving={ghost?.index===i} onClick={()=>onPick?.(i)} {...handlers(i,type)}>
          {editor || saved ? decoration(type) : ornaments[type]}
        </button>;
      })}
    </div>
    {editor && <>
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

export function Envelope({seal}: {seal?: string}) {
  const patch = sealPatch(seal);
  return <div className={s.envelope} aria-hidden="true">
    <Art name="felt-envelope" />
    <span key={patch}><Art name={patch} /></span>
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
