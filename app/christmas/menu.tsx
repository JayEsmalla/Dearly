"use client";

import { Busy } from "./busy";
import Link from "next/link";
import { useState, useRef } from "react";
import { formats, type Kind } from "./gifts";
import { listDrafts, removeDraft } from "./drafts";
import s from "./christmas.module.css";

export function Menu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const [loading,setLoading] = useState(false);
  const [deleting,setDeleting] = useState(false);
  const [keys, setKeys] = useState<IDBValidKey[] | null>(null);
  const [error, setError] = useState("");
  const [discard, setDiscard] = useState<Kind | null>(null);
  async function show(drafts: boolean) {
    const current = ++request.current;
    setLoading(drafts);
    setDiscard(null);
    setError("");
    setKeys(drafts ? [] : null);
    dialog.current?.showModal();
    if (drafts) {
      try {
        const result = await listDrafts();
        if (current === request.current) setKeys(result);
      } catch {
        if (current === request.current) setError("Draft storage isn’t available here.");
      } finally {
        if (current === request.current) setLoading(false);
      }
    }
  }
  async function erase(kind: Kind) {
    setDeleting(true);
    setError("");
    try {
      await removeDraft(kind);
      setKeys(old => old?.filter(key => key !== kind) ?? null);
      setDiscard(null);
    } catch { setError("Couldn’t delete this draft."); }
    finally { setDeleting(false); }
  }
  return (
    <nav className={s.menu}>
      <button onClick={() => show(false)}>How it works</button>
      <button onClick={() => show(true)}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.65" strokeLinejoin="round">
          <path d="M3 11h18v10H3zM2 7h20v4H2zM12 7v14M12 7C2 8 4-3 10 4l2 3c10 1 8-10 2-3z"/>
        </svg>
        My drafts
      </button>
      <dialog ref={dialog} className={s.dialog} aria-labelledby="menu-title">
        <button className={s.close} aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
        <h2 id="menu-title">{keys ? "My drafts" : "How it works"}</h2>
        {keys ? (
          <>
            <p>{loading ? <Busy label="Finding drafts" /> : error || (keys.length ? "Saved only in this browser until you publish." : "Start a gift and your draft will appear here on this device.")}</p>
            {formats.filter(item => keys.includes(item.id)).map(({ id, name }) => (
              <div key={id} className={s.history}>
                {discard === id ? <>
                  <button disabled={deleting} onClick={() => setDiscard(null)}>Cancel</button>
                  <button disabled={deleting} onClick={() => erase(id)}>{deleting ? <Busy label="Deleting"/> : "Delete "+name+"?"}</button>
                </> : <>
                  <Link href={"/create?gift=" + id} onClick={() => dialog.current?.close()}>{name} →</Link>
                  <button onClick={() => setDiscard(id)}>Delete</button>
                </>}
              </div>
            ))}
          </>
        ) : (
          <>
            <ol>
              <li>Pick a bouquet, a Christmas letter, or a Christmas tree.</li>
              <li>Make it personal with flowers, a note, or wishes. Preview it before you share.</li>
              <li>Copy the link or download the QR code. Anyone with it can open your gift in a browser.</li>
            </ol>
            <p>Drafts stay in this browser. Save the link or QR code before leaving.</p>
            <button className={s.primary} onClick={() => dialog.current?.close()}>Got it</button>
          </>
        )}
      </dialog>
    </nav>
  );
}
