import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CommodityOption, MarketObservation, MarketOption, SourceStatus } from '../types/market';

interface KisanPulseDB extends DBSchema {
  observations: {
    key: string;
    value: MarketObservation;
    indexes: {
      'by-commodity': string;
      'by-market': string;
      'by-date': string;
      'by-commodity-market': [string, string];
    };
  };
  catalog: {
    key: string;
    value: {
      id: string;
      commodities: CommodityOption[];
      markets: MarketOption[];
      updatedAt: string;
    };
  };
  sourceLogs: {
    key: string;
    value: SourceStatus;
  };
}

const DB_NAME = 'kisan-pulse-ai-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<KisanPulseDB>> | null = null;

function getDb(): Promise<IDBPDatabase<KisanPulseDB>> {
  if (!dbPromise) {
    dbPromise = openDB<KisanPulseDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('observations')) {
          const obsStore = db.createObjectStore('observations', { keyPath: 'id' });
          obsStore.createIndex('by-commodity', 'commodityCode');
          obsStore.createIndex('by-market', 'market');
          obsStore.createIndex('by-date', 'arrivalDate');
          obsStore.createIndex('by-commodity-market', ['commodityCode', 'market']);
        }
        if (!db.objectStoreNames.contains('catalog')) {
          db.createObjectStore('catalog', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sourceLogs')) {
          db.createObjectStore('sourceLogs', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveObservations(records: MarketObservation[]): Promise<void> {
  if (records.length === 0) return;
  const db = await getDb();
  const tx = db.transaction('observations', 'readwrite');
  for (const rec of records) {
    await tx.store.put(rec);
  }
  await tx.done;
}

export async function getObservationsByCommodity(commodityCode: string): Promise<MarketObservation[]> {
  const db = await getDb();
  const list = await db.getAllFromIndex('observations', 'by-commodity', commodityCode);
  return list.sort((a, b) => a.arrivalDate.localeCompare(b.arrivalDate));
}

export async function getAllCachedObservations(): Promise<MarketObservation[]> {
  const db = await getDb();
  const list = await db.getAll('observations');
  return list.sort((a, b) => a.arrivalDate.localeCompare(b.arrivalDate));
}

export async function saveCatalog(
  commodities: CommodityOption[],
  markets: MarketOption[]
): Promise<void> {
  const db = await getDb();
  await db.put('catalog', {
    id: 'karnataka-master',
    commodities,
    markets,
    updatedAt: new Date().toISOString(),
  });
}

export async function getCachedCatalog(): Promise<{
  commodities: CommodityOption[];
  markets: MarketOption[];
  updatedAt: string;
} | null> {
  const db = await getDb();
  const row = await db.get('catalog', 'karnataka-master');
  return row || null;
}

export async function saveSourceStatus(status: SourceStatus): Promise<void> {
  const db = await getDb();
  await db.put('sourceLogs', status);
}

export async function getAllSourceStatuses(): Promise<SourceStatus[]> {
  const db = await getDb();
  return db.getAll('sourceLogs');
}

export async function clearAllCache(): Promise<void> {
  const db = await getDb();
  await Promise.all([db.clear('observations'), db.clear('catalog'), db.clear('sourceLogs')]);
}
