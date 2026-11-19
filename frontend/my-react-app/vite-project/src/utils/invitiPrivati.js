// src/utils/invitiPrivati.js  [palacan-m6a3]
//
// Blocco M, fase M6a3: inviti ai gruppi privati come buste sigillate nella casella dell'invitato.
// Chi invita manda, insieme all'invito di oggi, una busta sigillata (busteSigillate.inviaInvitoSigillato) con l'id
// della chat, il segreto di stanza e il nome: il server vede solo il destinatario della busta, non chi invita ne' in
// quale chat. L'invitato la conserva qui, cifrata sul dispositivo (cronologiaLocale, voce "inviti_privati").
// Quando accetta, l'app impara il segreto e il nome dalla busta: entra con il gettone, senza aspettare le chiavi.
// In questo passo l'invito del server resta (accettazione e iscrizione come oggi); dal taglio M6a5 bastera' la busta.

import { salvaDato, leggiDato } from './cronologiaLocale';
import { utenteCorrenteNomi, imparaNomeStanza } from './nomiStanze';
import { imparaSegretoStanza } from './segretiStanze';
import { inviaIngressoSigillato } from './busteSigillate';  // [palacan-m6a5d1]
import { dimenticaBustaDi } from './busteSigillate';  // [palacan-m6a5d2a]
import { aggiungiAStatoGruppo } from './statoGruppo';  // [palacan-m6a5d1]

export const VOCE_INVITI = 'inviti_privati';
const MAX_INVITI = 200;
const FORMA_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let utente = null;
let inviti = new Map(); // stanza -> { da, segreto, nome, ordine }
let caricamento = null;

function avvisa() {
  try {
    window.dispatchEvent(new CustomEvent('palacan:inviti-cambiati'));
  } catch (_) {
    /* ambiente senza window (prove) */
  }
}

async function pronto() {
  const io = utenteCorrenteNomi();
  if (!io) return false;
  if (io !== utente) {
    utente = io;
    inviti = new Map();
    caricamento = (async () => {
      const salvati = await leggiDato(io, VOCE_INVITI);
      if (salvati && typeof salvati === 'object' && !Array.isArray(salvati)) {
        for (const [id, v] of Object.entries(salvati)) if (FORMA_ID.test(id) && v && typeof v === 'object') inviti.set(id, v);
      }
    })().catch(() => {});
  }
  await caricamento;
  return utente === io;
}

async function salva() {
  if (utente) await salvaDato(utente, VOCE_INVITI, Object.fromEntries(inviti));
}

// Busta d'invito aperta e verificata (mittente con la sua chiave pubblicata): si conserva fino alla risposta.
export async function registraInvitoPrivato(da, contenuto) {
  const stanza = String(contenuto?.stanza ?? '').trim();
  const segreto = typeof contenuto?.segreto === 'string' ? contenuto.segreto : null;
  if (!da || !FORMA_ID.test(stanza) || !(await pronto()) || da === utente) return false;
  const nome = typeof contenuto?.nome === 'string' ? contenuto.nome.trim().slice(0, 100) : '';
  inviti.set(stanza, { da: String(da), segreto, nome, ordine: Date.now() });
  if (inviti.size > MAX_INVITI) {
    const vecchi = Array.from(inviti.entries()).sort((a, b) => (a[1].ordine || 0) - (b[1].ordine || 0));
    for (const [id] of vecchi.slice(0, inviti.size - MAX_INVITI)) inviti.delete(id);
  }
  await salva();
  avvisa();
  return true;
}

export async function invitoPrivato(roomId) {
  if (!(await pronto())) return null;
  const v = inviti.get(String(roomId ?? '').trim());
  return v ? { ...v } : null;
}

// Accettato: segreto e nome dalla busta, l'invito sparisce.
// [palacan-m6a5d1] con il token: busta "palacan.ingresso" a chi ha invitato, che ci mette nello stato firmato
export async function accettaInvitoPrivato(roomId, { token = null, avvisaChiInvita = inviaIngressoSigillato } = {}) {
  const id = String(roomId ?? '').trim();
  if (!(await pronto()) || !inviti.has(id)) return false;
  const v = inviti.get(id);
  if (v.segreto) await imparaSegretoStanza(id, v.segreto);
  if (v.nome) imparaNomeStanza(id, v.nome);
  if (token && v.da) Promise.resolve(avvisaChiInvita(utente, token, { destinatario: v.da, stanza: id })).catch(() => false);  // [palacan-m6a5d1]
  if (v.da) ingressiInAttesa.set(id, { da: v.da, ultimo: 0, volte: 0 });  // [palacan-m6a5d2a] si ripete finche' non ci aggiungono
  inviti.delete(id);
  await salva();
  avvisa();
  return true;
}

export async function rifiutaInvitoPrivato(roomId) {
  const id = String(roomId ?? '').trim();
  if (!(await pronto()) || !inviti.delete(id)) return false;
  await salva();
  avvisa();
  return true;
}

export function dimenticaInvitiPrivati() {
  inviti = new Map();
  utente = null;
  caricamento = null;
}

// [palacan-m6a5d1] Inviti MANDATI da questo dispositivo (stanza -> persone invitate), cifrati sul dispositivo (voce
// "inviti_mandati"). Chi accetta lo dice con una busta sigillata ("palacan.ingresso"); solo se l'avevamo invitato davvero
// lo aggiungiamo allo stato firmato del gruppo: nessuno entra (e riceve chiavi) senza invito e senza aver accettato.
export const VOCE_MANDATI = 'inviti_mandati';
const MAX_MANDATI = 500;
let mandati = new Map(); // stanza -> { persone: [nomi], ordine }
let utenteMandati = null;
let caricamentoMandati = null;

