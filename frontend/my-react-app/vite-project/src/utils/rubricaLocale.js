// src/utils/rubricaLocale.js  [palacan-m6d1]
//
// Blocco M, fase M6d1: la rubrica (chi e' tuo contatto) vive sul dispositivo, cifrata nella cronologia locale
// (cronologiaLocale) e nel backup delle chiavi (datiPersonali, voce "rubrica_contatti"): un dispositivo nuovo la
// ritrova dal backup. Il server non dovra' piu' sapere chi e' in contatto con chi (taglio M6d3).
// In questo passo il server tiene ancora la sua rubrica: ogni volta che risponde, il dispositivo la ricorda; quando
// non risponde (rete, errore, e dal taglio in poi 410) l'app usa quella del dispositivo.
// La prima volta si importa la copia fatta dall'A4.3b (voce "specchio_contatti"), cosi' nessun contatto va perso.
// Un contatto tolto resta come "rimosso": cosi' un backup piu' vecchio non lo fa ricomparire unendo i dati.
// Le operazioni sono in fila (una alla volta) e rileggono sempre il dato salvato: nessuna copia in memoria che
// possa restare indietro dopo un'uscita dall'account o un ripristino dal backup.

import { salvaDato, leggiDato } from './cronologiaLocale';
import { utenteCorrenteNomi } from './nomiStanze';

export const VOCE_RUBRICA = 'rubrica_contatti';
const VOCE_SPECCHIO = 'specchio_contatti';
const MAX_CONTATTI = 5000;
const MAX_NOME = 150;

let coda = Promise.resolve();
function inFila(operazione) {
  const esito = coda.then(operazione, operazione);
  coda = esito.catch(() => {});
  return esito;
}

const oggetto = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const nomeDi = (c) => {
  const n = String((c && typeof c === 'object' ? (c.username ?? c.user_name) : c) ?? '').trim();
  return n && n.length <= MAX_NOME ? n : '';
};
const idDi = (c) => (c && typeof c === 'object' && c.id !== undefined && c.id !== null && c.id !== '' ? c.id : null);

function voce(nome, dati = {}) {
  return {
    id: dati.id ?? null,
    username: nome,
    origine: dati.origine === 'locale' ? 'locale' : 'server',
    rimosso: Boolean(dati.rimosso),
  };
}

async function carica(io) {
  const rubrica = new Map();
  const salvata = oggetto(await leggiDato(io, VOCE_RUBRICA));
  if (salvata) {
    for (const [nome, dati] of Object.entries(salvata)) {
      const n = nomeDi(nome);
      if (n && oggetto(dati)) rubrica.set(n, voce(n, dati));
    }
    return { rubrica, nuova: false };
  }
  // Prima volta: si importa la copia A4.3b (gia' sul dispositivo e nel backup).
  const specchio = oggetto(await leggiDato(io, VOCE_SPECCHIO));
  for (const c of (specchio && Array.isArray(specchio.dati) ? specchio.dati : [])) {
    const n = nomeDi(c);
    if (n && !rubrica.has(n)) rubrica.set(n, voce(n, { id: idDi(c) }));
  }
  return { rubrica, nuova: true };
}

async function salva(io, rubrica) {
  let elenco = Array.from(rubrica.entries());
  if (elenco.length > MAX_CONTATTI) {
    // si lasciano andare prima i "rimossi", poi i piu' vecchi
    const tenuti = elenco.filter(([, v]) => !v.rimosso);
    elenco = (tenuti.length >= MAX_CONTATTI ? tenuti.slice(-MAX_CONTATTI)
      : [...elenco.filter(([, v]) => v.rimosso).slice(-(MAX_CONTATTI - tenuti.length)), ...tenuti]);
  }
  return salvaDato(io, VOCE_RUBRICA, Object.fromEntries(elenco));
}

const visibili = (rubrica) => Array.from(rubrica.values())
  .filter((v) => !v.rimosso)
  .map((v) => ({ id: v.id, username: v.username, created_at: null }));

