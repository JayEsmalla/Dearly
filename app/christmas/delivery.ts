import { formats, historyKey, recentGifts, type HistoryEntry, type Present } from "./gifts";
import { unpack } from "./arrangement";
import { readTree } from "./tree-layout";
import type { PublicGift, PublishGiftInput } from "@/lib/gifts/schema";
import type { SavedGift } from "./photo-upload";

export function toInput(gift: Present): PublishGiftInput {
  return {
    occasion: "Christmas",
    giftType: gift.kind === "jar" ? "Wish Jar" : formats.find(item => item.id === gift.kind)!.type,
    senderName: gift.sender,
    recipientName: gift.recipient,
    message: gift.message,
    theme: "sage",
    builderData: { signature: "With love,", finalMessage: "", details: { ...gift.details, edition: "christmas-1" } },
  };
}

export function fromPublished(gift: PublicGift): Present | null {
  const kind = gift.giftType === "Wish Jar" ? "jar" : formats.find(item => item.type === gift.giftType)?.id;
  if (!kind || gift.occasion !== "Christmas" || gift.builderData.details.edition !== "christmas-1") return null;
  return { kind, sender: gift.senderName, recipient: gift.recipientName, message: gift.message, details: gift.builderData.details };
}

// Standalone links carry the gift in the fragment, which stays out of HTTP requests.
export function standalonePath(gift: Present) {
  const bytes = new TextEncoder().encode(JSON.stringify(gift));
  const code = btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/, "");
  return "/open#" + code;
}

export function readStandalone(hash: string): Present | null {
  if (hash.length > 4096) return null;
  try {
    const binary = atob(hash.slice(1).replaceAll("-","+").replaceAll("_","/"));
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, ch => ch.charCodeAt(0))));
    const valid = (text: unknown, limit: number) => typeof text === "string" && text.trim() && text.length <= limit;
    if ((data.kind !== "jar" && !formats.some(item => item.id === data.kind)) || !valid(data.recipient, 40) ||
        !valid(data.sender, 40) || !valid(data.message, 240) || !data.details) return null;
    if (data.kind === "jar" && (!valid(data.details.wishTwo, 80) || !valid(data.details.wishThree, 80))) return null;
    if (data.kind === "bouquet" && (typeof data.details.arrangement !== "string" || !unpack(data.details.arrangement).length)) return null;
    if (typeof data.details !== "object" || Object.values(data.details).some(v => typeof v !== "string")) return null;
    if (data.kind === "tree" && (
      (data.details.wishTwo && !valid(data.details.wishTwo, 80)) ||
      (data.details.wishThree && !valid(data.details.wishThree, 80)) ||
      (data.details.treeLayout !== undefined && !readTree(data.details.treeLayout)) ||
      !/^[0-3]{3}$/.test(data.details.ornaments)
    )) return null;
    return data;
  } catch {
    return null;
  }
}

export function rememberSaved(gift: Present, saved: SavedGift, previousUrl?: string): HistoryEntry {
  const { managementPath, gift: { publicId } } = saved;
  const entry = {
    recipientName: gift.recipient,
    shareUrl: new URL("/g/" + encodeURIComponent(publicId), location.origin).href,
    managementUrl: new URL(managementPath, location.origin).href,
    savedAt: new Date().toISOString(), publicId,
  };
  try {
    localStorage.setItem(historyKey, JSON.stringify([entry, ...recentGifts().filter(item =>
      item.shareUrl !== entry.shareUrl && item.shareUrl !== previousUrl)].slice(0,50)));
  } catch {
    // A browser that blocks local storage can still share a gift.
  }
  return entry;
}
