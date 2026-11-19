// src/utils/listeLocali.js  [palacan-liste_locali]
//
// Blocco M: le liste personali delle chat ("Lavoro", "Famiglia"...) per gli utenti Free vivono sul dispositivo, cifrate
// nella cronologia locale (cronologiaLocale) e nel backup delle chiavi (datiPersonali, voce "liste_personali"). Il
// server non sa ne' i nomi delle liste ne' quali chat ci sono dentro (sarebbe un modo per sapere chi e' in quale chat).
// Dal server le liste di prima si importano UNA volta (finche' la migrazione non le cancella).
// Una lista eliminata resta come "rimossa": cosi' un backup piu' vecchio, unito ai dati, non la fa ricomparire.
// Stessa forma delle risposte del server: { id, name, room_ids }.

import { salvaDato, leggiDato } from './cronologiaLocale';
import { utenteCorrenteNomi } from './nomiStanze';

export const VOCE_LISTE = 'liste_personali';
const VOCE_IMPORTATE = 'liste_importate';
const MAX_NOME = 64;
const MAX_LISTE = 200;
const MAX_STANZE = 2000;

let coda = Promise.resolve();
function inFila(operazione) {
  const esito = coda.then(operazione, operazione);
  coda = esito.catch(() => {});
  return esito;
}

const oggetto = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const nomeDi = (v) => String(v ?? '').trim().slice(0, MAX_NOME);
const idStanza = (v) => {
  const s = String(v ?? '').trim();
  return s && s.length <= 100 ? s : '';
};

function nuovoId() {
  try {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
  } catch (_) { /* si va avanti */ }
  const casuali = new Uint8Array(16);
  globalThis.crypto.getRandomValues(casuali);
  return Array.from(casuali, (b) => b.toString(16).padStart(2, '0')).join('');
}

function pulita(dati) {
  const stanze = Array.from(new Set((Array.isArray(dati?.stanze) ? dati.stanze : []).map(idStanza).filter(Boolean))).slice(0, MAX_STANZE);
  return { nome: nomeDi(dati?.nome), stanze, rimossa: Boolean(dati?.rimossa) };
}

async function carica(io) {
  const liste = new Map();
  for (const [id, dati] of Object.entries(oggetto(await leggiDato(io, VOCE_LISTE)) || {})) {
    if (id && oggetto(dati)) liste.set(id, pulita(dati));
  }
  return liste;
}

async function salva(io, liste) {
  let elenco = Array.from(liste.entries());
  if (elenco.length > MAX_LISTE) {
    const attive = elenco.filter(([, v]) => !v.rimossa);
    elenco = attive.length >= MAX_LISTE ? attive.slice(-MAX_LISTE)
      : [...elenco.filter(([, v]) => v.rimossa).slice(-(MAX_LISTE - attive.length)), ...attive];
  }
  return salvaDato(io, VOCE_LISTE, Object.fromEntries(elenco));
}

const visibili = (liste) => Array.from(liste.entries())
  .filter(([, v]) => !v.rimossa && v.nome)
  .map(([id, v]) => ({ id, name: v.nome, room_ids: [...v.stanze] }))
  .sort((a, b) => a.name.localeCompare(b.name));

function conLista(id, cambia) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io) throw new Error('Nessun utente');
    const liste = await carica(io);
    const voce = liste.get(String(id ?? ''));
    if (!voce || voce.rimossa) throw new Error('Lista non trovata');
    const esito = cambia(voce);
    await salva(io, liste);
    return esito;
  });
}

// Le liste del dispositivo, nella forma di GET /rooms/custom-lists (ordinate per nome).
export function listeSulDispositivo() {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    return io ? visibili(await carica(io)) : [];
  });
}

export function creaLista(nome) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    const n = nomeDi(nome);
    if (!io) throw new Error('Nessun utente');
    if (!n) throw new Error('Nome lista obbligatorio');
    const liste = await carica(io);
    const id = nuovoId();
    liste.set(id, { nome: n, stanze: [], rimossa: false });
    await salva(io, liste);
    return { id, name: n, room_ids: [] };
  });
}

export function rinominaLista(id, nome) {
  const n = nomeDi(nome);
  if (!n) return Promise.reject(new Error('Nome lista obbligatorio'));
  return conLista(id, (voce) => { voce.nome = n; return { id: String(id), name: n }; });
}

export function eliminaLista(id) {
  return conLista(id, (voce) => { voce.rimossa = true; voce.stanze = []; return { message: 'Lista eliminata' }; });
}

export function aggiungiAllaLista(id, roomId) {
  const stanza = idStanza(roomId);
  return conLista(id, (voce) => {
    if (stanza && !voce.stanze.includes(stanza)) voce.stanze = [...voce.stanze, stanza].slice(0, MAX_STANZE);
    return { message: 'Aggiunta alla lista' };
  });
}

export function togliDallaLista(id, roomId) {
  const stanza = idStanza(roomId);
  return conLista(id, (voce) => { voce.stanze = voce.stanze.filter((s) => s !== stanza); return { message: 'Rimossa dalla lista' }; });
}

// Importazione una tantum dal server (GET /rooms/custom-lists): solo le liste che il dispositivo non conosce.
export function importaListeDalServer(elenco) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io) return false;
    const liste = await carica(io);
    for (const l of Array.isArray(elenco) ? elenco : []) {
      const id = String(l?.id ?? '').trim();
      const nome = nomeDi(l?.name);
      if (!id || !nome || liste.has(id)) continue;
      liste.set(id, pulita({ nome, stanze: l?.room_ids }));
    }
    await salva(io, liste);
    return true;
  });
}

export async function listeImportate() {
  const io = utenteCorrenteNomi();
  if (!io) return true;
  const dato = await leggiDato(io, VOCE_IMPORTATE);
  return Boolean(dato && dato.fatto);
}

export async function segnaListeImportate() {
  const io = utenteCorrenteNomi();
  return io ? salvaDato(io, VOCE_IMPORTATE, { fatto: true }) : false;
}
