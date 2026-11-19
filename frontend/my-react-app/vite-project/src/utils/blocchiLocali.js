// src/utils/blocchiLocali.js  [palacan-m6e]
//
// Blocco M, fase M6e: chi hai bloccato vive sul dispositivo (utenti Free), cifrato nella cronologia locale
// (cronologiaLocale) e nel backup delle chiavi (datiPersonali, voce "blocchi_dispositivo"). Il server non deve sapere chi
// ha bloccato chi. Ogni blocco e' un periodo in numeri d'ordine della chat diretta (come prima, M3b): da = a che numero
// era la chat quando hai bloccato, a = quando hai sbloccato (null = bloccato adesso). I messaggi scritti durante un
// blocco restano nascosti anche dopo lo sblocco (utils/bloccati.js); segnali di chiamata, richieste di contatto e chiave
// di recapito verso un bloccato si fermano sul dispositivo.
// Dal server i blocchi di prima si importano UNA volta (finche' la migrazione non li cancella).
// Ogni cambio aggiorna anche le copie "specchio_bloccati" e "specchio_periodi_blocco" (le leggono recapito.js e
// richiesteContatto.js): stesso formato di prima.

import { salvaDato, leggiDato } from './cronologiaLocale';
import { utenteCorrenteNomi } from './nomiStanze';

export const VOCE_BLOCCHI = 'blocchi_dispositivo';
const VOCE_IMPORTATI = 'blocchi_importati';
const MAX_NOME = 150;
const MAX_PERIODI = 50;

let coda = Promise.resolve();
function inFila(operazione) {
  const esito = coda.then(operazione, operazione);
  coda = esito.catch(() => {});
  return esito;
}

const oggetto = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const nomeDi = (v) => {
  const n = String(v ?? '').trim();
  return n && n.length <= MAX_NOME ? n : '';
};
const numero = (v) => {
  const n = Number(v);
  return v === null || v === undefined || v === '' || !Number.isFinite(n) || n < 0 ? null : Math.floor(n);
};
const idDi = (v) => (v === undefined || v === null || v === '' ? null : String(v));

function pulita(dati) {
  const periodi = (Array.isArray(dati?.periodi) ? dati.periodi : [])
    .map((p) => ({ da: numero(p?.da) ?? 0, a: numero(p?.a) }))
    .slice(-MAX_PERIODI);
  return { id: idDi(dati?.id), periodi };
}

async function carica(io) {
  const blocchi = new Map();
  for (const [nome, dati] of Object.entries(oggetto(await leggiDato(io, VOCE_BLOCCHI)) || {})) {
    const n = nomeDi(nome);
    if (n && oggetto(dati)) blocchi.set(n, pulita(dati));
  }
  return blocchi;
}

const attivo = (voce) => voce.periodi.some((p) => p.a === null);
const idVisibile = (n, voce) => voce.id || `nome:${n}`;

function elencoBloccati(blocchi) {
  return Array.from(blocchi.entries()).filter(([, v]) => attivo(v)).map(([n, v]) => ({ id: idVisibile(n, v), username: n }));
}

function elencoPeriodi(blocchi) {
  const uscita = [];
  for (const [n, v] of blocchi) {
    for (const p of v.periodi) uscita.push({ username: n, blocked_at: null, unblocked_at: null, dal_seq: p.da, al_seq: p.a, attivo: p.a === null });
  }
  return uscita;
}

async function salva(io, blocchi) {
  await salvaDato(io, VOCE_BLOCCHI, Object.fromEntries(blocchi));
  // le copie di prima (stesso formato delle risposte del server): le leggono recapito.js e richiesteContatto.js
  const aggiornato = new Date().toISOString();
  await salvaDato(io, 'specchio_bloccati', { aggiornato, dati: elencoBloccati(blocchi) });
  await salvaDato(io, 'specchio_periodi_blocco', { aggiornato, dati: elencoPeriodi(blocchi) });
}

