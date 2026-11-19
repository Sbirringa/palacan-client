// src/utils/consegnaAnonima.js  [palacan-m6c]
//
// Blocco M, fase M6c: consegna anonima delle buste sigillate (come il "sealed sender" di Signal).
// Una busta sigillata (chiave di stanza, invito, richiesta o risposta di chiavi) verso chi ci ha dato la sua chiave di
// recapito (A4.4c: viaggia dentro le chiavi di stanza, la conoscono solo i membri delle sue chat) parte con
// POST /recapito/busta SENZA accesso utente: il server controlla solo che la chiave corrisponda all'impronta del
// destinatario e non sa chi la manda. Senza la chiave di recapito del destinatario, o se il server non risponde, la
// busta parte come prima (canale di presenza). Mai un'eccezione.
import * as apiService from '../apiService';
import { chiaveRecapitoDi } from './recapito';

function sigillata(messaggio) {
  return Boolean(messaggio) && messaggio.type === 'to_device'
    && (messaggio.event_type || messaggio.eventType) === 'm.sealed';
}

/**
 * Prova la consegna anonima. true se e' partita (l'esito arriva dopo: se fallisce si chiama ripiego(messaggio)),
 * false se non si puo' (nessuna chiave di recapito, non e' una busta): allora la busta va mandata come prima.
 */
export function spedisciAnonima(messaggio, ripiego = () => {}, opzioni = {}) {
  try {
    const chiaveDi = opzioni.chiaveDi || chiaveRecapitoDi;
    const api = opzioni.api || apiService;
    if (!sigillata(messaggio)) return false;
    const destinatario = String(messaggio.target_username || messaggio.targetUsername || '').trim();
    const busta = messaggio.content && messaggio.content.busta;
    if (!destinatario || typeof busta !== 'string' || !busta) return false;
    const chiave = chiaveDi(destinatario);
    if (!chiave || typeof api.mandaBustaAnonima !== 'function') return false;
    Promise.resolve()
      .then(() => api.mandaBustaAnonima(destinatario, chiave, busta))
      .then((esito) => {  // [palacan-m6c] esito: { ok, ricevuta } oppure false
        if (!esito) {
          ripiego(messaggio);
          return;
        }
        aspettaRicevuta(esito, messaggio, api);
      })
      .catch(() => ripiego(messaggio));
    return true;
  } catch (_) {
    return false;
  }
}

// [palacan-m6c] Conferma di una busta anonima. Il server non sa chi l'ha mandata, quindi non puo' inoltrare la conferma:
// chi l'ha mandata chiede la ricevuta (GET /recapito/ricevuta/{numero}, senza accesso) per qualche secondo e, quando il
// destinatario l'ha elaborata, passa all'app la conferma come se fosse arrivata dal server ({type:'ack'} con il codice
// casuale della busta: l'app lo traduce nell'identificativo di sempre, idOriginaleConferma). Gestore impostato da wsClient.
// var senza valore iniziale: il gestore puo' arrivare prima che questo modulo finisca di caricarsi (import circolare)
var consegnaConferma;  // eslint-disable-line no-var
export function impostaConfermaAnonima(fn) {
  consegnaConferma = typeof fn === 'function' ? fn : null;
}

export const ATTESE_RICEVUTA_MS = Object.freeze([1500, 3000, 4500, 7000]);

function aspettaRicevuta(esito, messaggio, api) {
  const ricevuta = esito && typeof esito === 'object' ? esito.ricevuta : null;
  const codice = messaggio && messaggio._conferma;
  if (!ricevuta || !codice || typeof api.leggiRicevuta !== 'function') return;
  let passo = 0;
  const prova = () => {
    Promise.resolve()
      .then(() => api.leggiRicevuta(ricevuta))
      .then((confermata) => {
        if (confermata) {
          try {
            consegnaConferma?.({ type: 'ack', event_id: ricevuta, eventId: ricevuta, client_msg_id: codice, clientMsgId: codice });
          } catch (_) {
            /* mai bloccante */
          }
          return;
        }
        if (passo < ATTESE_RICEVUTA_MS.length) setTimeout(prova, ATTESE_RICEVUTA_MS[passo++]);
      })
      .catch(() => {
        if (passo < ATTESE_RICEVUTA_MS.length) setTimeout(prova, ATTESE_RICEVUTA_MS[passo++]);
      });
  };
  setTimeout(prova, ATTESE_RICEVUTA_MS[passo++]);
}
