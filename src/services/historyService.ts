import { openDB, type IDBPDatabase } from 'idb';
import type { ComparisonHistoryItem } from '@/types/diff';

const DB_NAME = 'diffmaster-db';
const DB_VERSION = 1;
const STORE_NAME = 'history';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllHistory(): Promise<ComparisonHistoryItem[]> {
  const db = await getDb();
  const items = await db.getAllFromIndex(STORE_NAME, 'timestamp');
  return items.sort((a, b) => b.timestamp - a.timestamp);
}

export async function addHistoryItem(item: ComparisonHistoryItem): Promise<void> {
  const db = await getDb();
  await db.put(STORE_NAME, item);
  // Keep at most 100 recent entries
  const all = await db.getAllFromIndex(STORE_NAME, 'timestamp');
  if (all.length > 100) {
    const toDelete = all.slice(0, all.length - 100);
    const tx = db.transaction(STORE_NAME, 'readwrite');
    for (const old of toDelete) {
      await tx.store.delete(old.id);
    }
    await tx.done;
  }
}

export async function renameHistoryItem(id: string, newTitle: string): Promise<void> {
  const db = await getDb();
  const item = await db.get(STORE_NAME, id);
  if (item) {
    item.title = newTitle;
    await db.put(STORE_NAME, item);
  }
}

export async function deleteHistoryItem(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, id);
}

export async function clearAllHistory(): Promise<void> {
  const db = await getDb();
  await db.clear(STORE_NAME);
}
