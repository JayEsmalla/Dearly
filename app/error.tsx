"use client";

import { Header, Night } from "./christmas/scene";
import s from "./christmas/christmas.module.css";

export default function ErrorPage({retry}:{retry:()=>void}) {
  return <Night><Header simple /><main className={s.workspace}>
    <div className={s.paper} role="alert">
      <h1>Couldn’t load this page</h1>
      <p>Check your connection and try again.</p>
      <button className={s.primary} onClick={retry}>Try again</button>
    </div>
  </main></Night>;
}
