/* ==========================================================================
   Mi Plan — Private Local Photo Store (Bulletproof FileReader + IndexedDB)
   Photos NEVER leave the user's device. Falls back cleanly in sandboxed views.
   ========================================================================== */

(function (global) {
  'use strict';

  const DB_NAME = 'mi_plan_photos_v2';
  const STORE_NAME = 'photos';
  const LS_PREFIX = 'mi_plan_photo_ls_';
  const memoryFallback = {};

  function openDB() {
    return new Promise((resolve, reject) => {
      try {
        if (!global.indexedDB) {
          reject(new Error('IndexedDB unavailable'));
          return;
        }
        const req = global.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      } catch (err) {
        reject(err);
      }
    });
  }

  function compressImageFile(file, maxDim = 680, quality = 0.76) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
      reader.onload = () => {
        const rawDataUrl = reader.result;
        const img = new Image();
        img.onerror = () => resolve(rawDataUrl); // Fallback to raw data URL if canvas decode fails
        img.onload = () => {
          try {
            let w = img.width || maxDim;
            let h = img.height || maxDim;
            if (w > maxDim || h > maxDim) {
              if (w >= h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch (_) {
            resolve(rawDataUrl);
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  async function savePhoto(key, dataUrl) {
    memoryFallback[key] = dataUrl;
    try { localStorage.setItem(LS_PREFIX + key, dataUrl); } catch (_) {}
    try {
      const db = await openDB();
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(dataUrl, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (_) {}
    return dataUrl;
  }

  async function deletePhoto(key) {
    delete memoryFallback[key];
    try { localStorage.removeItem(LS_PREFIX + key); } catch (_) {}
    try {
      const db = await openDB();
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (_) {}
  }

  async function getAllPhotos() {
    const out = Object.assign({}, memoryFallback);
    ['currentPhoto', 'goalPhoto', 'latestProgressPhoto'].forEach((k) => {
      try {
        const v = localStorage.getItem(LS_PREFIX + k);
        if (v) { out[k] = v; memoryFallback[k] = v; }
      } catch (_) {}
    });
    try {
      const db = await openDB();
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).openCursor();
        req.onsuccess = (e) => {
          const cursor = e.target.result;
          if (cursor) {
            out[cursor.key] = cursor.value;
            memoryFallback[cursor.key] = cursor.value;
            cursor.continue();
          } else {
            resolve();
          }
        };
        req.onerror = () => resolve();
      });
    } catch (_) {}
    return out;
  }

  global.PHOTO_STORE = {
    compressImageFile,
    savePhoto,
    deletePhoto,
    getAllPhotos
  };
})(window);
