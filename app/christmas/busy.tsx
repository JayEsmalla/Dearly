import s from "./christmas.module.css";

export function Busy({label}:{label:string}) {
  return <span className={s.busy} role="status">
    {label}<span aria-hidden="true"><i/><i/><i/></span>
  </span>;
}