async function mandatiPronti() {
  const io = utenteCorrenteNomi();
  if (!io) return false;
  if (io !== utenteMandati) {
    utenteMandati = io;
    mandati = new Map();
    caricamentoMandati = (async () => {
      const salvati = await leggiDato(io, VOCE_MANDATI);
      if (salvati && typeof salvati === 'object' && !Array.isArray(salvati)) {
        for (const [id, v] of Object.entries(salvati)) {
          if (FORMA_ID.test(id) && v && Array.isArray(v.persone)) mandati.set(id, { persone: v.persone.map(String), ordine: v.ordine || 0 });
        }
      }
    })().catch(() => {});
  }
  await caricamentoMandati;
  return utenteMandati === io;
}

async function salvaMandati() {
  if (utenteMandati) await salvaDato(utenteMandati, VOCE_MANDATI, Object.fromEntries(mandati));
}

export async function registraInvitoMandato(roomId, invitato) {
  const stanza = String(roomId ?? '').trim();
  const chi = String(invitato ?? '').trim();
  if (!FORMA_ID.test(stanza) || !chi || !(await mandatiPronti()) || chi === utenteMandati) return false;
  const voce = mandati.get(stanza) || { persone: [], ordine: 0 };
  if (!voce.persone.includes(chi)) voce.persone = voce.persone.concat([chi]).slice(-200);
  voce.ordine = Date.now();
  mandati.set(stanza, voce);
  if (mandati.size > MAX_MANDATI) {
    const vecchi = Array.from(mandati.entries()).sort((a, b) => (a[1].ordine || 0) - (b[1].ordine || 0));
    for (const [id] of vecchi.slice(0, mandati.size - MAX_MANDATI)) mandati.delete(id);
  }
  await salvaMandati();
  return true;
}

export async function invitoMandato(roomId, invitato) {
  if (!(await mandatiPronti())) return false;
  const voce = mandati.get(String(roomId ?? '').trim());
  return Boolean(voce && voce.persone.includes(String(invitato ?? '').trim()));
}

// Busta "palacan.ingresso" aperta e verificata (mittente con la sua chiave pubblicata): se l'avevamo invitato, entra
// nello stato. Restituisce true se e' entrato (o c'era gia').
export async function ammettiIngresso(da, contenuto, { token = null, aggiungi = aggiungiAStatoGruppo } = {}) {
  const stanza = String(contenuto?.stanza ?? '').trim();
  const chi = String(da ?? '').trim();
  if (!chi || !FORMA_ID.test(stanza) || !(await invitoMandato(stanza, chi))) return false;
  const entrato = await aggiungi({ roomId: stanza, nuovo: chi, token });
  console.log(`📥 [M6a5d2a] avviso d'ingresso ricevuto: ${entrato ? 'aggiunto allo stato del gruppo' : 'non aggiunto'}`);
  if (entrato) {
    const voce = mandati.get(stanza);
    voce.persone = voce.persone.filter((p) => p !== chi);
    if (voce.persone.length) mandati.set(stanza, voce); else mandati.delete(stanza);
    await salvaMandati();
  }
  return entrato;
}

export function dimenticaInvitiMandati() {
  mandati = new Map();
  utenteMandati = null;
  caricamentoMandati = null;
}

// [palacan-m6a5d2a] Inviti ricevuti in busta, per la lista degli inviti in attesa (anche senza l'invito del server).
export async function elencoInvitiPrivati() {
  if (!(await pronto())) return [];
  return Array.from(inviti.entries())
    .sort((a, b) => (b[1].ordine || 0) - (a[1].ordine || 0))
    .map(([stanza, v]) => ({ stanza, da: v.da, nome: v.nome || '' }));
}

// [palacan-m6a5d2a] Avvisi d'ingresso in attesa (stanza -> chi ci ha invitato): la busta puo' perdersi (WebSocket che
// cambia stanza proprio in quel momento). Finche' lo stato firmato non ci contiene, l'app la ripete: non piu' di una
// volta ogni tre secondi, al massimo 30 volte. Il primo ripetuto parte subito (di solito con il WebSocket gia' aperto).
const ingressiInAttesa = new Map();
const PAUSA_INGRESSO_MS = 3000;
const MAX_INGRESSI = 30;

export async function ripetiIngresso(roomId, token, { avvisaChiInvita = inviaIngressoSigillato, ora = Date.now() } = {}) {
  const id = String(roomId ?? '').trim();
  const v = ingressiInAttesa.get(id);
  if (!v || !token || !utente) return false;
  if (ora - v.ultimo < PAUSA_INGRESSO_MS) return false;
  v.ultimo = ora;
  v.volte += 1;
  if (v.volte > MAX_INGRESSI) {
    ingressiInAttesa.delete(id);
    return false;
  }
  dimenticaBustaDi(v.da);
  const partito = Boolean(await Promise.resolve(avvisaChiInvita(utente, token, { destinatario: v.da, stanza: id })).catch(() => false));
  console.log(`📨 [M6a5d2a] avviso d'ingresso ripetuto (${v.volte}): ${partito ? 'partito' : 'non partito'}`);
  return partito;
}

export function ingressoConfermato(roomId) {
  ingressiInAttesa.delete(String(roomId ?? '').trim());
}
