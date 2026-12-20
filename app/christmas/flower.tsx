import { type PointerEvent } from "react";
import { Art } from "./scene";
import type { FlowerDraft } from "./drafts";
import type { Piece } from "./arrangement";
import s from "./christmas.module.css";

const colors=["Berry","Ivory","Pink","Gold"];
const centers=["Honey","Rose","Pine"];
export const charms=["Holly","Bow","Gingerbread","Snowman","Reindeer"];

export function Petal({color}:{color:string}) {
  return <span className={s.petal} data-color={color}><Art name={color==="1"?"felt-white-petal":"felt-red-petal"} /></span>;
}

export function Flower({petals,center=0}:{petals:string;center?:number}) {
  return <span className={s.flower} data-center={center}>
    {Array.from({length:6},(_,i)=><span key={i} className={s.leaf} style={{rotate:i*60+"deg"}}>
      {petals[i] && <Petal color={petals[i]} />}
    </span>)}
  </span>;
}

export function FlowerMaker({add,disabled,drag,flower,change}:{
  flower:FlowerDraft; change:(flower:FlowerDraft)=>void; add:(p:Partial<Piece>)=>void; disabled:boolean;
  drag:(e:PointerEvent<HTMLButtonElement>, p:Partial<Piece>)=>void}) {
  const {petals,center}=flower;
  function setPetals(next:string) { change({...flower,petals:next}); }
  const bloom={type:0,petals,center};
  return <div className={s.maker}>
    <button type="button" disabled={disabled || petals.length!==6} aria-label="Add handmade flower"
      onPointerDown={e=>drag(e,bloom)} onClick={()=>add(bloom)}>
      <Flower petals={petals} center={center}/>
    </button>
    <div>
      <p role="status">{petals.length===6?"Drag your flower into the bouquet":"Choose petals · "+petals.length+" / 6"}</p>
      <div className={s.tools}>
        {colors.map((name,i)=><button type="button" key={name} aria-label={"Add "+name+" petal"} disabled={petals.length===6}
          onClick={()=>setPetals(petals+i)}><Petal color={String(i)}/>{name}</button>)}
      </div>
      <div className={s.tools}>
        <button type="button" onClick={()=>change({...flower,center:(center+1)%3})}>Center · {centers[center]}</button>
        {petals.length<6 && <button type="button" onClick={()=>setPetals(petals.padEnd(6,petals.at(-1)??"0"))}>Fill</button>}
        {petals && <button type="button" onClick={()=>setPetals(petals.slice(0,-1))}>Undo petal</button>}
      </div>
      {petals.length===6 && <div className={s.tools}>
        <button type="button" disabled={disabled} onClick={()=>add(bloom)}>Add flower</button>
        <button type="button" onClick={()=>setPetals("")}>Start over</button>
      </div>}
    </div>
  </div>;
}

export function PieceArt({piece,art}:{piece:Piece;art:string}) {
  if (piece.petals) return <Flower petals={piece.petals} center={piece.center}/>;
  if (piece.charm) return <Art name={"felt-"+[5,4,7,6,8][piece.charm]}/>;
  return <Art name={"felt-"+art}/>;
}
