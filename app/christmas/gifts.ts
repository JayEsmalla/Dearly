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
export type ShareEntry = { recipientName: string; shareUrl: string };
