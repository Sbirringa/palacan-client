// src/utils/richiesteContatto.js  [palacan-m6d2]
//
// Blocco M, fase M6d2: richieste di contatto e risposte in busta sigillata (utenti Free).
// Chi chiede manda a chi vuole aggiungere una busta "palacan.contatto" (utils/busteSigillate.js): dentro ci sono chi la
// manda (verificato con la sua chiave d'identita' pubblicata), l'azione (richiesta, accettata, rifiutata) e la sua chiave
// di recapito, cosi' l'altro puo' rispondere con la consegna anonima. Il server vede solo il destinatario, e con la
// consegna anonima nemmeno chi la manda: non registra piu' richieste, risposte o notifiche.
// Richieste ricevute e inviate vivono sul dispositivo, cifrate nella cronologia locale e nel backup delle chiavi
// (voce "richieste_contatto"); i contatti nati cosi' entrano nella rubrica del dispositivo (utils/rubricaLocale.js).
// Una risposta "accettata" vale solo se avevamo davvero mandato noi una richiesta a quella persona: nessuno puo'
// aggiungersi da solo alla nostra rubrica. Le buste di chi abbiamo bloccato non contano.
// Limite dichiarato: la PRIMA richiesta a uno sconosciuto (trovato per nome) parte dal canale identificato, perche'
// non conosciamo ancora la sua chiave di recapito; dalle risposte in poi la consegna e' anonima.

import { salvaDato, leggiDato } from './cronologiaLocale';
import { utenteCorrenteNomi } from './nomiStanze';
import { aggiungiContatto, contattiLocali } from './rubricaLocale';
import { recapitoDaCondividere, imparaRecapitoDaContatto } from './recapito';
import { pubblicaImprontaSeServe, recapitoPubblicato } from './recapito';  // [palacan-m6d2b]

export const VOCE_RICHIESTE = 'richieste_contatto';
export const ATTESE_BUSTA_MS = Object.freeze([1000, 2000, 4000, 8000]);
const MAX_RICHIESTE = 500;
const MAX_NOME = 150;
const AZIONI = new Set(['richiesta', 'accettata', 'rifiutata']);

let coda = Promise.resolve();
function inFila(operazione) {
  const esito = coda.then(operazione, operazione);
  coda = esito.catch(() => {});
  return esito;
}

const oggetto = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const nomeDi = (c) => {
  const n = String((c && typeof c === 'object' ? (c.username ?? c.sender_username) : c) ?? '').trim();
  return n && n.length <= MAX_NOME ? n : '';
};
const codice = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

function voce(dati = {}) {
  return {
    verso: dati.verso === 'uscita' ? 'uscita' : 'entrata',
    stato: ['accettata', 'rifiutata'].includes(dati.stato) ? dati.stato : 'in_attesa',
    via_invito: Boolean(dati.via_invito),
    id: typeof dati.id === 'string' && /^[0-9a-f]{8,64}$/.test(dati.id) ? dati.id : codice(),
  };
}

async function carica(io) {
  const richieste = new Map();
  const salvate = oggetto(await leggiDato(io, VOCE_RICHIESTE));
  for (const [nome, dati] of Object.entries(salvate || {})) {
    const n = nomeDi(nome);
    if (n && oggetto(dati)) richieste.set(n, voce(dati));
  }
  return richieste;
}

async function salva(io, richieste) {
  let elenco = Array.from(richieste.entries());
  if (elenco.length > MAX_RICHIESTE) {
    // si lasciano andare prima quelle chiuse (accettate o rifiutate), poi le piu' vecchie
    const aperte = elenco.filter(([, v]) => v.stato === 'in_attesa');
    elenco = aperte.length >= MAX_RICHIESTE ? aperte.slice(-MAX_RICHIESTE)
      : [...elenco.filter(([, v]) => v.stato !== 'in_attesa').slice(-(MAX_RICHIESTE - aperte.length)), ...aperte];
  }
  return salvaDato(io, VOCE_RICHIESTE, Object.fromEntries(elenco));
}

// Legge (e se serve cambia) la richiesta con una persona, in fila. cambia(voce attuale o null) -> voce nuova, o undefined.
function conRichiesta(n, cambia = () => undefined) {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io || !n) return { io: null, prima: null };
    const richieste = await carica(io);
    const prima = richieste.get(n) || null;
    const dopo = cambia(prima ? { ...prima } : null);
    if (dopo) {
      richieste.set(n, voce(dopo));
      await salva(io, richieste);
    }
    return { io, prima, dopo: dopo ? richieste.get(n) : prima };
  });
}

async function bloccato(io, n) {
  try {
    const copia = await leggiDato(io, 'specchio_bloccati');
    const chi = n.toLowerCase();
    return (Array.isArray(copia?.dati) ? copia.dati : []).some((b) => String(b?.username || '').trim().toLowerCase() === chi);
  } catch (_) {
    return false;
  }
}

