// src/utils/busteSigillate.js
//
// Palacan - METADATI A2.2-A2.4: scambio delle chiavi di stanza in busta sigillata.
//
// Chi manda una chiave di stanza a un altro utente la chiude nella "busta" del destinatario (A2.1):
// mittente, chiave d'identita' del mittente, identificativo e contenuto Olm stanno DENTRO. Il server vede solo
// il destinatario. Schema del sigillo: chiave X25519 usa e getta + HKDF-SHA256 (sale = pubblica usa e getta ||
// pubblica del destinatario, info "palacan-busta-v1") + AES-256-GCM (dati autenticati "palacan-busta-v1").
// Formato (base64): 0x01 | pubblica usa e getta (32) | nonce (12) | cifrato + tag (16).
//
// SICUREZZA: il nome del mittente dentro la busta lo scrive il mittente stesso. Chi riceve verifica che la
// chiave d'identita' usata sia quella PUBBLICATA per quel nome (/keys/query, che non consuma chiavi usa e
// getta): altrimenti un utente potrebbe dichiararsi qualcun altro e fargli attribuire dei messaggi (3.1).
// L'identificativo dentro la busta e' un codice casuale (quello di sempre rivela stanza e nomi): questo modulo
// lo ricorda e traduce la conferma di ricezione nell'identificativo di sempre.
// Senza busta del destinatario, o verso i propri dispositivi, o se qualcosa va storto: il modo di oggi.

import { sendToDevice, sendMessage } from '../wsClient';
import { impostaDopoReset } from '../wsClient';  // [palacan-m6c]
import * as apiService from '../apiService';
import { bustaSupportata, bustaPubblica, chiavePrivataBusta, semeBustaPq } from './busta';  // [palacan-cl2f] semeBustaPq
import Olm from '../crypto/olm.js';  // [palacan-cl2f] busta ibrida
import { valutaBusta } from './bustaFirmata';  // [palacan-cl2g]
import { segretoConfermato } from './segretiStanze';  // [palacan-m6a3]
import { nomeLocale } from './nomiStanze';  // [palacan-m6a3]

// [palacan-m6a3] buste che si aprono: chiavi di stanza e inviti ai gruppi privati (id della chat, segreto, nome)
const TIPI_SIGILLATI = new Set(['m.room_key', 'palacan.invito']);
TIPI_SIGILLATI.add('palacan.ingresso');  // [palacan-m6a5d1] invito accettato: busta a chi ha invitato
// [palacan-m6b] anche la richiesta di chiavi mancanti e le chiavi inoltrate tra membri (N5): sul canale anonimo della chat
// non passano to_device in chiaro, e cosi' il server non vede chi chiede chiavi a chi ne' per quale chat
TIPI_SIGILLATI.add('m.room_key_request');
TIPI_SIGILLATI.add('m.forwarded_room_key');
TIPI_SIGILLATI.add('palacan.contatto');  // [palacan-m6d2] richiesta di contatto e risposta (utils/richiesteContatto.js)
const TIPI_IN_BUSTA = new Set(['m.room_key', 'm.room_key_request', 'm.forwarded_room_key']);

const ETICHETTA = new TextEncoder().encode('palacan-busta-v1');
const VERSIONE = 1;
// La busta di un destinatario si ricorda pochi secondi (giusto un giro di invii): se lui la cambia
// (browser nuovo, dati cancellati), chi gli manda chiavi deve usare subito quella nuova, o lui non potrebbe aprirle.
const DURATA_BUSTA = 15 * 1000;
const DURATA_SENZA_BUSTA = 60 * 1000;
// [palacan-m6c] busta che c'e' ma senza una firma valida della chiave principale (di solito un browser appena ripristinato
// che non l'ha ancora firmata): si ricontrolla dopo pochi secondi. Con la chat anonima una chiave di stanza senza
// busta non parte, e un minuto di attesa lasciava i messaggi illeggibili.
const DURATA_BUSTA_RIFIUTATA = 5 * 1000;
const MASSIMO_CONFERME = 2000;

const cacheBuste = new Map(); // destinatario -> { chiave | null, scade }
const rifiutate = new Set(); // [palacan-cl2g2] destinatari con una busta senza firma valida (all'ultima lettura)
const verificati = new Map(); // `${utente}|${chiave}` -> true
const conferme = new Map(); // codice casuale -> identificativo di sempre

