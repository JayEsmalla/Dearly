import { Night } from "@/app/christmas/scene";
import s from "@/app/christmas/christmas.module.css";

export default function GiftLoading() {
  return <Night><main className={s.workspace}><div className={s.paper} role="status">Preparing your gift…</div></main></Night>;
}
