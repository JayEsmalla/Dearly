// Indices are stored in shared gifts. Append new pieces without reordering.
export const pieces = [
  { art: "poinsettia", label: "Poinsettia", size: 34, layer: 2 },
  { art: "hellebore", label: "Winter rose", size: 25, layer: 2 },
  { art: "rose", label: "Red rose", size: 29, layer: 2 },
  { art: "fir", label: "Fir", size: 37, layer: 0 },
  { art: "holly", label: "Holly", size: 23, layer: 3 },
  { art: "eucalyptus", label: "Eucalyptus", size: 36, layer: 0 },
  { art: "red-petal", label: "Red petal", size: 12, layer: 4 },
  { art: "white-petal", label: "Ivory petal", size: 12, layer: 4 },
] as const;
export type Piece = { type: number; x: number; y: number };
export const maxPieces = 32;

const foliage = [[24,35],[74,32],[44,19],[52,36],[34,27],[63,21],[17,46],[81,43]];
const flowers = [[49,35],[29,44],[68,44],[62,23],[35,24],[48,52],[19,32],[80,31],[50,15]];
const berries = [[65,55],[31,31],[74,28],[39,54],[19,42],[56,17]];
const petals = [[86,55],[14,61],[23,71],[83,74],[9,44],[90,30],[77,84],[20,86],[39,40],[59,47]];
export function addPiece(items: Piece[], type: number) {
  const layer = pieces[type].layer;
  const positions = layer === 4 ? petals : layer === 3 ? berries : layer === 0 ? foliage : flowers;
  // Use the most open spot once all of the suggested positions are occupied.
  const sameLayer = items.filter(item => pieces[item.type].layer === layer);
  const space = ([x,y]: number[]) => Math.min(...sameLayer.map(p => Math.hypot(x-p.x, y-p.y)));
  const free = positions.find(point => space(point) > 7);
  let [x,y] = free ?? [50,35];
  if (!free) {
    const edge = layer === 4 ? 10 : 19;
    for (let row = edge; row <= (layer === 4 ? 90 : 58); row += 5) {
      for (let col = edge; col <= 100-edge; col += 5) {
        if (space([col,row]) > space([x,y])) [x,y] = [col,row];
      }
    }
  }
  return [...items, { type, x, y }];
}

export const starters = [
  { name: "Classic", types: [3,3,3,5,5,3,0,1,0,1,4,4] },
  { name: "Snowfall", types: [5,5,3,5,3,5,1,1,1,1,1,4,7,7] },
  { name: "Roses", types: [3,3,5,5,3,3,2,2,2,2,2,4,4,6,6] },
].map(({name,types}) => ({name, items: types.reduce<Piece[]>(addPiece, [])}));

// Five digits per piece keep the entire arrangement inside a 240-character detail.
export function pack(items: Piece[]) {
  return items.map(({type, x, y}) => type + String(x).padStart(2,"0") + String(y).padStart(2,"0")).join("");
}

export function unpack(value: string, maxType = pieces.length - 1): Piece[] {
  if (!/^(?:\d{5}){1,32}$/.test(value) || value.match(/.{5}/g)!.some(entry => Number(entry[0]) > maxType)) return [];
  return value.match(/.{5}/g)!.map(entry => ({
    type: Number(entry[0]), x: Number(entry.slice(1,3)), y: Number(entry.slice(3)),
  }));
}
