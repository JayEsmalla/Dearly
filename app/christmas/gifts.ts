export const formats = [
  { id: "bouquet", type: "Virtual Flowers", name: "Christmas Bouquet", description: "Arrange festive flowers and add a personal note." },
  { id: "letter", type: "Digital Letter", name: "Christmas Letter", description: "Write a heartfelt letter sealed with love." },
  { id: "tree", type: "Christmas Tree", name: "Christmas Tree", description: "Hang wishes on a twinkling tree." },
] as const;

export type Kind = typeof formats[number]["id"];
export type Present = {
  kind: Kind | "jar";
  recipient: string;
  sender: string;
  message: string;
  details: Record<string, string>;
};
export const historyKey = "dearly:guest-gifts:v1";
export type HistoryEntry = { recipientName: string; shareUrl: string; managementUrl?: string; savedAt: string; publicId?: string };

export function recentGifts(): HistoryEntry[] {
  try {
    const entries = JSON.parse(localStorage.getItem(historyKey) ?? "[]");
    return entries.filter((entry: HistoryEntry) => {
      const url = new URL(entry.shareUrl);
      const manager = entry.managementUrl && new URL(entry.managementUrl);
      return typeof entry.recipientName === "string" &&
        (!manager || (manager.origin === location.origin && manager.pathname.startsWith("/manage/"))) &&
        url.origin === location.origin && (url.pathname.startsWith("/g/") || url.pathname === "/open");
    });
  } catch {
    return [];
  }
}
