import type { Stationery } from "./stationery";
import type { Craft } from "./craft";
import type { Kind } from "./gifts";
import type { Piece } from "./arrangement";
import type { PhotoLayout } from "./photo-layout";

export type FlowerDraft = { petals: string; center: number };

export type Draft = {
  step: "arrange" | "write";
  sender: string;
  recipient: string;
  message: string;
  extra: string[];
  items: Piece[];
  tree: Piece[];
  craft?: Craft;
  flower?: FlowerDraft;
  lastPetal?: boolean;
  wrap: string;
  ribbon: string;
  seal: string;
  stationery?: Stationery;
  layout: PhotoLayout;
  file?: File;
};

let database: Promise<IDBDatabase> | undefined;
function connect() {
  return database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("dearly-christmas", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Draft storage blocked"));
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await connect();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction("drafts", mode);
    const request = action(tx.objectStore("drafts"));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}

export const readDraft = (kind: Kind) => run<Draft | undefined>("readonly", store => store.get(kind));
export const listDrafts = () => run("readonly", store => store.getAllKeys());
export const saveDraft = (kind: Kind, draft: Draft) => run("readwrite", store => store.put(draft, kind));
export const removeDraft = (kind: Kind) => run("readwrite", store => store.delete(kind));
