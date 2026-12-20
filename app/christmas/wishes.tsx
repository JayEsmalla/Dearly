import { wishes, type Patch } from "./craft";
import { Art } from "./scene";
import s from "./christmas.module.css";

export function PatchArt({patch}:{patch:Patch}) {
  return <span className={s.patch} data-tint={patch.tint}>
    <Art name={"felt-"+wishes[patch.topic].icon} />
    {patch.initials && <b>{patch.initials}</b>}
  </span>;
}

export function WishNotes({patches, change, messages, write, active, pick}:{
  patches:Patch[]; change:(patch:Patch)=>void; messages:string[]; write:(notes:string[])=>void;
  active:number; pick:(i:number)=>void;
}) {
  const patch=patches[active], topic=wishes[patch.topic];
  const missing=messages.findIndex(note=>!note.trim());
  return <div className={s.notes}>
    <div className={s.noteTabs}>
      {messages.map((text,i)=><button type="button" key={i} aria-pressed={active===i}
        aria-label={"Edit ornament "+(i+1)+(text.trim()?"":" (empty)")} onClick={()=>pick(i)}>
        <PatchArt patch={patches[i]} />{text.trim()?"✓":i+1}
      </button>)}
      {messages.length<3 && <button type="button" onClick={()=>{ write([...messages,""]); pick(messages.length); }}>+ Add wish</button>}
    </div>
    <label>Ornament {active+1}
      <select value={patch.topic} onChange={e=>change({...patch,topic:Number(e.target.value)})}>
        {wishes.map((w,i)=><option key={i} value={i}>{w.title}</option>)}
      </select>
    </label>
    <label>{topic.title}<span>{messages[active].length} / 80</span>
      <textarea rows={3} maxLength={80} required placeholder={topic.prompt} value={messages[active]}
        onChange={e=>write(messages.map((v,i)=>active===i?e.target.value:v))}/>
    </label>
    <details>
      <summary>Customize ornament</summary>
      <div className={s.tools}>
        {["Original","Rose","Mint"].map((name,i)=><button key={i} type="button" aria-pressed={patch.tint===i}
          onClick={()=>change({...patch,tint:i})}>{name}</button>)}
        <label>Initials <input maxLength={3} value={patch.initials} placeholder="ABC"
          onChange={e=>change({...patch,initials:e.target.value.toUpperCase().slice(0,3)})}/></label>
      </div>
    </details>
    {missing>=0 && missing!==active && <button type="button" className={s.textLink} onClick={()=>pick(missing)}>Finish ornament {missing+1}</button>}
    {messages.length>1 && <button type="button" className={s.textLink} onClick={()=>{
      write(messages.slice(0,-1)); pick(Math.min(active,messages.length-2));
    }}>Remove last wish</button>}
  </div>;
}