// Solo per i test: dimentica le buste dei destinatari e le verifiche gia' fatte.
export function _azzeraCache() {
  cacheBuste.clear();
  rifiutate.clear();  // [palacan-cl2g2]
  verificati.clear();
}

function base64(bytes) {
  let testo = '';
  for (const b of bytes) testo += String.fromCharCode(b);
  return btoa(testo);
}

function daBase64(testo) {
  return Uint8Array.from(atob(String(testo || '')), (c) => c.charCodeAt(0));
}

async function chiaveSimmetrica(condiviso, pubblicaUsaEGetta, pubblicaDestinatario) {
  const materiale = await crypto.subtle.importKey('raw', condiviso, 'HKDF', false, ['deriveKey']);
  const sale = new Uint8Array(64);
  sale.set(pubblicaUsaEGetta, 0);
  sale.set(pubblicaDestinatario, 32);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: sale, info: ETICHETTA },
    materiale,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function sigillaV1(pubblicaDestinatarioB64, oggetto) {
  const pubblicaDestinatario = daBase64(pubblicaDestinatarioB64);
  if (pubblicaDestinatario.length !== 32) throw new Error('busta del destinatario non valida');
  const destinatario = await crypto.subtle.importKey('raw', pubblicaDestinatario, { name: 'X25519' }, false, []);
  const usaEGetta = await crypto.subtle.generateKey({ name: 'X25519' }, true, ['deriveBits']);
  const pubblicaUsaEGetta = new Uint8Array(await crypto.subtle.exportKey('raw', usaEGetta.publicKey));
  const condiviso = await crypto.subtle.deriveBits({ name: 'X25519', public: destinatario }, usaEGetta.privateKey, 256);
  const chiave = await chiaveSimmetrica(condiviso, pubblicaUsaEGetta, pubblicaDestinatario);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const cifrato = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: ETICHETTA },
    chiave,
    new TextEncoder().encode(JSON.stringify(oggetto)),
  ));
  const uscita = new Uint8Array(1 + 32 + 12 + cifrato.length);
  uscita[0] = VERSIONE;
  uscita.set(pubblicaUsaEGetta, 1);
  uscita.set(nonce, 33);
  uscita.set(cifrato, 45);
  return base64(uscita);
}

// [palacan-cl2f] Busta IBRIDA (v2): la busta X25519 di sempre (v1) chiusa DENTRO una busta ML-KEM-768 (pq_sigilla, la
// stessa delle chiavi di stanza), legata alla chiave X25519 del destinatario. Per aprirla bisogna rompere X25519 E
// ML-KEM: chi registra oggi il traffico non legge un domani ne' il mittente nascosto ne' il nome di un gruppo.
// Formato: "2:" + busta ML-KEM in base64 ("2:" non e' base64: non si confonde con la v1).
export const PREFISSO_V2 = '2:';
const contestoV2 = (pubblicaX25519) => `palacan-busta-v2|${String(pubblicaX25519 || '').trim()}`;

export async function sigilla(pubblicaDestinatarioB64, oggetto, pubblicaPq = null) {
  const v1 = await sigillaV1(pubblicaDestinatarioB64, oggetto);
  if (!pubblicaPq) return v1;
  await Olm.init();
  return PREFISSO_V2 + Olm.pq_sigilla(String(pubblicaPq).trim(), contestoV2(pubblicaDestinatarioB64), v1);
}

async function apriSigilloV1(username, testo) {
  const dati = daBase64(testo);
  if (dati[0] !== VERSIONE || dati.length < 1 + 32 + 12 + 16) throw new Error('formato della busta non riconosciuto');
  const pubblicaUsaEGetta = dati.slice(1, 33);
  const nonce = dati.slice(33, 45);
  const cifrato = dati.slice(45);
  const privata = await chiavePrivataBusta(username);
  const pubblicaMia = daBase64(await bustaPubblica(username));
  const usaEGetta = await crypto.subtle.importKey('raw', pubblicaUsaEGetta, { name: 'X25519' }, false, []);
  const condiviso = await crypto.subtle.deriveBits({ name: 'X25519', public: usaEGetta }, privata, 256);
  const chiave = await chiaveSimmetrica(condiviso, pubblicaUsaEGetta, pubblicaMia);
  const chiaro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce, additionalData: ETICHETTA }, chiave, cifrato);
  return JSON.parse(new TextDecoder().decode(chiaro));
}

