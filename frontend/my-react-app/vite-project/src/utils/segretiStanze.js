// src/utils/segretiStanze.js
//
// Palacan - METADATI A4.1b: segreto di stanza (la "stanza a chiave") sul dispositivo.
//
// Ogni chat privata ha un segreto di 32 byte che conoscono solo i membri: viaggia cifrato dentro le chiavi di
// stanza (come il nome dell'A3.1) ed e' conservato cifrato nella cronologia del dispositivo. Dal segreto l'app
// ricava da sola il gettone del canale anonimo, senza chiederlo al server (la richiesta GET /room-token rivelava
// che chi la fa e' membro). Formule identiche al backend (A4.1a):
//   gettone      = HMAC-SHA256(segreto, "palacan-accesso-v1") in esadecimale
//   verificatore = SHA-256(gettone in esadecimale) in esadecimale   (l'unica cosa che conserva il server)
// Un segreto si usa e si condivide solo se CONFERMATO: il suo verificatore coincide con quello della stanza
// (quello accettato dal server). Se due membri generano un segreto insieme vince il primo; l'altro lo scarta.

import { salvaDato, leggiDato } from './cronologiaLocale';
import * as apiService from '../apiService';  // [palacan-m6a4] cambio del verificatore

const candidati = new Map(); // [palacan-m6a4] stanza -> segreto arrivato mentre ne vale ancora un altro

const ETICHETTA = new TextEncoder().encode('palacan-accesso-v1');
const segreti = new Map(); // stanza -> { segreto (base64), confermato }
const stanze = new Map(); // stanza -> { privata, verificatore }
let utente = null;
let attesa = null;

function base64(bytes) {
  let testo = '';
  for (const b of new Uint8Array(bytes)) testo += String.fromCharCode(b);
  return btoa(testo);
}

function daBase64(testo) {
  return Uint8Array.from(atob(String(testo || '')), (c) => c.charCodeAt(0));
}