async function eContatto(n) {
  const contatti = await contattiLocali().catch(() => null);
  return (Array.isArray(contatti) ? contatti : []).some((c) => c && c.username === n);
}

// [palacan-m6d2b] la nostra chiave di recapito viaggia solo se il server ne conosce gia' l'impronta (un account nuovo, senza chat,
// non l'aveva ancora pubblicata: le risposte anonime si perdevano). Senza chiave l'altro risponde dal canale di prima.
async function contenutoPer(n, azione, token, extra = {}) {
  await pubblicaImprontaSeServe(token).catch(() => false);
  const mio = recapitoPubblicato() ? recapitoDaCondividere([n]) : null;
  return { azione, recapito: mio && mio.chiave ? mio.chiave : null, ...extra };
}

// Manda una busta di contatto. Se il destinatario non ha ancora una busta firmata (account appena creato o ripristinato)
// si riprova dopo 1, 2, 4, 8 secondi rileggendo la sua busta. true se e' partita.
async function spedisci(io, token, destinatario, contenuto, dip = {}) {
  const buste = (dip.invia && dip.dimentica) ? null : await import('./busteSigillate');
  const invia = dip.invia || buste.inviaContattoSigillato;
  const dimentica = dip.dimentica || buste.dimenticaBustaDi;
  const attendi = dip.attendi || ((ms) => new Promise((ok) => setTimeout(ok, ms)));
  for (let i = 0; ; i += 1) {
    if (await Promise.resolve().then(() => invia(io, token, { destinatario, contenuto })).catch(() => false)) return true;
    if (i >= ATTESE_BUSTA_MS.length) return false;
    await attendi(ATTESE_BUSTA_MS[i]);
    try {
      dimentica(destinatario);
    } catch (_) {
      /* si riprova comunque */
    }
  }
}

function rispondiDopo(io, token, n, azione, dip) {
  Promise.resolve().then(async () => spedisci(io, token, n, await contenutoPer(n, azione, token), dip)).catch(() => false);
}

// --- per l'elenco delle richieste (stessa forma di quelle del server) ------------------------------------------

export function richiesteRicevute() {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io) return [];
    return Array.from((await carica(io)).entries())
      .filter(([, v]) => v.verso === 'entrata' && v.stato === 'in_attesa')
      .map(([n, v]) => ({ id: `locale-${v.id}`, sender_username: n, via_invito: v.via_invito, status: 'pending', created_at: null }));
  });
}

export function richiesteInviate() {
  return inFila(async () => {
    const io = utenteCorrenteNomi();
    if (!io) return [];
    const stati = { in_attesa: 'pending', accettata: 'accepted', rifiutata: 'rejected' };
    return Array.from((await carica(io)).entries())
      .filter(([, v]) => v.verso === 'uscita')
      .map(([n, v]) => ({ id: `locale-${v.id}`, receiver_username: n, status: stati[v.stato], created_at: null, updated_at: null }));
  });
}

// --- azioni di chi usa l'app --------------------------------------------------------------------------------

// Richiesta di contatto. { message, contatto_creato? } come il server; errore con lo stesso testo del server.
export async function chiediContatto(nome, token, dip = {}) {
  const n = nomeDi(nome);
  const io = utenteCorrenteNomi();
  if (!io || !token) throw new Error('Accesso mancante');
  if (!n) throw new Error('Utente non trovato');
  if (n === io) throw new Error('Non puoi aggiungerti da solo');
  if (await bloccato(io, n)) throw new Error('Utente non trovato');
  if (await eContatto(n)) throw new Error('Siete già contatti');
  const { prima } = await conRichiesta(n);
  if (prima && prima.stato === 'in_attesa' && prima.verso === 'entrata') {
    // anche l'altro ci aveva chiesto il contatto: si accetta la sua (chi completa crea la chat diretta)
    await accettaRichiesta(n, token, dip);
    return { message: 'Richiesta reciproca trovata: contatto creato', contatto_creato: true };
  }
  if (prima && prima.stato === 'in_attesa' && prima.verso === 'uscita') throw new Error('Richiesta già inviata');
  const extra = dip.viaInvito ? { via_invito: true } : {};  // [palacan-m6d3] richiesta nata da un link d'invito
  if (!(await spedisci(io, token, n, await contenutoPer(n, 'richiesta', token, extra), dip))) throw new Error('Utente non trovato');
  await conRichiesta(n, () => ({ verso: 'uscita', stato: 'in_attesa', via_invito: Boolean(dip.viaInvito) }));
  return { message: 'Richiesta inviata' };
}

// [palacan-m6d3] La nostra chiave di recapito per un link d'invito (dopo il #, il server non la vede): chi usa il link ci manda la
// richiesta in busta anonima. null se l'impronta non e' (ancora) sul server: allora la richiesta passa dal canale di prima.
export async function recapitoPerLink(token) {
  await pubblicaImprontaSeServe(token).catch(() => false);
  const mio = recapitoPubblicato() ? recapitoDaCondividere([]) : null;
  return mio && mio.chiave ? mio.chiave : null;
}

