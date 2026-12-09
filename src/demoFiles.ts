const DB_NAME = 'roberto-autos-demo-files-v1';
const STORE_NAME = 'files';

function openDemoFiles(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function runFileRequest<T>(mode: IDBTransactionMode, execute: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDemoFiles();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const request = execute(transaction.objectStore(STORE_NAME));
      transaction.oncomplete = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const saveDemoFile = (id: string, file: File) =>
  runFileRequest('readwrite', (store) => store.put(file, id));

export const getDemoFile = (id: string) =>
  runFileRequest<File | undefined>('readonly', (store) => store.get(id));

export const deleteDemoFile = (id: string) =>
  runFileRequest('readwrite', (store) => store.delete(id));

export const clearDemoFiles = () =>
  runFileRequest('readwrite', (store) => store.clear());
