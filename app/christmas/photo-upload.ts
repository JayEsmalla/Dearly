export type SavedGift = {
  gift: { publicId: string };
  sharePath: string;
  managementPath: string;
  managementToken: string;
};

export async function attachPhoto(saved: SavedGift, file: File, retry: boolean) {
  const path = "/api/gifts/" + encodeURIComponent(saved.gift.publicId) + "/media";
  const headers = { "x-management-token": saved.managementToken };
  // A lost upload response can mean the image is already on this new gift.
  if (retry) {
    const existing = await fetch(path, { headers, cache: "no-store" });
    if (!existing.ok) throw new Error("Couldn’t check the saved photo.");
    const { media } = await existing.json();
    if (media.some((item: { mediaType: string }) => item.mediaType === "image")) return;
  }
  const body = new FormData();
  body.append("mediaType", "image");
  body.append("file", file);
  const response = await fetch(path, { method: "POST", headers, body });
  if (!response.ok) {
    const result = await response.json();
    throw new Error(result.error?.message ?? "Couldn’t upload the photo.");
  }
}
