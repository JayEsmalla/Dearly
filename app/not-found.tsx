import Link from "next/link";
import { Header, Night } from "./christmas/scene";
import s from "./christmas/christmas.module.css";

export default function NotFound() {
  return <Night><Header simple /><main className={s.workspace}>
    <section className={s.paper}>
      <h1>We couldn’t find this page</h1>
      <p>If someone sent you a gift, check that you have the full link.</p>
      <Link href="/" className={s.primary}>See Christmas gifts</Link>
    </section>
  </main></Night>;
}
