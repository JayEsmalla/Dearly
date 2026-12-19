"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { HistoryEntry } from "./gifts";
import s from "./christmas.module.css";

export function Share({ entry, onDone }: { entry: HistoryEntry; onDone?: () => void }) {
  const [qr, setQr] = useState("");
  const [status, setStatus] = useState("");
  const link = useRef<HTMLInputElement>(null);
  const { shareUrl, managementUrl, recipientName } = entry;
  useEffect(() => {
    let active = true;
    import("qrcode").then(({default: QRCode}) => QRCode.toDataURL(shareUrl, {
      width: 900, margin: 4, errorCorrectionLevel: shareUrl.length > 1100 ? "L" : "M",
    })).then(data => {
      if (active) setQr(data);
    }).catch(() => {
      if (active) setStatus("QR code unavailable. You can still share the link.");
    });
    return () => { active = false; };
  }, [shareUrl]);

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
    {qr && <a download="dearly-christmas.png" href={qr}>
      <Image src={qr} unoptimized alt="Scan to open your gift" width={224} height={224} />
      Download QR code ↓
    </a>}
    <input ref={link} aria-label="Gift link" value={shareUrl} readOnly onFocus={e => e.target.select()} />
    <div className={s.actions}>
      <a className={s.secondary} href={shareUrl} target="_blank" rel="noreferrer">Open gift ↗</a>
      <button className={s.primary} onClick={copy}>Copy link</button>
    </div>
    <p role="status">{status}</p>
    {["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && <small>Local preview only. Use a public site address to share across devices.</small>}
    {managementUrl ? <a href={managementUrl} className={s.textLink}>Manage privately</a> : <small>This link contains the gift. Anyone with it can read it. It can’t be edited or disabled.</small>}
    {onDone ? <button className={s.textLink} onClick={onDone}>Back to my gifts</button> :
      <Link href="/" className={s.textLink}>Make another gift</Link>}
  </div>;
}