function trova(blocchi, { username, id }) {
  const n = nomeDi(username);
  if (n && blocchi.has(n)) return n;
  const cercato = idDi(id);
  if (!cercato) return n || null;
  for (const [nome, v] of blocchi) if (idVisibile(nome, v) === cercato || v.id === cercato) return nome;
  if (cercato.startsWith('nome:')) return nomeDi(cercato.slice(5)) || null;
  return n || null;
}

// Blocca: nuovo periodo aperto (se non c'e' gia'). numeroChat = a che numero d'ordine e' la chat diretta adesso.
export function bloccaSulDispositivo(utente, numeroChat = 0) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    const n = nomeDi(utente?.username);
    if (!io || !n || n === io) return false;
    const blocchi = await carica(io);
    const voce = blocchi.get(n) || { id: null, periodi: [] };
    if (!voce.id && idDi(utente?.id) && !String(utente.id).startsWith('nome:')) voce.id = idDi(utente.id);
    if (!attivo(voce)) voce.periodi = [...voce.periodi, { da: numero(numeroChat) ?? 0, a: null }].slice(-MAX_PERIODI);
    blocchi.set(n, voce);
    await salva(io, blocchi);
    return true;
  });
}

// Sblocca: chiude il periodo aperto. I messaggi scritti durante il blocco restano nascosti.
export function sbloccaSulDispositivo(utente, numeroChat = 0) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io) return false;
    const blocchi = await carica(io);
    const n = trova(blocchi, utente || {});
    const voce = n ? blocchi.get(n) : null;
    if (!voce || !attivo(voce)) return false;
    voce.periodi = voce.periodi.map((p) => (p.a === null ? { da: p.da, a: Math.max(p.da, numero(numeroChat) ?? p.da) } : p));
    await salva(io, blocchi);
    return true;
  });
}

// Bloccati adesso, nella forma di GET /users/blocked ({ id, username }).
export function bloccatiSulDispositivo() {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    return io ? elencoBloccati(await carica(io)) : [];
  });
}

// Tutti i periodi, nella forma di GET /users/block-periods.
export function periodiSulDispositivo() {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    return io ? elencoPeriodi(await carica(io)) : [];
  });
}

// Importazione una tantum dal server: periodi (GET /users/block-periods) e, se c'e', l'elenco con gli id
// (GET /users/blocked). Solo i nomi che il dispositivo non conosce: quello che c'e' qui vince.
export function importaBlocchiDalServer(periodi, bloccati = []) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io) return false;
    const blocchi = await carica(io);
    const nuovi = new Map();
    for (const p of Array.isArray(periodi) ? periodi : []) {
      const n = nomeDi(p?.username);
      if (!n || n === io || blocchi.has(n)) continue;
      const voce = nuovi.get(n) || { id: null, periodi: [] };
      const attivoOra = typeof p.attivo === 'boolean' ? p.attivo : numero(p.al_seq) === null;
      voce.periodi.push({ da: numero(p.dal_seq) ?? 0, a: attivoOra ? null : (numero(p.al_seq) ?? numero(p.dal_seq) ?? 0) });
      nuovi.set(n, voce);
    }
    for (const b of Array.isArray(bloccati) ? bloccati : []) {
      const n = nomeDi(b?.username);
      if (!n || n === io || blocchi.has(n)) continue;
      const voce = nuovi.get(n) || { id: null, periodi: [{ da: 0, a: null }] };
      voce.id = idDi(b.id);
      nuovi.set(n, voce);
    }
    for (const [n, v] of nuovi) blocchi.set(n, pulita(v));
    await salva(io, blocchi);
    return true;
  });
}

export async function blocchiImportati() {
  const io = utenteCorrenteNomi();
  if (!io) return true;
  const dato = await leggiDato(io, VOCE_IMPORTATI);
  return Boolean(dato && dato.fatto);
}

export async function segnaBlocchiImportati() {
  const io = utenteCorrenteNomi();
  return io ? salvaDato(io, VOCE_IMPORTATI, { fatto: true }) : false;
}
