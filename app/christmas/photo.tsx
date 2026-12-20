import { Busy } from "./busy";
import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import { centered, framePosition, panPhoto, type Crop, type PhotoLayout, type Point } from "./photo-layout";
import { acceptedImageMimes } from "@/lib/gifts/media-config";
import { preparePhoto } from "@/lib/gifts/prepare-photo";
import s from "./christmas.module.css";

export type GiftAttachment = { file: File; url: string };
export type GiftImage = {
  src: string; alt: string;
  layout?: PhotoLayout;
  edit?: { move: (point: Point) => void; adjust: () => void };
};

export function useDrag(start: (button: HTMLButtonElement) => (dx: number, dy: number) => void) {
  const drag = useRef<{ id: number; x: number; y: number; move: ReturnType<typeof start> } | null>(null);
  const moved = useRef(false);
  function update(e: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.id !== e.pointerId) return;
    const dx = e.clientX - current.x, dy = e.clientY - current.y;
    if (!moved.current && Math.hypot(dx, dy) < 4) return;
    moved.current = true;
    current.move(dx, dy);
  }
  return {
    moved,
    events: {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (!e.isPrimary || e.button !== 0) return;
        moved.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, move: start(e.currentTarget) };
      },
      onPointerMove: update,
      onPointerUp(e: PointerEvent<HTMLButtonElement>) {
        if (drag.current?.id !== e.pointerId) return;
        update(e);
        drag.current = null;
      },
      onLostPointerCapture(e: PointerEvent<HTMLButtonElement>) {
        if (drag.current?.id === e.pointerId) drag.current = null;
      },
    },
  };
}

export function arrows(e: KeyboardEvent<HTMLButtonElement>, move: (dx: number, dy: number) => void) {
  if (!e.key.startsWith("Arrow")) return;
  e.preventDefault();
  move(Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft"),
    Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp"));
}

function FramedImage({ photo, crop }: { photo: GiftImage; crop: Crop }) {
  const anchor = crop.x + "% " + crop.y + "%";
  return <span className={s.cropWindow}>
    <Image src={photo.src} alt={photo.alt} width={420} height={420} unoptimized draggable={false}
      style={{ objectPosition: anchor, transformOrigin: anchor, transform: "scale(" + crop.zoom + ")" }} />
  </span>;
}

export function AdjustPhoto({ photo, round, close }: {
  photo: GiftImage; round: boolean; close: (crop?: Crop) => void;
}) {
  const [crop, setCrop] = useState(photo.layout?.crop ?? centered);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  function start(button: HTMLButtonElement) {
    const image = button.querySelector("img")!;
    const ratio = image.naturalWidth / image.naturalHeight;
    return (dx: number, dy: number) => {
      if (ratio > 0 && Number.isFinite(ratio)) setCrop(panPhoto(crop, dx, dy, button.clientWidth, ratio));
    };
  }
  const drag = useDrag(start);
  return <dialog ref={dialog} className={s.cropDialog} aria-label="Adjust photo" onCancel={() => close()}>
    <h2>Adjust photo</h2>
    <p>Zoom in, then drag to frame your photo.</p>
    <button type="button" className={s.pan} data-round={round} aria-label="Drag photo or use arrow keys"
      {...drag.events} onKeyDown={e => arrows(e, (dx, dy) => start(e.currentTarget)(dx * 6, dy * 6))}>
      <FramedImage photo={photo} crop={crop} />
    </button>
    <label>Zoom
      <input type="range" min="1" max="4" step="0.05" value={crop.zoom}
        onChange={e => setCrop({ ...crop, zoom: e.target.valueAsNumber })} />
    </label>
    <div>
      <button type="button" onClick={() => close()}>Cancel</button>
      <button type="button" onClick={() => setCrop(centered)}>Reset</button>
      <button type="button" className={s.primary} onClick={() => close(crop)}>Done</button>
    </div>
  </dialog>;
}

export function GiftPhotoFrame({ src, alt }: GiftImage) {
  return <figure className={s.photoFrame}>
    <Image src={src} alt={alt} width={480} height={360} unoptimized />
  </figure>;
}

export function PhotoDetail({ photo, style, position }: {
  photo: GiftImage;
  style: "ornament" | "polaroid" | "insert";
  position?: { x: number; y: number };
}) {
  const viewer = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const { edit, layout } = photo;
  const point = layout?.position ?? position ?? { x: 75, y: 72 };
  const round = style === "ornament";
  function move(dx: number, dy: number) {
    edit?.move(framePosition({ x: point.x + dx, y: point.y + dy }, round));
  }
  const drag = useDrag(() => {
    const board = frame.current!.parentElement!.getBoundingClientRect();
    return (dx, dy) => move(100 * dx / board.width, 100 * dy / board.height);
  });
  return <>
    <div ref={frame} className={s[style]} data-movable={!!edit}
      style={style === "insert" ? undefined : { left: point.x + "%", top: point.y + "%" }}>
      <button type="button" aria-label={edit ? "Move photo with arrow keys or tap to adjust" : "View full photo"}
        aria-haspopup="dialog" {...(edit ? drag.events : {})}
        onKeyDown={edit ? e => arrows(e, move) : undefined}
        onClick={e => {
          if (!edit) viewer.current?.showModal();
          else if (!e.detail || !drag.moved.current) edit.adjust();
        }}>
        {style === "insert" ? <Image src={photo.src} alt={photo.alt} width={420} height={420} unoptimized draggable={false} /> :
          <FramedImage photo={photo} crop={layout?.crop ?? centered} />}
      </button>
    </div>
    <dialog className={s.photoViewer} aria-label="Full gift photo" ref={viewer}
      onClick={event => { if (event.target === viewer.current) viewer.current.close(); }}>
      <Image src={photo.src} alt={photo.alt} width={1200} height={1200} unoptimized />
      <button className={s.close} type="button" aria-label="Close photo" onClick={() => viewer.current?.close()}>×</button>
    </dialog>
  </>;
}

export function PhotoPicker({ photo, change, preparing, setPreparing }: {
  photo: GiftAttachment | null;
  change: (photo: GiftAttachment | null) => void;
  preparing: boolean;
  setPreparing: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  async function select(source: File) {
    setError("");
    setPreparing(true);
    try {
      const file = await preparePhoto(source);
      change({ file, url: URL.createObjectURL(file) });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Couldn’t prepare this photo.");
    } finally {
      setPreparing(false);
    }
  }
  return <div className={s.photoPicker}>
    <input ref={input} hidden aria-label="Choose a gift photo" type="file"
      accept={Array.from(acceptedImageMimes).join(",")}
      onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void select(file);
      }} />
    {photo && <Image src={photo.url} alt="Selected gift photo" width={54} height={54} unoptimized
      onError={() => { change(null); setError("This photo couldn’t be opened. Choose another one."); }} />}
    <button type="button" disabled={preparing} aria-live="polite" onClick={() => input.current?.click()}>
      {preparing ? <Busy label="Preparing photo"/> : photo ? "Change photo" : "+ Add a photo"}
    </button>
    {photo ? <button type="button" disabled={preparing} onClick={() => { setError(""); change(null); }}>Remove</button> : <span>Optional</span>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
