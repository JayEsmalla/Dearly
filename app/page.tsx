import Link from "next/link";
import { Art, Header, Night, Spark } from "./christmas/scene";
import { formats } from "./christmas/gifts";
import { startingTree } from "./christmas/tree-layout";
import s from "./christmas/christmas.module.css";

export default function Home() {
  return (
    <Night>
      <Header />
      <main className={s.home}>
        <h1>Send a little <em>Christmas magic</em></h1>
        <p>Choose a digital gift, make it yours, and share it by link or QR code.</p>
        <nav aria-label="Choose a Christmas gift" className={s.cards}>
          {formats.map(({ id, name, description }) => (
            <Link className={s.card} key={id} href={`/create?gift=${id}`}>
              <div className={s.illustration}>
                <Spark />
                {id === "tree" ? <div className={s.miniTree}>
                  <Art name="evergreen" />
                  {startingTree.map(({type,x,y},i) => <span key={i} style={{left:x+"%",top:y+"%"}}>
                    <Art name={"felt-"+type} />
                  </span>)}
                </div> : <Art name={"felt-"+id} />}
                <Spark />
              </div>
              <div>
                <h2>{name}</h2>
                <p>{description}</p>
              </div>
              <span className={s.arrow} aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16m-7-7 7 7-7 7" /></svg>
              </span>
            </Link>
          ))}
        </nav>
      </main>
    </Night>
  );
}
