// src/utils/chatDirette.js  [palacan-m6a5d2b1]
//
// Blocco M, fase M6a5d2b1: una chat DIRETTA (1:1) Free la crea l'app, non il server.
// Quando due persone diventano contatti (richiesta accettata, richiesta reciproca, link d'invito), l'app di chi fa
// l'azione genera il segreto di stanza e manda al server solo il verificatore (POST /gruppi-senza-iscrizioni/ con
// "diretta"): il server crea la stanza senza nome, senza creatore, senza iscritti. Il primo stato firmato contiene
// entrambi (l'altro e' un contatto: ha gia' detto di si'), cosi' la prima chiave di stanza va subito anche a lui.
// L'altro riceve l'invito in busta sigillata; la sua app, se la chat e' diretta e chi la manda e' un suo contatto,
// la accetta da sola. Prima di crearne una nuova si cerca una chat diretta gia' esistente con quella persona.
// Le chat aziendali restano come prima (le crea il server: appartenenza dichiarata).

import * as apiService from '../apiService';
import { nuovoSegretoStanza, verificatoreDa, confermaSegreto, gettoneDa } from './segretiStanze';
import { applicaElenco, segnaSenzaIscrizioni, segnaCon } from './elencoStanze';
import { utenteCorrenteNomi } from './nomiStanze';
import { statoInizialeGruppo, aggiungiAStatoGruppo } from './statoGruppo';
import { inviaInvitoSigillato } from './busteSigillate';
import { riprovaBustaInvito } from './nomiInviti';

const FORMA_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const diretta = (s) => Boolean(s) && (s.room_kind || s.roomKind) === 'direct';
const partecipanti = (s) => (Array.isArray(s?.participant_usernames) && s.participant_usernames)
  || (Array.isArray(s?.participantUsernames) && s.participantUsernames) || [];

import { accettataSeInviata } from './richiesteContatto';  // [palacan-m6d2]

// Chat diretta gia' nell'elenco (del server o del dispositivo) con questa persona; altrimenti null.
export async function chatDirettaCon(contatto, token, dip = {}) {
  const elenco = await (dip.elenco || apiService.getRooms)(token);
  return (Array.isArray(elenco) ? elenco : []).find((s) => diretta(s) && partecipanti(s).includes(contatto)) || null;
}

// Trova o crea la chat diretta con un contatto. null se non si puo' (es. utente aziendale: la crea il server).
export async function creaChatDiretta(contatto, token, dip = {}) {
  const chi = String(contatto ?? '').trim();
  const io = (dip.io || utenteCorrenteNomi)();
  if (!chi || !token || !io || chi === io) return null;
  const esistente = await chatDirettaCon(chi, token, dip).catch(() => null);
  if (esistente) return esistente;
  const segreto = nuovoSegretoStanza();
  const verificatore = await verificatoreDa(segreto);
  const stanza = await (dip.crea || apiService.creaStanzaPrivata)(verificatore, token, { diretta: true });
  if (!stanza || !stanza.id) return null;
  confermaSegreto(stanza.id, segreto, verificatore);
  await applicaElenco([{ ...stanza, room_kind: 'direct' }]);
  await segnaSenzaIscrizioni(stanza.id);
  segnaCon(stanza.id, chi);  // con chi e' (serve finche' lo stato non si verifica)
  await (dip.statoIniziale || statoInizialeGruppo)({ roomId: stanza.id, token }).catch(() => false);
  await (dip.aggiungi || aggiungiAStatoGruppo)({ roomId: stanza.id, nuovo: chi, token }).catch(() => false);
  const partita = await Promise.resolve((dip.invia || inviaInvitoSigillato)(io, token, { destinatario: chi, stanza: stanza.id }))
    .catch(() => false);
  if (!partita) (dip.riprova || riprovaBustaInvito)(stanza.id, chi, token);
  console.log(`💬 [M6a5d2b1] chat diretta creata dall'app: invito in busta ${partita ? 'partito' : 'in ripetizione'}`);
  return { ...stanza, room_kind: 'direct', roomKind: 'direct', participant_usernames: [chi], participantUsernames: [chi] };
}

// Invito in busta appena registrato: se la chat e' diretta e chi la manda e' un contatto, si accetta da sola.
export async function accettaDirettaSeContatto(da, contenuto, token, dip = {}) {
  try {
    const stanza = String(contenuto?.stanza ?? '').trim();
    const segreto = typeof contenuto?.segreto === 'string' ? contenuto.segreto : null;
    if (!da || !token || !segreto || !FORMA_ID.test(stanza)) return false;
    const scheda = await (dip.scheda || apiService.getSchedaStanza)(stanza, await gettoneDa(segreto));
    if (!diretta(scheda)) return false;
    const contatti = await (dip.contatti || apiService.getContacts)(token);
    if (!(Array.isArray(contatti) ? contatti : []).some((c) => c && c.username === da)
        && !(await (dip.inAttesa || accettataSeInviata)(da).catch(() => false))) return false;  // [palacan-m6d2] gli avevamo chiesto noi il contatto
    await (dip.accetta || apiService.acceptRoomInvite)(`privato:${stanza}`, token);
    segnaCon(stanza, da);  // con chi e': dalla busta verificata (lo stato si verifica alla sua prima chiave)
    try {
      window.dispatchEvent(new CustomEvent('palacan:stanze-cambiate'));
    } catch (_) {
      /* ambiente senza window (prove) */
    }
    console.log('💬 [M6a5d2b1] chat diretta da un contatto: accettata da sola');
    return true;
  } catch (_) {
    return false;
  }
}
