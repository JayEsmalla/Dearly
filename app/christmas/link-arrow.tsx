"use client";

import { useLinkStatus } from "next/link";
import s from "./christmas.module.css";

export function LinkArrow() {
  const {pending} = useLinkStatus();
  return <span className={s.arrow}>
    {pending ? <span className={s.pendingLink} role="status" aria-label="Loading gift editor"/> :
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16m-7-7 7 7-7 7" /></svg>}
  </span>;
}
