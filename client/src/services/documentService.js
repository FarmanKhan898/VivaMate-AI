const DB_NAME = "vivaMateDocuments";
const STORE_NAME = "documents";

function openDatabase(userId) {
  if (!userId) return Promise.reject(new Error("A signed-in user is required to access documents."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(`${DB_NAME}:${userId}`, 1);

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Failed to open the document database."));
  });
}

export async function getDocuments(userId) {
  const database = await openDatabase(userId);

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error("Failed to load documents."));
  });
}

export async function getDocument(documentId, userId) {
  if (!documentId) {
    return null;
  }

  const database = await openDatabase(userId);

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(documentId);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("Failed to load this document."));
  });
}

export async function saveDocument(documentEntry, userId) {
  if (!documentEntry?.id) {
    throw new Error("A document id is required before saving.");
  }

  const database = await openDatabase(userId);

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(documentEntry);

    request.onsuccess = () => resolve(documentEntry);
    request.onerror = () => reject(request.error || new Error("Failed to save the document."));
  });
}

export async function updateDocument(documentId, updates, userId) {
  const documentEntry = await getDocument(documentId, userId);

  if (!documentEntry) {
    return null;
  }

  const nextDocument = { ...documentEntry, ...updates, updatedAt: new Date().toISOString() };
  return saveDocument(nextDocument, userId);
}

export async function deleteDocument(documentId, userId) {
  if (!documentId) {
    return false;
  }

  const database = await openDatabase(userId);

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(documentId);

    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error || new Error("Failed to delete the document."));
  });
}

export async function clearDocuments(userId) {
  const database = await openDatabase(userId);

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve(true);
    request.onerror = () => reject(request.error || new Error("Failed to clear the document store."));
  });
}