export async function apriSigillo(username, testo) {
  const t = String(testo || '');
  if (t.startsWith(PREFISSO_V2)) {  // [palacan-cl2f]
    await Olm.init();
    const interno = Olm.pq_apri(await semeBustaPq(username), contestoV2(await bustaPubblica(username)), t.slice(PREFISSO_V2.length));
    return apriSigilloV1(username, interno);
  }
  return apriSigilloV1(username, t);
}

// [palacan-cl2f] chiavi della busta di un utente: { chiave (X25519), pq (ML-KEM-768 o null) } oppure null
// [palacan-cl2g] "io" (chi scrive): serve a riconoscere la chiave principale gia' ricordata del destinatario
export async function chiaviBustaDi(destinatario, token, io = null) {
  let leggiEntrambe = null;
  try {
    leggiEntrambe = typeof apiService.getBustaKeys === 'function' ? apiService.getBustaKeys : null;
  } catch (_) {
    leggiEntrambe = null; // apiService finto dei test vecchi, senza getBustaKeys
  }
  if (leggiEntrambe) {
    const v = await leggiEntrambe(destinatario, token);
    if (!v || !v.chiave) return null;
    // [palacan-cl2g] busta firmata dalla chiave principale del destinatario (se ne ha una): altrimenti non si usa
    const esito = await valutaBusta({ io, utente: destinatario, chiave: v.chiave, pq: v.pq || null, firma: v.firma || null, principale: v.principale || null });
    if (esito === 'rifiutata') {
      console.warn(`⚠️ [busta] busta di ${destinatario} senza una firma valida della sua chiave principale: non si usa`);
      rifiutate.add(destinatario);  // [palacan-cl2g2]
      return null;
    }
    rifiutate.delete(destinatario);  // [palacan-cl2g2]
    return { chiave: v.chiave, pq: v.pq || null };
  }
  const chiave = await apiService.getBustaKey(destinatario, token);
  return chiave ? { chiave, pq: null } : null;
}

async function bustaDi(destinatario, token, io = null) {  // [palacan-cl2g] io
  const voce = cacheBuste.get(destinatario);
  if (voce && voce.scade > Date.now()) return voce.chiavi;
  const chiavi = await chiaviBustaDi(destinatario, token, io);
  cacheBuste.set(destinatario, { chiavi, scade: Date.now() + (chiavi ? DURATA_BUSTA
    : (rifiutate.has(destinatario) ? DURATA_BUSTA_RIFIUTATA : DURATA_SENZA_BUSTA)) });  // [palacan-m6c]
  return chiavi;
}

