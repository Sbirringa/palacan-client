// src/utils/elencoStanze.js  [palacan-m6a1]
//
// Blocco M, fase M6a1: l'elenco delle chat PRIVATE e le preferenze di ciascuna (preferita, notifiche silenziate, letto
// fino a) vivono sul dispositivo, cifrati nella cronologia locale (cronologiaLocale) e nel backup delle chiavi
// (datiPersonali, voce "elenco_stanze"). Il server non deve sapere quali chat private segui, quali hai tra i preferiti
// o silenziato: preferiti e silenziate delle chat private non gli vengono piu' mandati.
// Le chat aziendali restano come prima (appartenenza ai reparti dichiarata: la gestisce l'amministratore).
// In questo passo il server da' ancora l'elenco: il dispositivo lo ricorda (per il taglio M6a5, quando il server non
// sapra' piu' chi e' in quale chat privata) e alla prima volta importa le preferenze che il server aveva.

import { salvaDato, leggiDato } from './cronologiaLocale';
import { utenteCorrenteNomi } from './nomiStanze';

export const VOCE_ELENCO = 'elenco_stanze';
const MAX_STANZE = 5000;

let utente = null;
let stanze = new Map(); // id -> { privata, tipo, preferita, silenziata, ultimo, letto }
let caricamento = null;
let attesa = null;

const idDi = (stanza) => String((stanza && (stanza.id ?? stanza.room_id ?? stanza.roomId)) ?? '').trim();
const numero = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

// Chat privata = nessuna azienda (stessa regola di invioAnonimo.stanzaPrivata).
export function stanzaPrivata(stanza) {
  return Boolean(stanza) && !stanza.workspace_id && !stanza.workspaceId && !stanza.is_corporate && !stanza.isCorporate;
}

function salva() {
  if (!utente) return;
  const perChi = utente;
  clearTimeout(attesa);
  attesa = setTimeout(() => { salvaDato(perChi, VOCE_ELENCO, Object.fromEntries(stanze)); }, 300);
}

// Carica l'elenco dell'utente attuale (una volta per utente). Senza utente: niente elenco, si lavora come prima.
async function pronto() {
  const io = utenteCorrenteNomi();
  if (!io) return false;
  if (io !== utente) {
    utente = io;
    stanze = new Map();
    caricamento = (async () => {
      const salvato = await leggiDato(io, VOCE_ELENCO);
      if (salvato && typeof salvato === 'object' && !Array.isArray(salvato)) {
        for (const [id, voce] of Object.entries(salvato)) {
          if (id && voce && typeof voce === 'object' && !stanze.has(id)) stanze.set(id, { ...voce });
        }
      }
    })().catch(() => {});
  }
  await caricamento;
  return utente === io;
}

// Elenco ricevuto dal server: ogni chat privata si ricorda; le sue preferenze vengono dal dispositivo.
// Alla prima volta che il dispositivo vede una chat privata, importa preferito / silenziata dal server.
export async function applicaElenco(elenco) {
  if (!Array.isArray(elenco) || !(await pronto())) return elenco;
  let cambiato = false;
  const uscita = elenco.map((stanza) => {
    const id = idDi(stanza);
    if (!id || !stanzaPrivata(stanza)) return stanza;
    const prima = stanze.get(id);
    const voce = prima ? { ...prima } : {
      privata: true,
      preferita: Boolean(stanza.is_favorite ?? stanza.isFavorite),
      silenziata: Boolean(stanza.notifications_muted ?? stanza.notificationsMuted),
      letto: null,
    };
    voce.tipo = stanza.room_kind ?? stanza.roomKind ?? voce.tipo ?? null;
    const ultimo = numero(stanza.ultimo_numero ?? stanza.ultimoNumero);
    if (ultimo !== null) voce.ultimo = ultimo;
    if (!prima || JSON.stringify(prima) !== JSON.stringify(voce)) {
      stanze.set(id, voce);
      cambiato = true;
    }
    return {
      ...stanza,
      is_favorite: Boolean(voce.preferita), isFavorite: Boolean(voce.preferita),
      notifications_muted: Boolean(voce.silenziata), notificationsMuted: Boolean(voce.silenziata),
    };
  });
  if (stanze.size > MAX_STANZE) {
    for (const vecchia of Array.from(stanze.keys()).slice(0, stanze.size - MAX_STANZE)) stanze.delete(vecchia);
  }
  if (cambiato) salva();
  return uscita;
}

// true se la stanza e' una chat privata gia' nota a questo dispositivo (allora le preferenze restano qui).
export async function privataNota(roomId) {
  if (!(await pronto())) return false;
  const voce = stanze.get(String(roomId ?? '').trim());
  return Boolean(voce && voce.privata);
}

// Preferita / silenziata: solo sul dispositivo. Restituisce true se l'ha salvata qui (chat privata nota).
export async function impostaPreferenza(roomId, nome, valore) {
  const id = String(roomId ?? '').trim();
  if (!['preferita', 'silenziata'].includes(nome) || !(await privataNota(id))) return false;
  stanze.set(id, { ...stanze.get(id), [nome]: Boolean(valore) });
  salva();
  return true;
}