// Accetta una richiesta arrivata in busta. false se non c'e' (allora e' una richiesta del server: la gestisce lui).
export async function accettaRichiesta(nome, token, dip = {}) {
  const n = nomeDi(nome);
  const { io, prima } = await conRichiesta(n, (v) => (v && v.verso === 'entrata' && v.stato === 'in_attesa' ? { ...v, stato: 'accettata' } : undefined));
  if (!io || !prima || prima.verso !== 'entrata' || prima.stato !== 'in_attesa') return false;
  await aggiungiContatto(n, 'locale');
  await spedisci(io, token, n, await contenutoPer(n, 'accettata', token), dip).catch(() => false);
  return true;
}

// Rifiuta una richiesta arrivata in busta (l'altro lo sa, come prima). false se non c'e'.
export async function rifiutaRichiesta(nome, token, dip = {}) {
  const n = nomeDi(nome);
  const { io, prima } = await conRichiesta(n, (v) => (v && v.verso === 'entrata' && v.stato === 'in_attesa' ? { ...v, stato: 'rifiutata' } : undefined));
  if (!io || !prima || prima.verso !== 'entrata' || prima.stato !== 'in_attesa') return false;
  rispondiDopo(io, token, n, 'rifiutata', dip);
  return true;
}

// Invito a una chat diretta da chi avevamo chiesto come contatto: vuol dire che ha accettato (la sua risposta in busta
// puo' arrivare un attimo dopo l'invito). Diventa un contatto. false se non gli avevamo chiesto niente.
export async function accettataSeInviata(nome) {
  const n = nomeDi(nome);
  const { io, prima } = await conRichiesta(n, (v) => (v && v.verso === 'uscita' && v.stato === 'in_attesa' ? { ...v, stato: 'accettata' } : undefined));
  if (!io || !prima || prima.verso !== 'uscita' || prima.stato !== 'in_attesa') return false;
  await aggiungiContatto(n, 'locale');
  return true;
}

// --- buste ricevute -----------------------------------------------------------------------------------------

// Busta "palacan.contatto" aperta e col mittente verificato. Restituisce l'evento per l'app (stessa forma degli avvisi
// del server: friend_request, friend_request_response), o null se non c'e' niente da mostrare. Mai un'eccezione.
export async function riceviBustaContatto(da, contenuto, token, dip = {}) {
  try {
    const n = nomeDi(da);
    const io = utenteCorrenteNomi();
    const azione = oggetto(contenuto) ? contenuto.azione : null;
    if (!io || !n || n === io || !AZIONI.has(azione)) return null;
    if (await bloccato(io, n)) return null;
    if (contenuto.recapito) imparaRecapitoDaContatto(n, contenuto.recapito);

    if (azione === 'richiesta') {
      if (await eContatto(n)) {
        rispondiDopo(io, token, n, 'accettata', dip);  // siamo gia' contatti (l'altro ha perso i suoi dati): si conferma
        return null;
      }
      const { prima } = await conRichiesta(n, (v) => {
        if (v && v.stato === 'in_attesa') return v.verso === 'uscita' ? { ...v, stato: 'accettata' } : undefined;
        return { verso: 'entrata', stato: 'in_attesa', via_invito: Boolean(contenuto.via_invito) };
      });
      if (prima && prima.stato === 'in_attesa' && prima.verso === 'entrata') return null;  // la stessa richiesta, di nuovo
      if (prima && prima.stato === 'in_attesa' && prima.verso === 'uscita') {
        // ci eravamo chiesti il contatto a vicenda: si' da entrambi. La chat diretta la crea uno solo (il nome minore).
        await aggiungiContatto(n, 'locale');
        rispondiDopo(io, token, n, 'accettata', dip);
        if (io < n) {
          const crea = dip.creaChat || (await import('./chatDirette')).creaChatDiretta;
          Promise.resolve().then(() => crea(n, token)).catch(() => null);
        }
        return { type: 'friend_request_response', from_username: n, status: 'accepted' };
      }
      return { type: 'friend_request', from_username: n, status: 'pending', via_invito: Boolean(contenuto.via_invito) };
    }

    // risposte: valgono solo se avevamo chiesto noi
    const nuovoStato = azione === 'accettata' ? 'accettata' : 'rifiutata';
    const { prima } = await conRichiesta(n, (v) => (v && v.verso === 'uscita' && v.stato === 'in_attesa' ? { ...v, stato: nuovoStato } : undefined));
    if (!prima || prima.verso !== 'uscita' || prima.stato !== 'in_attesa') return null;
    if (nuovoStato === 'accettata') await aggiungiContatto(n, 'locale');
    return { type: 'friend_request_response', from_username: n, status: nuovoStato === 'accettata' ? 'accepted' : 'rejected' };
  } catch (_) {
    return null;
  }
}
