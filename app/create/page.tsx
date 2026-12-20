import { redirect } from "next/navigation";
import { Header, Night } from "../christmas/scene";
import { formats } from "../christmas/gifts";
import GiftEditor from "./personalize/gift-editor";

export default async function CreatePage({ searchParams }: { searchParams: Promise<{ gift?: string }> }) {
  const { gift } = await searchParams;
  const format = formats.find(item => item.id === gift || item.type === gift);
  if (!format) redirect("/");
  const storageAvailable = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
  return <Night><Header simple /><GiftEditor key={format.id} kind={format.id} storageAvailable={storageAvailable} /></Night>;
}
