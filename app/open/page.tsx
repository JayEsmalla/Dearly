"use client";

import { useSyncExternalStore } from "react";
import { readStandalone } from "../christmas/delivery";
import { Header, LoadingScene, Night } from "../christmas/scene";
import { Reveal } from "../christmas/reveal";
import s from "../christmas/christmas.module.css";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange",onChange);
}

export default function OpenPage() {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => null);
  if (hash === null) return <LoadingScene label="Getting your gift ready" />;
  const gift = hash && readStandalone(hash);
  if (gift) return <Reveal key={hash} gift={gift} />;
  return <Night><Header simple /><main className={s.workspace}>
    <div className={s.paper}>This gift link is incomplete. Ask the sender for the full link or QR code.</div>
  </main></Night>;
}