// Rubrica del dispositivo (contatti attivi), o null se non c'e' un utente (prima dell'accesso).
export function contattiLocali() {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io) return null;
    const { rubrica, nuova } = await carica(io);
    if (nuova) await salva(io, rubrica);
    return visibili(rubrica);
  });
}

// Elenco dato dal server (finche' il server tiene la rubrica): il dispositivo lo ricorda. Chi non c'e' piu' sul
// server (tolto da un altro dispositivo o dall'altra persona) si segna rimosso; i contatti nati sul dispositivo restano.
export function ricordaDalServer(elenco) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io || !Array.isArray(elenco)) return false;
    const { rubrica, nuova } = await carica(io);
    const presenti = new Set();
    let cambiata = nuova;
    for (const c of elenco) {
      const n = nomeDi(c);
      if (!n) continue;
      presenti.add(n);
      const prima = rubrica.get(n);
      const dopo = voce(n, { id: idDi(c) ?? prima?.id ?? null, origine: 'server', rimosso: false });
      if (!prima || JSON.stringify(prima) !== JSON.stringify(dopo)) {
        rubrica.set(n, dopo);
        cambiata = true;
      }
    }
    for (const [n, v] of rubrica) {
      if (v.origine === 'server' && !v.rimosso && !presenti.has(n)) {
        rubrica.set(n, { ...v, rimosso: true });
        cambiata = true;
      }
    }
    if (cambiata) await salva(io, rubrica);
    return true;
  });
}

// Un contatto nuovo (richiesta accettata, o reciproca). origine 'locale' = il server non lo sa (passo M6d2).
export function aggiungiContatto(contatto, origine = 'server') {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    const n = nomeDi(contatto);
    if (!io || !n || n === io) return false;
    const { rubrica } = await carica(io);
    const prima = rubrica.get(n);
    rubrica.set(n, voce(n, { id: idDi(contatto) ?? prima?.id ?? null, origine, rimosso: false }));
    await salva(io, rubrica);
    return true;
  });
}

// [palacan-m6d3] Utenti Free: dal server la rubrica si importa UNA volta (finche' la migrazione non la cancella). Si aggiungono solo i
// nomi che il dispositivo non conosce: un contatto tolto (anche su un altro dispositivo, dal backup) non ricompare.
const VOCE_IMPORTATA = 'rubrica_importata';
export function importaDalServer(elenco) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io || !Array.isArray(elenco)) return false;
    const { rubrica } = await carica(io);
    for (const c of elenco) {
      const n = nomeDi(c);
      if (n && n !== io && !rubrica.has(n)) rubrica.set(n, voce(n, { id: idDi(c), origine: 'server' }));
    }
    await salva(io, rubrica);
    return true;
  });
}

export async function rubricaImportata() {
  const io = utenteCorrenteNomi();
  if (!io) return true;
  const dato = await leggiDato(io, VOCE_IMPORTATA);
  return Boolean(dato && dato.fatto);
}

export async function segnaRubricaImportata() {
  const io = utenteCorrenteNomi();
  return io ? salvaDato(io, VOCE_IMPORTATA, { fatto: true }) : false;
}

// [palacan-m6d2] Contatti nati sul dispositivo (richiesta in busta accettata): il server non li conosce.
export function contattiSoloLocali() {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io) return [];
    const { rubrica } = await carica(io);
    return visibili(new Map(Array.from(rubrica.entries()).filter(([, v]) => v.origine === 'locale')));
  });
}

// [palacan-m6d2] La voce di un contatto (anche rimosso), o null.
export function voceContatto(contatto) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    const n = nomeDi(contatto);
    if (!io || !n) return null;
    const { rubrica } = await carica(io);
    const v = rubrica.get(n);
    return v ? { ...v } : null;
  });
}

// Contatto tolto: resta segnato "rimosso" (un backup piu' vecchio non lo fa ricomparire).
export function togliContatto(contatto) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    const n = nomeDi(contatto);
    if (!io || !n) return false;
    const { rubrica } = await carica(io);
    const prima = rubrica.get(n);
    rubrica.set(n, voce(n, { ...(prima || {}), rimosso: true }));
    await salva(io, rubrica);
    return true;
  });
}