// Letto fino all'ultimo numero d'ordine conosciuto (sul dispositivo).
// [palacan-m6a5b] "fino": ultimo numero d'ordine appena chiesto al server con il gettone (piu' recente dell'elenco).
export async function segnaLetta(roomId, fino = null) {
  const id = String(roomId ?? '').trim();
  if (!(await privataNota(id))) return false;
  const voce = stanze.get(id);
  const n = numero(fino);
  const ultimo = n !== null ? Math.max(n, numero(voce.ultimo) ?? n) : voce.ultimo;
  stanze.set(id, { ...voce, ...(ultimo !== null && ultimo !== undefined ? { ultimo } : {}), letto: ultimo ?? voce.letto ?? null });
  salva();
  return true;
}

export function voceElenco(roomId) {
  const voce = stanze.get(String(roomId ?? '').trim());
  return voce ? { ...voce } : null;
}

// Uscita dalla chat: la chat esce dall'elenco del dispositivo.
export async function dimenticaStanza(roomId) {
  const id = String(roomId ?? '').trim();
  if (!(await pronto()) || !stanze.has(id)) return false;
  stanze.delete(id);
  salva();
  return true;
}

// All'uscita dall'account (la cronologia del dispositivo la cancella gia' performLogout).
export function dimenticaElenco() {
  clearTimeout(attesa);
  stanze = new Map();
  utente = null;
  caricamento = null;
}

// [palacan-m6a5b] Le chat private note a questo dispositivo (l'elenco quando il server non le conosce).
export async function stanzePrivateNote() {
  if (!(await pronto())) return [];
  return Array.from(stanze.entries()).filter(([, v]) => v && v.privata).map(([id]) => id);
}

// [palacan-m6a5b] "Nascondi per me" in una chat privata: solo sul dispositivo. true se l'ha salvato qui.
const MAX_NASCOSTI = 1000;
export async function nascondiMessaggio(roomId, messageId) {
  const id = String(roomId ?? '').trim();
  const mid = String(messageId ?? '').trim();
  if (!mid || !(await privataNota(id))) return false;
  const voce = stanze.get(id);
  const nascosti = (Array.isArray(voce.nascosti) ? voce.nascosti : []).filter((x) => x !== mid);
  nascosti.push(mid);
  stanze.set(id, { ...voce, nascosti: nascosti.slice(-MAX_NASCOSTI) });
  salva();
  return true;
}

export function nascostiDi(roomId) {
  const voce = stanze.get(String(roomId ?? '').trim());
  return new Set(voce && Array.isArray(voce.nascosti) ? voce.nascosti.map(String) : []);
}

// Solo per le prove: scrive subito invece di aspettare.
export async function _salvaSubito() {
  clearTimeout(attesa);
  if (utente) await salvaDato(utente, VOCE_ELENCO, Object.fromEntries(stanze));
}

// [palacan-m6a5d2a] Chat private senza iscrizioni sul server (gruppi nati da M6a5d2a, o in cui si e' entrati con la
// sola busta): gli inviti vanno solo in busta sigillata.
export async function segnaSenzaIscrizioni(roomId) {
  const id = String(roomId ?? '').trim();
  if (!(await privataNota(id))) return false;
  const voce = stanze.get(id);
  if (!voce.senza_iscrizioni) {
    stanze.set(id, { ...voce, senza_iscrizioni: true });
    salva();
  }
  return true;
}

export async function senzaIscrizioni(roomId) {
  if (!(await pronto())) return false;
  const voce = stanze.get(String(roomId ?? '').trim());
  return Boolean(voce && voce.privata && voce.senza_iscrizioni);
}

// [palacan-m6a5d2a] Il dispositivo ci ha visti nello stato firmato del gruppo: se poi non ci siamo piu', e' un'uscita o
// una rimozione (la chat esce dall'elenco). Appena accettato un invito, invece, si aspetta chi ci aggiunge.
export function segnaNelloStato(roomId) {
  const id = String(roomId ?? '').trim();
  const voce = stanze.get(id);
  if (!voce || voce.visto_nello_stato) return;
  stanze.set(id, { ...voce, visto_nello_stato: true });
  salva();
}

export function vistoNelloStato(roomId) {
  const voce = stanze.get(String(roomId ?? '').trim());
  return Boolean(voce && voce.visto_nello_stato);
}

// [palacan-m6a5d2b1] Chat diretta: con chi e' (dalla busta d'invito verificata, o da chi l'ha creata). Serve finche' lo
// stato firmato non si sa verificare: la chiave di firma dell'altro arriva con la sua prima chiave di stanza.
export function segnaCon(roomId, nome) {
  const id = String(roomId ?? '').trim();
  const chi = String(nome ?? '').trim();
  const voce = stanze.get(id);
  if (!voce || !voce.privata || !chi || voce.con === chi) return false;
  stanze.set(id, { ...voce, con: chi });
  salva();
  return true;
}

export function conChi(roomId) {
  const voce = stanze.get(String(roomId ?? '').trim());
  return voce && typeof voce.con === 'string' && voce.con ? voce.con : null;
}
