import Image from "next/image";
import Link from "next/link";
import { Busy } from "./busy";
import { Menu } from "./menu";
import s from "./christmas.module.css";

export function Spark() {
  return <svg aria-hidden="true" viewBox="0 0 28 36" fill="currentColor"><path d="M14 0C15.6 15 16 16 28 18 16 20 15.6 21 14 36 12.4 21 12 20 0 18 12 16 12.4 15 14 0Z" /></svg>;
}

export function Art({ name, alt = "" }: { name: string; alt?: string }) {
  return <Image src={`/christmas/${name}.webp`} alt={alt} width={520} height={520} unoptimized draggable={false} loading="eager" />;
}

export function Night({ children }: { children: React.ReactNode }) {
  return (
    <div className={s.night}>
      <div className={s.sky} aria-hidden="true">
        <Spark /><Spark /><Spark /><Spark /><Spark /><Spark />
      </div>
      {children}
    </div>
  );
}

export function Header({ simple = false }: { simple?: boolean }) {
  return (
    <header className={s.header}>
      <Link className={s.brand} href="/" aria-label="Dearly home">
        <Art name="felt-bow" />
        Dearly
      </Link>
      {!simple && <Menu />}
    </header>
  );
}

export function LoadingCard({ label }: { label: string }) {
  return <main className={s.workspace}>
    <div className={`${s.paper} ${s.loadingCard}`}>
      <div aria-hidden="true"><Spark /><Art name="felt-0" /><Spark /></div>
      <Busy label={label} />
    </div>
  </main>;
}

export function LoadingScene({ label }: { label: string }) {
  return <Night><Header simple /><LoadingCard label={label} /></Night>;
}