function esadecimale(bytes) {
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

function segretoValido(segreto) {
  try {
    return daBase64(segreto).length === 32;
  } catch (_) {
    return false;
  }
}

export function nuovoSegretoStanza() {
  return base64(crypto.getRandomValues(new Uint8Array(32)));
}

export async function gettoneDa(segreto) {
  const chiave = await crypto.subtle.importKey('raw', daBase64(segreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return esadecimale(await crypto.subtle.sign('HMAC', chiave, ETICHETTA));
}

export async function verificatoreDa(segreto) {
  const gettone = await gettoneDa(segreto);
  return esadecimale(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(gettone)));
}

function salva() {
  if (!utente) return;
  const perChi = utente;
  clearTimeout(attesa);
  attesa = setTimeout(() => { salvaDato(perChi, 'segreti_stanze', Object.fromEntries(segreti)); }, 300);
}

// Confronta il segreto conosciuto con il verificatore della stanza: se coincide lo conferma, se no lo scarta.
async function controlla(id) {
  const voce = segreti.get(id);
  const info = stanze.get(id);
  if (!voce || !info || !info.verificatore) return;
  const verificatore = await verificatoreDa(voce.segreto);
  const attuale = segreti.get(id);
  if (!attuale || attuale.segreto !== voce.segreto) return;
  if (verificatore === info.verificatore) {
    if (!attuale.confermato) {
      segreti.set(id, { segreto: voce.segreto, confermato: true });
      salva();
    }
  } else {
    segreti.delete(id);
    salva();
    // [palacan-m6a4] il segreto e' cambiato (uscita o rimozione): vale quello nuovo, se e' gia' arrivato
    const candidato = candidati.get(id);
    if (candidato) {
      candidati.delete(id);
      segreti.set(id, { segreto: candidato, confermato: false });
      await controlla(id);
    }
  }
}

// [palacan-m6a5d1] Segreto non ancora confermato (invito in busta, segreto nuovo dopo un'uscita) per una chat di cui non
// si conosce il verificatore attuale: il server risponde alla scheda solo con il gettone del verificatore attuale, e la
// scheda lo riporta. Coincide con quello del segreto: si conferma (con controlla, come dall'elenco). Mai un'eccezione.
async function provaConScheda(id, segreto) {
  try {
    if (typeof apiService.getSchedaStanza !== 'function') return false;
    const scheda = await apiService.getSchedaStanza(id, await gettoneDa(segreto));
    const verificatore = scheda && typeof scheda === 'object' ? scheda.verificatore_accesso ?? null : null;
    if (!verificatore || verificatore !== (await verificatoreDa(segreto))) return false;
    stanze.set(id, { ...(stanze.get(id) || {}), privata: true, verificatore });
    await controlla(id);
    return segretoConfermato(id) === segreto;
  } catch (_) {
    return false;
  }
}

// [palacan-m6a5d1] Il gettone di una chat e' stato rifiutato: se e' arrivato un segreto nuovo, si prova quello.
export function riprovaCandidato(roomId) {
  const id = String(roomId || '').trim();
  const candidato = candidati.get(id);
  if (candidato) provaConScheda(id, candidato);
}

// Dall'elenco delle stanze (normalizeRoom): tipo di stanza e verificatore attuale.
export function registraStanzaSegreto(roomId, room) {
  const id = String(roomId || '').trim();
  if (!id || !room || typeof room !== 'object') return;
  stanze.set(id, {
    privata: !(room.is_corporate || room.isCorporate),
    verificatore: room.verificatore_accesso ?? room.verificatoreAccesso ?? null,
  });
  controlla(id).catch(() => {});
}

// Segreto ricevuto dentro una chiave di stanza: si conserva, e si usa solo quando coincide col verificatore.
export async function imparaSegretoStanza(roomId, segreto) {
  const id = String(roomId || '').trim();
  if (!id || !segretoValido(segreto)) return false;
  const gia = segreti.get(id);
  if (gia && gia.segreto === segreto) return false;
  if (gia && gia.confermato) { candidati.set(id, segreto); provaConScheda(id, segreto); return false; }  // [palacan-m6a4] vale se il verificatore cambia [palacan-m6a5d1] o se il server lo accetta gia'
  segreti.set(id, { segreto, confermato: false });
  await controlla(id);
  if (!segretoConfermato(id)) provaConScheda(id, segreto);  // [palacan-m6a5d1] chat che il server non elenca
  return true;
}

export function segretoConfermato(roomId) {
  const voce = segreti.get(String(roomId || '').trim());
  return voce && voce.confermato ? voce.segreto : null;
}

// Il segreto da mettere dentro la chiave di stanza: solo se confermato.
export const segretoDaCondividere = segretoConfermato;

// Stanza privata conosciuta, senza verificatore e senza un segreto nostro: tocca a noi generarlo.
export function daGenerare(roomId) {
  const id = String(roomId || '').trim();
  const info = stanze.get(id);
  return Boolean(info && info.privata && !info.verificatore && !segreti.has(id));
}

// Il server ha accettato il nostro verificatore.
export function confermaSegreto(roomId, segreto, verificatore) {
  const id = String(roomId || '').trim();
  segreti.set(id, { segreto, confermato: true, daCondividere: true });  // [palacan-correzioni-prove] da portare a tutti
  stanze.set(id, { ...(stanze.get(id) || { privata: true }), verificatore });
  salva();
}

// Il server ha gia' un verificatore diverso (ha vinto un altro membro): niente nuovi tentativi finche' l'elenco
// delle stanze non porta il verificatore vero, e il segreto arrivera' con le chiavi.
export function segnaVerificatoreOccupato(roomId) {
  const id = String(roomId || '').trim();
  stanze.set(id, { ...(stanze.get(id) || { privata: true }), verificatore: stanze.get(id)?.verificatore || 'occupato' });
}

export async function impostaUtenteSegreti(username) {
  if (!username) return;
  if (utente && utente !== username) segreti.clear();
  utente = username;
  const salvati = await leggiDato(username, 'segreti_stanze');
  if (salvati && typeof salvati === 'object') {
    for (const [id, voce] of Object.entries(salvati)) {
      if (voce && segretoValido(voce.segreto) && !segreti.has(id)) segreti.set(id, { segreto: voce.segreto, confermato: Boolean(voce.confermato), daCondividere: Boolean(voce.daCondividere) });  // [palacan-correzioni-prove]
    }
  }
  for (const id of segreti.keys()) controlla(id).catch(() => {});
}

export function dimenticaSegreti() {
  clearTimeout(attesa);
  segreti.clear();
  candidati.clear();  // [palacan-m6a4]
  stanze.clear();
  utente = null;
}

// [palacan-metadati-a4.4b] gettone di stanza gia' calcolato, da usare senza attese (autenticazione del WebSocket). La prima
// richiesta per una chat avvia il calcolo e restituisce null; da li' in poi il gettone e' pronto.
const gettoniCalcolati = new Map(); // stanza -> { segreto, gettone }
export function gettoneInMemoria(roomId) {
  const id = String(roomId || '').trim();
  const segreto = segretoConfermato(id);
  if (!segreto) return null;
  const voce = gettoniCalcolati.get(id);
  if (voce && voce.segreto === segreto) return voce.gettone;
  gettoneDa(segreto).then((gettone) => gettoniCalcolati.set(id, { segreto, gettone })).catch(() => {});
  return null;
}

// [palacan-correzioni-prove] segreto appena generato e confermato da noi: la chiave di stanza di quella chat va rinnovata una volta,
// cosi' il segreto (che viaggia nella chiave) arriva anche a chi l'aveva gia' ricevuta prima. Vero una volta sola.
export function segretoDaRinnovare(roomId) {
  const id = String(roomId || '').trim();
  const voce = segreti.get(id);
  if (!voce || !voce.confermato || !voce.daCondividere) return false;
  segreti.set(id, { segreto: voce.segreto, confermato: true });
  salva();
  return true;
}


// [palacan-m6a4] Qualcuno e' uscito o e' stato tolto: segreto nuovo. Il server lo accetta solo con il gettone del
// segreto attuale (vince il primo che ci prova); da li' il segreto nuovo parte con la prossima chiave di stanza, solo a
// chi resta. Restituisce true se il cambio e' riuscito. Mai un'eccezione.
export async function ruotaSegretoStanza(roomId, { cambia = apiService.cambiaVerificatore } = {}) {
  const id = String(roomId || '').trim();
  const vecchio = segretoConfermato(id);
  if (!id || !vecchio || typeof cambia !== 'function') return false;
  try {
    const nuovo = nuovoSegretoStanza();
    const verificatore = await verificatoreDa(nuovo);
    await cambia(id, await gettoneDa(vecchio), verificatore);
    if (segretoConfermato(id) !== vecchio) return false;
    segreti.set(id, { segreto: nuovo, confermato: true, daCondividere: true });
    stanze.set(id, { ...(stanze.get(id) || { privata: true }), verificatore });
    salva();
    return true;
  } catch (_) {
    return false;
  }
}

// [palacan-m6a5d1] Segreto di un gruppo privato appena creato: generato subito (non al primo messaggio), cosi' si puo'
// invitare in busta sigillata anche prima di scrivere. Restituisce true se l'ha generato e il server l'ha accettato.
export async function generaSegretoStanza(roomId, token, { imposta = apiService.setRoomVerifier } = {}) {
  const id = String(roomId || '').trim();
  if (!id || segretoConfermato(id) || typeof imposta !== 'function') return false;
  try {
    const nuovo = nuovoSegretoStanza();
    const verificatore = await verificatoreDa(nuovo);
    await imposta(id, verificatore, token);
    confermaSegreto(id, nuovo, verificatore);
    return true;
  } catch (_) {
    return false;
  }
}

// [palacan-m6a5d2a] Si aspetta la conferma del segreto appena arrivato (invito accettato): la chat compare subito
// nell'elenco. true se ora c'e' un segreto confermato.
export async function confermaSegretoStanza(roomId) {
  const id = String(roomId || '').trim();
  if (!id) return false;
  if (segretoConfermato(id)) return true;
  const voce = segreti.get(id);
  const daProvare = (voce && !voce.confermato && voce.segreto) || candidati.get(id);
  return daProvare ? provaConScheda(id, daProvare) : false;
}

// [palacan-m6b] Chat privata con il WebSocket anonimo (solo gettone di stanza, senza token): serve sapere quali chat
// lo usano, il gettone pronto e un modo per dire "chi" manda il segnale di sessioni azzerate senza che il server lo
// legga. Chi lo manda viaggia cifrato con una chiave ricavata dal segreto della stanza (solo i membri l'hanno):
//   chiave = HMAC-SHA256(segreto, "palacan-reset-v1"), AES-GCM 256, nonce casuale di 12 byte, dati aggiuntivi = id
//   della stanza; il nome e' allungato a 64 byte con zeri, cosi' la lunghezza non dice chi e'.
const ETICHETTA_RESET = new TextEncoder().encode('palacan-reset-v1');
const LUNGHEZZA_CHI = 64;

// Chat privata con il segreto confermato: il suo WebSocket si apre con il solo gettone.
export function stanzaAnonima(roomId) {
  const id = String(roomId || '').trim();
  return Boolean(id && stanze.get(id)?.privata !== false && segretoConfermato(id));
}

// Il gettone della chat, calcolato se serve (null senza un segreto confermato).
export async function gettonePronto(roomId) {
  const segreto = segretoConfermato(roomId);
  return segreto ? gettoneDa(segreto) : null;
}

async function chiaveReset(segreto) {
  const hmac = await crypto.subtle.importKey('raw', daBase64(segreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const grezza = await crypto.subtle.sign('HMAC', hmac, ETICHETTA_RESET);
  return crypto.subtle.importKey('raw', grezza, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

// Il nome di chi manda il segnale, cifrato per i soli membri della chat (base64). null senza segreto o senza nome.
export async function cifraChi(roomId, nome = utente) {
  const id = String(roomId || '').trim();
  const segreto = segretoConfermato(id);
  const chi = new TextEncoder().encode(String(nome || '').trim());
  if (!segreto || chi.length === 0 || chi.length > LUNGHEZZA_CHI) return null;
  const chiaro = new Uint8Array(LUNGHEZZA_CHI);
  chiaro.set(chi);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const cifrato = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: new TextEncoder().encode(id) }, await chiaveReset(segreto), chiaro,
  ));
  const tutto = new Uint8Array(12 + cifrato.length);
  tutto.set(nonce);
  tutto.set(cifrato, 12);
  return base64(tutto);
}

// Il nome dentro un segnale ricevuto, o null (segreto diverso, stanza diversa, dati alterati). Mai un'eccezione.
export async function apriChi(roomId, chi) {
  try {
    const id = String(roomId || '').trim();
    const segreto = segretoConfermato(id);
    if (!segreto || typeof chi !== 'string') return null;
    const tutto = daBase64(chi);
    if (tutto.length !== 12 + LUNGHEZZA_CHI + 16) return null;
    const chiaro = new Uint8Array(await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: tutto.slice(0, 12), additionalData: new TextEncoder().encode(id) }, await chiaveReset(segreto), tutto.slice(12),
    ));
    let fine = chiaro.length;
    while (fine > 0 && chiaro[fine - 1] === 0) fine -= 1;
    const nome = new TextDecoder().decode(chiaro.slice(0, fine)).trim();
    return nome || null;
  } catch (_) {
    return null;
  }
}
