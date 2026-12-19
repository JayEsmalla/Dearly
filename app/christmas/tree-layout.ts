import { unpack, type Piece } from "./arrangement";

// The first three positions are reserved for wishes, even when some are unused.
export const startingTree: Piece[] = [
  {type:0,x:50,y:40},{type:1,x:34,y:61},{type:2,x:66,y:63},
  {type:4,x:50,y:23},{type:6,x:30,y:45},{type:8,x:70,y:45},
  {type:1,x:18,y:73},{type:3,x:82,y:73},{type:7,x:50,y:76},
  {type:4,x:50,y:58},
];
export const treeLimit = 18;

export function treePosition(type: number, x: number, y: number): Piece {
  const row = Math.max(18,Math.min(82,Math.round(y)));
  const spread = Math.round(row * .51);
  return {type, x:Math.max(50-spread,Math.min(50+spread,Math.round(x))), y:row};
}

export function readTree(value: string) {
  const items = unpack(value, 8);
  if (items.length < 3 || items.length > treeLimit || items.some(({type,x,y},i) => {
    const point = treePosition(type,x,y);
    return (i < 3 && type > 3) || point.x !== x || point.y !== y;
  })) return null;
  return items;
}

export function freeSpot(items: Piece[], type: number) {
  let best = treePosition(type,50,50);
  let distance = -1;
  for (let y=24; y<=80; y+=4) {
    for (let x=12; x<=88; x+=4) {
      const spot = treePosition(type,x,y);
      const gap = Math.min(...items.map(p=>Math.hypot(p.x-spot.x,p.y-spot.y)));
      if (gap > distance) { best=spot; distance=gap; }
    }
  }
  return best;
}

// Give the larger photo ornament room without moving a sender's decorations.
export function photoSpot(items: Piece[], count: number) {
  let best = { x: 50, y: 55 };
  let clearance = -Infinity;
  for (let y = 32; y <= 82; y += 2) {
    const spread = Math.floor(y * .51) - 4;
    for (let x = 50 - spread; x <= 50 + spread; x += 2) {
      let gap = Infinity;
      items.forEach((item, i) => {
        if (i >= count && i < 3) return;
        const distance = Math.hypot(x - item.x, y - item.y);
        gap = Math.min(gap, distance - (i < 3 ? 14 : 6));
      });
      if (gap > clearance) {
        best = { x, y };
        clearance = gap;
      }
    }
  }
  return best;
}

// Move only unused positions so adding a wish never displaces a visible ornament.
export function reserveWishes(items: Piece[], count: number) {
  const next = items.slice();
  for (let i=count; i<3; i++) {
    const slot = next[i];
    const others = next.filter((_,j)=>j!==i);
    if (others.some(p=>Math.hypot(p.x-slot.x,p.y-slot.y)<15)) {
      next[i] = freeSpot(others,slot.type);
    }
  }
  return next;
}
