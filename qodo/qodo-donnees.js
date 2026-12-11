/* qodo-donnees.js — historique local (IndexedDB « qodo », magasin « historique »).
   Élément : { id, contenu, type, date (ISO 8601), origine: 'scan' | 'creation' }.
   Si IndexedDB est indisponible (navigation privée de certains navigateurs), repli en mémoire pour la session. */
(function () {
  'use strict';
  const BASE = 'qodo', MAGASIN = 'historique', VERSION_BASE = 1;
  let ouverture = null;
  const memoire = { elements: new Map(), suivant: 1, actif: false };

  function ouvrir() {
    if (ouverture) return ouverture;
    ouverture = new Promise((ok, ko) => {
      if (!('indexedDB' in window)) return ko(new Error('IndexedDB indisponible'));
      const req = indexedDB.open(BASE, VERSION_BASE);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MAGASIN)) {
          const m = db.createObjectStore(MAGASIN, { keyPath: 'id', autoIncrement: true });
          m.createIndex('date', 'date');
        }
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => ko(req.error || new Error('Base locale inaccessible'));
      req.onblocked = () => ko(new Error('Base locale bloquée par un autre onglet'));
    }).catch(e => { memoire.actif = true; console.warn('Qodo : historique en mémoire seulement —', e.message); return null; });
    return ouverture;
  }

  function requete(db, mode, action) {
    return new Promise((ok, ko) => {
      const tx = db.transaction(MAGASIN, mode);
      const r = action(tx.objectStore(MAGASIN));
      tx.oncomplete = () => ok(r && 'result' in r ? r.result : undefined);
      tx.onerror = () => ko(tx.error);
      tx.onabort = () => ko(tx.error || new Error('Opération annulée'));
    });
  }

  async function liste() {
    const db = await ouvrir();
    const tous = db ? await requete(db, 'readonly', m => m.getAll()) : [...memoire.elements.values()];
    return tous.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
  }

  async function lire(id) {
    const n = Number(id);
    if (!Number.isFinite(n)) return null;
    const db = await ouvrir();
    return (db ? await requete(db, 'readonly', m => m.get(n)) : memoire.elements.get(n)) || null;
  }

  /** Ajoute un élément ; si le même contenu (même origine) existe déjà, il remonte en tête au lieu d'être dupliqué. Renvoie l'id. */
  async function ajouter({ contenu, type, origine }) {
    const date = new Date().toISOString();
    const existant = (await liste()).find(e => e.contenu === contenu && e.origine === origine);
    const db = await ouvrir();
    if (existant) {
      const maj = { ...existant, type, date };
      if (db) await requete(db, 'readwrite', m => m.put(maj)); else memoire.elements.set(maj.id, maj);
      return existant.id;
    }
    const element = { contenu: String(contenu), type, date, origine };
    if (db) return requete(db, 'readwrite', m => m.add(element));
    const id = memoire.suivant++;
    memoire.elements.set(id, { id, ...element });
    return id;
  }

  async function supprimer(id) {
    const db = await ouvrir();
    if (db) await requete(db, 'readwrite', m => m.delete(Number(id))); else memoire.elements.delete(Number(id));
  }

  async function toutEffacer() {
    const db = await ouvrir();
    if (db) await requete(db, 'readwrite', m => m.clear()); else memoire.elements.clear();
  }

  window.qodoDonnees = { liste, lire, ajouter, supprimer, toutEffacer, enMemoire: () => memoire.actif };
})();
