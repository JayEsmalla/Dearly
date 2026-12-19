"use client";

import Link from "next/link";
import { useState, useRef } from "react";
import { recentGifts, type HistoryEntry } from "./gifts";
import { Share } from "./share";
import s from "./christmas.module.css";

export function Menu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [gifts, setGifts] = useState<HistoryEntry[] | null>(null);
  const [selected, setSelected] = useState<HistoryEntry | null>(null);
  function show(history: boolean) {
    setSelected(null);
    setGifts(history ? recentGifts() : null);
    dialog.current?.showModal();
  }
  return (
    <nav className={s.menu}>
      <button onClick={() => show(false)}>How it works</button>
      <button onClick={() => show(true)}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.65" strokeLinejoin="round">
          <path d="M3 11h18v10H3zM2 7h20v4H2zM12 7v14M12 7C2 8 4-3 10 4l2 3c10 1 8-10 2-3z"/>
        </svg>
        My gifts
      </button>
      <dialog ref={dialog} className={s.dialog} aria-labelledby="menu-title">
        <button className={s.close} aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
        <h2 id="menu-title" className={selected ? "sr-only" : ""}>{gifts ? "My gifts" : "How it works"}</h2>
        {selected ? (
          <Share key={selected.shareUrl} entry={selected} onDone={() => setSelected(null)}
            onShortened={entry => { setGifts(recentGifts()); setSelected(entry); }} />
        ) : gifts ? (
          <>
            <p>{gifts.length ? "Gifts made in this browser" : "Gifts you make in this browser will appear here."}</p>
            {gifts.map(entry => (
              <div key={entry.shareUrl} className={s.history}>
                <a href={entry.shareUrl}>For {entry.recipientName} ↗</a>
                <button onClick={() => setSelected(entry)}>Share</button>
              </div>
            ))}
            <Link className={s.primary} href="/dashboard" onClick={() => dialog.current?.close()}>View account gifts</Link>
          </>
        ) : (
          <>
            <ol>
              <li>Pick a bouquet, a Christmas letter, or a Christmas tree.</li>
              <li>Make it personal with flowers, a note, or wishes. Preview it before you share.</li>
              <li>Copy the link or download the QR code. Anyone with it can open your gift in a browser.</li>
            </ol>
            <p>No app or sign-up needed.</p>
            <button className={s.primary} onClick={() => dialog.current?.close()}>Got it</button>
          </>
        )}
      </dialog>
    </nav>
  );
}
