"use client";

import { useRef, useState, type PointerEvent } from "react";
import { pieces, addPiece, maxPieces, starters, type Piece } from "./arrangement";
import { Art } from "./scene";
import { PhotoDetail, type GiftImage } from "./photo";
import s from "./christmas.module.css";

type Props = {
  items: Piece[];
  onChange?: (items: Piece[]) => void;
};

export function Bouquet({items, onChange, ribbon, wrap, photo}: Props & { ribbon?: string; wrap?: string; photo?: GiftImage }) {
  const board = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const [drag, setDrag] = useState<Piece | null>(null);
  const current = active === null ? null : items[active];
  function move(index: number, x: number, y: number) {
    const piece = items[index];
    const margin = Math.ceil(pieces[piece.type].size / 2);
    return {
      type: piece.type,
      x: Math.round(Math.max(margin, Math.min(100 - margin, x))),
      y: Math.round(Math.max(margin, Math.min(piece.type >= 6 ? 94 : 58, y))),
    };
  }
  function update(index: number, next: Piece) {
    onChange?.(items.map((piece,i) => i === index ? next : piece));
  }
  function dragPiece(e: PointerEvent<HTMLButtonElement>, index: number) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !board.current) return;
    const rect = board.current.getBoundingClientRect();
    setDrag(move(index, 100*(e.clientX-rect.left)/rect.width, 100*(e.clientY-rect.top)/rect.height));
  }
  const displayed = items.map((item,i) => i === active && drag ? drag : item);
  return <>
    <div ref={board} className={s.board} aria-label="Christmas bouquet">
      <svg className={s.stems} viewBox="0 0 100 100" aria-hidden="true">
        {displayed.map(({type,x,y},i) => type < 6 && <path key={i} d={`M${x} ${y} Q${(x+50)/2} 50 ${50+(i%5)-2} 89`} stroke="#475f2f" strokeWidth="1.25" fill="none"/>)}
      </svg>
      <div className={s.wrap} data-color={wrap} />
      {photo && <PhotoDetail photo={photo} style="polaroid" />}
      <div className={s.ribbon} data-color={ribbon}><Art name="felt-bow" /></div>
      {displayed.map(({type,x,y}, i) => {
        const {art, label, size, layer} = pieces[type];
        const angle = type < 3 ? (x-50)*.45 : type >= 6 ? (i*83)%360 : (x-50)*1.5 + (i%3-1)*10;
        const style = { top: y+"%", left: x+"%", width: size+"%", zIndex: layer+1, transform: `translate(-50%,-50%) rotate(${angle}deg)` };
        return onChange ? (
          <button type="button" key={i} style={style} aria-label={label + " " + (i+1)} aria-pressed={active === i}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            onPointerDown={e => {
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
                update(i,move(i,x+(e.key === "ArrowRight" ? 2 : e.key === "ArrowLeft" ? -2 : 0),
                  y+(e.key === "ArrowDown" ? 2 : e.key === "ArrowUp" ? -2 : 0)));
              }
            }}>
            <Art name={"felt-"+art} />
          </button>
        ) : <span key={i} style={style}><Art name={"felt-"+art} alt={label} /></span>;
      })}
    </div>
    {onChange && <div className={s.adjust}>
      <span>{items.length} / {maxPieces} pieces</span>
      <button type="button" disabled={!current} onClick={() => {
        onChange(items.filter((_,i) => i !== active));
        setActive(null);
      }}>Remove{current && " " + pieces[current.type].label.toLowerCase()}</button>
    </div>}
  </>;
}

export function Florist({items, onChange}: Required<Props>) {
  const [history, setHistory] = useState<Piece[][]>([]);
  function change(next: Piece[]) {
    setHistory([...history.slice(-49),items]);
    onChange(next);
  }
  return <div className={s.florist}>
    <div className={s.arrange}>
      <h1>Arrange your bouquet</h1>
      <p>Add a piece, then drag it or use the arrow keys.</p>
      <Bouquet items={items} onChange={change} />
    </div>
    <div className={s.supply}>
      <div className={s.presets}>
        {starters.map(({name, items}) => <button type="button" key={name} onClick={() => change(items)}>{name}</button>)}
      </div>
      <div className={s.tray}>
        {pieces.map(({art, label},i) => <button key={art} type="button" disabled={items.length >= maxPieces} onClick={() => change(addPiece(items,i))} aria-label={`Add ${label.toLowerCase()}`}>
          <Art name={"felt-"+art} />{label}
        </button>)}
      </div>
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