function codiceCasuale() {
  return `k-${Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

// Conferma di ricezione: dal codice casuale all'identificativo di sempre (una sola volta). null se non e' nostro.
export function idOriginaleConferma(id) {
  if (!id || !conferme.has(String(id))) return null;
  const originale = conferme.get(String(id));
  conferme.delete(String(id));
  return originale;
}

// Al posto di sendToDevice per le chiavi di stanza verso ALTRI utenti.
export async function inviaChiaveDiStanza(mittente, token, parametri) {
  try {
    if (parametri && TIPI_IN_BUSTA.has(parametri.eventType) && mittente && token  // [palacan-m6b]
        && parametri.targetUsername && parametri.targetUsername !== mittente && (await bustaSupportata())) {
      const chiavi = await bustaDi(parametri.targetUsername, token, mittente);  // [palacan-cl2g]
      if (chiavi) {
        const codice = codiceCasuale();
        const busta = await sigilla(chiavi.chiave, {
          v: 1,
          sender: mittente,
          sender_key: parametri.senderKey || parametri.content?.sender_key || null,
          event_type: parametri.eventType,  // [palacan-m6b] m.room_key, m.room_key_request o m.forwarded_room_key
          client_msg_id: codice,
          algorithm: parametri.algorithm || null,
          content: parametri.content,
        }, chiavi.pq);  // [palacan-cl2f] busta ibrida se il destinatario ha la chiave ML-KEM
        conferme.set(codice, parametri.clientMsgId || null);
        while (conferme.size > MASSIMO_CONFERME) conferme.delete(conferme.keys().next().value);
        return sendMessage({
          _conferma: codice,  // [palacan-m6c] per la ricevuta della consegna anonima (resta sul dispositivo)
          type: 'to_device',
          event_type: 'm.sealed',
          eventType: 'm.sealed',
          target_username: parametri.targetUsername,
          targetUsername: parametri.targetUsername,
          content: { busta },
        });
      }
    }
  } catch (_) {
    /* qualunque problema: il modo di oggi */
  }
  return sendToDevice(parametri);
}

async function mittenteVerificato(utente, chiaveIdentita, token) {
  const voce = `${utente}|${chiaveIdentita}`;
  if (verificati.has(voce)) return true;
  const risposta = await apiService.queryMatrixKeys(utente, token);
  const ok = Boolean(chiaveIdentita) && JSON.stringify(risposta || {}).includes(String(chiaveIdentita));
  if (ok) verificati.set(voce, true);
  return ok;
}

// Apre una busta ricevuta e verifica il mittente dichiarato. Restituisce l'evento come quelli di sempre, o null.
export async function apriBustaRicevuta(username, token, data) {
  try {
    const busta = data?.content?.busta;
    if (!busta || !username) return null;
    const interno = await apriSigillo(username, busta);
    if (!interno || !TIPI_SIGILLATI.has(interno.event_type) || !interno.sender || !interno.sender_key) return null;  // [palacan-m6a3]
    if (interno.sender === username) return null;
    if (!(await mittenteVerificato(interno.sender, interno.sender_key, token))) {
      console.warn('Busta scartata: la chiave del mittente non corrisponde a quella pubblicata');
      return null;
    }
    return {
      ...data,
      type: 'to_device',
      event_type: interno.event_type,  // [palacan-m6a3] m.room_key oppure palacan.invito
      eventType: interno.event_type,
      sender: interno.sender,
      sender_username: interno.sender,
      senderUsername: interno.sender,
      sender_key: interno.sender_key,
      senderKey: interno.sender_key,
      algorithm: interno.algorithm || null,
      client_msg_id: interno.client_msg_id || null,
      clientMsgId: interno.client_msg_id || null,
      room_id: null,
      roomId: null,
      content: interno.content,
      _sigillata: true,
    };
  } catch (_) {
    return null;
  }
}

// [palacan-cl2g2] La busta di "destinatario" e' stata rifiutata all'ultima lettura (c'e' ma senza firma valida)?
export function bustaInAttesaDiFirma(destinatario) {
  return rifiutate.has(destinatario);
}

// [palacan-m6a3] Chiave d'identita' (curve25519) di questo account, per dichiararsi dentro la busta d'invito: chi la
// apre la confronta con quella pubblicata (come per le chiavi di stanza). La imposta l'app all'accesso.
let chiaveMittente = () => null;
export function impostaChiaveMittente(fn) {
  chiaveMittente = typeof fn === 'function' ? fn : () => null;
}

// [palacan-m6a3] Invito a un gruppo privato in busta sigillata: id della chat, segreto di stanza e nome DENTRO; il
// server vede solo il destinatario. Solo se il segreto e' confermato (chat privata). Mai un'eccezione.
export async function inviaInvitoSigillato(mittente, token, { destinatario, stanza } = {}) {
  try {
    const segreto = segretoConfermato(stanza);
    const senderKey = chiaveMittente();
    if (!mittente || !token || !destinatario || destinatario === mittente || !segreto || !senderKey) return false;
    if (!(await bustaSupportata())) return false;
    const chiavi = await bustaDi(destinatario, token, mittente);
    if (!chiavi) return false;
    const busta = await sigilla(chiavi.chiave, {
      v: 1,
      sender: mittente,
      sender_key: senderKey,
      event_type: 'palacan.invito',
      client_msg_id: codiceCasuale(),
      content: { stanza: String(stanza), segreto, nome: nomeLocale(stanza) || '' },
    }, chiavi.pq);
    sendMessage({
      type: 'to_device',
      event_type: 'm.sealed',
      eventType: 'm.sealed',
      target_username: destinatario,
      targetUsername: destinatario,
      content: { busta },
    });
    return true;
  } catch (_) {
    return false;
  }
}

// [palacan-m6a5d1] Invito accettato: busta sigillata "palacan.ingresso" a chi ci ha invitato, con il solo id della chat.
// Il server vede solo il destinatario. Chi l'aveva invitato ci aggiunge allo stato firmato del gruppo. Mai un'eccezione.
export async function inviaIngressoSigillato(mittente, token, { destinatario, stanza } = {}) {
  try {
    const senderKey = chiaveMittente();
    if (!mittente || !token || !destinatario || destinatario === mittente || !stanza || !senderKey) return false;
    if (!(await bustaSupportata())) return false;
    const chiavi = await bustaDi(destinatario, token, mittente);
    if (!chiavi) return false;
    const busta = await sigilla(chiavi.chiave, {
      v: 1,
      sender: mittente,
      sender_key: senderKey,
      event_type: 'palacan.ingresso',
      client_msg_id: codiceCasuale(),
      content: { stanza: String(stanza) },
    }, chiavi.pq);
    sendMessage({
      type: 'to_device',
      event_type: 'm.sealed',
      eventType: 'm.sealed',
      target_username: destinatario,
      targetUsername: destinatario,
      content: { busta },
    });
    return true;
  } catch (_) {
    return false;
  }
}

// [palacan-m6d2] Richiesta di contatto (o risposta) in busta sigillata "palacan.contatto": chi la manda, l'azione e la sua chiave
// di recapito stanno DENTRO; il server vede solo il destinatario (e, con la consegna anonima, nemmeno chi la manda).
// false se il destinatario non ha (ancora) una busta firmata. Mai un'eccezione.
export async function inviaContattoSigillato(mittente, token, { destinatario, contenuto } = {}) {
  try {
    const senderKey = chiaveMittente();
    if (!mittente || !token || !destinatario || destinatario === mittente || !contenuto || !senderKey) return false;
    if (!(await bustaSupportata())) return false;
    const chiavi = await bustaDi(destinatario, token, mittente);
    if (!chiavi) return false;
    const busta = await sigilla(chiavi.chiave, {
      v: 1,
      sender: mittente,
      sender_key: senderKey,
      event_type: 'palacan.contatto',
      client_msg_id: codiceCasuale(),
      content: contenuto,
    }, chiavi.pq);
    sendMessage({
      type: 'to_device',
      event_type: 'm.sealed',
      eventType: 'm.sealed',
      target_username: destinatario,
      targetUsername: destinatario,
      content: { busta },
    });
    return true;
  } catch (_) {
    return false;
  }
}

// [palacan-m6a5d2a] Una busta da ripetere (invito, avviso d'ingresso) rilegge subito la chiave del destinatario: se
// all'ultimo giro non era ancora firmata, la risposta negativa resterebbe ricordata per un minuto.
export function dimenticaBustaDi(destinatario) {
  cacheBuste.delete(destinatario);
}

// [palacan-m6a5d3b] Busta di migrazione: la scrive il SERVER (backend/utils/busta_migrazione.py) quando toglie le iscrizioni delle
// chat private, per chi non ha aperto l'app nel periodo di transizione. Stesso sigillo v1 (X25519 + HKDF + AES-GCM),
// chiusa con la nostra chiave busta; dentro: l'elenco delle nostre chat private di prima (identificativo, tipo, e con
// chi per le dirette). Nessun mittente da verificare e nessun segreto: senza segreto una chat non si apre, quindi una
// busta falsa potrebbe al massimo aggiungere voci inutili. Restituisce l'elenco, o null se non e' una busta di migrazione.
const FORMA_STANZA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function apriBustaMigrazione(username, data) {
  try {
    const busta = data?.content?.busta;
    if (!busta || !username) return null;
    const interno = await apriSigillo(username, busta);
    if (!interno || interno.event_type !== 'palacan.migrazione' || interno.per !== username) return null;
    const stanze = Array.isArray(interno.content?.stanze) ? interno.content.stanze : [];
    return stanze
      .filter((s) => s && FORMA_STANZA.test(String(s.id || '')))
      .slice(0, 5000)
      .map((s) => ({
        id: String(s.id),
        tipo: s.tipo === 'direct' ? 'direct' : 'consumer',
        con: s.tipo === 'direct' && typeof s.con === 'string' && s.con.trim() ? s.con.trim().slice(0, 100) : null,
      }));
  } catch (_) {
    return null;
  }
}

// [palacan-m6c] session_reset ricevuto: la prossima busta per chi l'ha mandato rilegge la sua chiave (browser nuovo = busta
// nuova; con quella ricordata la chiave di stanza o la risposta N5 andavano perse). Mai un'eccezione al caricamento.
try {
  impostaDopoReset((chi) => dimenticaBustaDi(chi));
} catch (_) {
  /* nei test con wsClient finto */
}
