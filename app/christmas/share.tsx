"use client";

import { Busy } from "./busy";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ShareEntry } from "./gifts";
import s from "./christmas.module.css";

export function Share({ entry }: { entry: ShareEntry }) {
  const [qr, setQr] = useState<string | null>("");
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState("");
  const link = useRef<HTMLInputElement>(null);
  const { shareUrl, recipientName } = entry;
  useEffect(() => {
    let active = true;
    import("qrcode").then(({default: QRCode}) => QRCode.toDataURL(shareUrl, {
      width: 900, margin: 4, errorCorrectionLevel: shareUrl.length > 1100 ? "L" : "M",
    })).then(data => {
      if (active) setQr(data);
    }).catch(() => {
      if (active) setQr(null);
    });
    return () => { active = false; };
  }, [shareUrl, attempt]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("Gift link copied!");
    } catch {
      link.current?.select();
      setStatus("Copy the selected link to share your gift.");
    }
  }

  return <div className={s.share}>
    <h1>Your gift is ready!</h1>
    <p>Share the link or QR code with {recipientName}.</p>
    <div className={s.qrSpace}>
      {qr === null ? <div role="alert">
        <p>QR code unavailable. Your link still works.</p>
        <button className={s.textLink} onClick={()=>{setQr("");retry(attempt+1)}}>Retry QR code</button>
      </div> : !qr ? <Busy label="Making your QR code"/> : <a download="dearly-christmas.png" href={qr}>
      <Image src={qr} unoptimized alt="Scan to open your gift" width={224} height={224} />
      Download QR code ↓
      </a>}
    </div>
    <input ref={link} aria-label="Gift link" value={shareUrl} readOnly onFocus={e => e.target.select()} />
    <div className={s.actions}>
      <a className={s.secondary} href={shareUrl} target="_blank" rel="noreferrer">Open gift ↗</a>
      <button className={s.primary} onClick={copy}>Copy link</button>
    </div>
    <p role="status">{status}</p>
    {["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && <small>Local preview only. Use a public site address to share across devices.</small>}
    <small>Keep a copy. Published links aren’t saved in this browser.</small>
    <Link href="/" className={s.textLink}>Make another gift</Link>
  </div>;
}
