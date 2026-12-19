import { acceptedImageMimes, imageSourceLimitBytes, imageUploadLimitBytes } from "./media-config";

const maxEdge = 1800; // Match the stored photo size in uploadGiftMedia.

export async function preparePhoto(file: File): Promise<File> {
  if (!acceptedImageMimes.has(file.type) || !file.size || file.size > imageSourceLimitBytes) {
    throw new Error("Choose a JPG, PNG or WebP up to 20 MB.");
  }
  const image = new Image();
  const canvas = document.createElement("canvas");
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    const longest = Math.max(width, height);
    if (longest <= maxEdge && file.size <= 512 * 1024) return file;

    const context = canvas.getContext("2d");
    if (!context) throw new Error();
    // Browsers without WebP encoding fall back to PNG. Reduce dimensions
    // progressively so transparent photos still fit without flattening them.
    for (let edge = Math.min(longest, maxEdge); edge >= 1; edge = Math.floor(edge * 0.75)) {
      canvas.width = Math.max(1, Math.round(width * edge / longest));
      canvas.height = Math.max(1, Math.round(height * edge / longest));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => {
        canvas.toBlob(resolve, file.type === "image/jpeg" ? "image/jpeg" : "image/webp", 0.88);
      });
      if (!blob?.size || !acceptedImageMimes.has(blob.type)) throw new Error();
      if (blob.size > imageUploadLimitBytes) continue;
      if (file.size <= blob.size && longest <= maxEdge) return file;
      const extension = blob.type === "image/jpeg" ? "jpg" : blob.type.slice(6);
      return new File([blob], "gift-photo." + extension, { type: blob.type });
    }
    throw new Error();
  } catch {
    throw new Error("Couldn’t prepare this photo. Try a smaller JPG, PNG or WebP.");
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 0;
  }
}
