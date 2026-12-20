export const papers = ["Vanilla", "Blush", "Snow", "Mint"] as const;
export const scripts = ["Sweet", "Elegant", "Playful"] as const;
export const stickers = ["Star", "Heart", "Snowflake", "Sparkle", "Bow", "Holly", "Santa", "Gingerbread", "Reindeer"];
export const stickerLimit = 8;
export type Spot = { x: number; y: number };
export type Sticker = Spot & { type: number };
export type Stationery = {
  paper: number;
  script: number;
  stickers: Sticker[];
  ps: string;
  caption: string;
  photo: Spot & { angle: number; clip: boolean };
};

export function freshLetter(): Stationery {
  return {
    paper: 0, script: 0, ps: "", caption: "",
    stickers: [{type:5,x:10,y:8},{type:0,x:90,y:92}],
    photo: {x:50,y:50,angle:-4,clip:false},
  };
}

const clamp = (n:number, min:number, max:number) => Math.max(min,Math.min(max,Math.round(n)));

// Leave the handwriting clear even when the letter reflows on a smaller screen.
export function marginSpot(x:number,y:number): Spot {
  const horizontal = Math.min(x,100-x) < Math.min(y,100-y);
  return horizontal
    ? {x:x<50?8:92,y:clamp(y,8,92)}
    : {x:clamp(x,8,92),y:y<50?8:92};
}

export function addSticker(items:Sticker[],type:number) {
  if (items.length >= stickerLimit) return items;
  const options = [8,92].flatMap(x=>[8,92,32,68,50].map(y=>({x,y})))
    .concat([8,92].flatMap(y=>[28,72].map(x=>({x,y}))));
  const free = options.find(p=>items.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>15));
  return [...items,{type,...(free ?? options[0])}];
}

export function letterDetails(style:Stationery, hasPhoto:boolean) {
  return {
    stationery:"1", paper:String(style.paper), script:String(style.script),
    stickers:style.stickers.map(p=>[p.type,p.x,p.y].join(",")).join(";"),
    ps:style.ps.trim(), caption:hasPhoto?style.caption.trim():"",
    print:hasPhoto?JSON.stringify(style.photo):"",
  };
}

export function readLetter(data:Record<string,string>):Stationery {
  const style=freshLetter();
  if (/^[0-3]$/.test(data.paper)) style.paper=Number(data.paper);
  if (/^[0-2]$/.test(data.script)) style.script=Number(data.script);
  style.ps=(data.ps??"").slice(0,100);
  style.caption=(data.caption??"").slice(0,60);
  style.stickers=(data.stickers??"").split(";").slice(0,stickerLimit).flatMap(code=>{
    if (!/^[0-8],\d{1,2},\d{1,2}$/.test(code)) return [];
    const [type,x,y]=code.split(",").map(Number);
    return [{type,...marginSpot(x,y)}];
  });
  if (data.print) {
    try {
      const p=JSON.parse(data.print);
      if ([p.x,p.y,p.angle].every(Number.isFinite)) {
        style.photo={x:clamp(p.x,0,100),y:clamp(p.y,0,100),angle:clamp(p.angle,-10,10),clip:p.clip===true};
      }
    } catch { /* Keep the centered photo if an old layout cannot be read. */ }
  }
  return style;
}
