import { toInput } from "./delivery";
import type { Present } from "./gifts";
import type { SavedGift } from "./photo-upload";

export async function saveGift(gift: Present): Promise<SavedGift> {
  const response = await fetch("/api/gifts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(toInput(gift)),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.gift?.publicId || !result.managementToken) {
    throw new Error(result?.error?.message ?? "Couldn’t save your gift. Try again.");
  }
  return result;
}
