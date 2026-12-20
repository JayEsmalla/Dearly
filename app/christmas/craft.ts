import { treePosition } from "./tree-layout";

export const wishes = [
  { title:"A wish", prompt:"Next Christmas, I hope we…", icon:0 },
  { title:"A thank you", prompt:"Thank you for the time you…", icon:1 },
  { title:"A memory", prompt:"Remember when we…", icon:2 },
  { title:"A promise", prompt:"This year, I promise to…", icon:4 },
  { title:"A little comfort", prompt:"Whenever you miss home…", icon:7 },
];

export type Patch = { topic: number; tint: number; initials: string };
export type Craft = { patches: Patch[]; lights: string; snow: boolean };
export function newCraft(): Craft {
  return { patches:[0,1,2].map(topic=>({topic,tint:0,initials:""})), lights:"", snow:false };
}

export function readCraft(details: Record<string,string>) {
  if (!details.patches) return undefined;
  try {
    const items = JSON.parse(details.patches);
    if (!Array.isArray(items) || items.length !== 3 || !items.every(p =>
      Number.isInteger(p?.topic) && wishes[p.topic] && [0,1,2].includes(p.tint) &&
      typeof p.initials === "string" && p.initials.length <= 3)) return undefined;
    return { patches:items as Patch[], lights:details.lights || "", snow:details.snow === "1" };
  } catch { return undefined; }
}

export function readLights(code: string) {
  if (!/^(?:\d{4}){2,48}$/.test(code)) return [];
  return code.match(/.{4}/g)!.map(point=>treePosition(0, Number(point.slice(0,2)),Number(point.slice(2))));
}
