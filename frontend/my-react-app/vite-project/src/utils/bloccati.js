// src/utils/bloccati.js
//
// Palacan - contatti bloccati applicati dal dispositivo (metadati fase 3.4d, corretta con i periodi).
//
// Dal canale anonimo (3.4c) il server non sa chi scrive nelle chat private e non puo' piu' scartare i
// messaggi di un contatto bloccato. Li nasconde l'app di chi ha bloccato: nelle chat DIRETTE i messaggi del
// bloccato scritti DURANTE un periodo di blocco non vengono mostrati, nemmeno dopo lo sblocco (come faceva
// il server, e come WhatsApp e Signal). Quelli scritti prima e dopo restano. Chi e' bloccato non se ne accorge.
//
// [palacan-m3b] Il periodo non e' piu' fatto di orari: il server non sa QUANDO hai bloccato qualcuno. Sa solo a che
// numero d'ordine era arrivata la vostra chat diretta quando hai bloccato (dal_seq) e quando hai sbloccato (al_seq).
// Un messaggio e' "scritto durante il blocco" se il suo numero d'ordine (seq) sta in mezzo: dal_seq < seq <= al_seq.
// I numeri d'ordine dei messaggi arrivano con la cronologia (ricordaNumeri); per un messaggio di cui non si conosce
// il numero (appena arrivato dal vivo) vale la scelta prudente: nascosto solo se il contatto e' bloccato adesso.

let periodi = new Map(); // nome utente -> [{ da, a }] numeri d'ordine; a = null se il blocco e' ancora attivo
const numeri = new Map(); // id del messaggio -> numero d'ordine nella sua stanza
const MAX_NUMERI = 20000;

const intero = (v) => (v === null || v === undefined || v === '' ? NaN : Number(v));

// Accetta i periodi (GET /users/block-periods: dal_seq, al_seq, attivo) e l'elenco dei bloccati attuali
// (GET /users/blocked: solo il nome; vale come blocco attivo da sempre).
export function impostaBloccati(elenco) {
  const nuovi = new Map();
  for (const voce of Array.isArray(elenco) ? elenco : []) {
    if (!voce || !voce.username) continue;
    const da = intero(voce.dal_seq);
    const fine = intero(voce.al_seq);
    const attivo = typeof voce.attivo === 'boolean' ? voce.attivo : Number.isNaN(fine) && !voce.unblocked_at;
    const chiave = String(voce.username).trim();
    if (!nuovi.has(chiave)) nuovi.set(chiave, []);
    const inizio = Number.isNaN(da) ? 0 : da;
    nuovi.get(chiave).push({ da: inizio, a: attivo ? null : (Number.isNaN(fine) ? inizio : fine) });
  }
  periodi = nuovi;
}

// Ricorda i numeri d'ordine dei messaggi della cronologia (id -> seq). Restituisce l'elenco com'e'.
export function ricordaNumeri(messaggi) {
  for (const m of Array.isArray(messaggi) ? messaggi : []) {
    const n = intero(m && m.seq);
    if (!m || m.id == null || Number.isNaN(n)) continue;
    const id = String(m.id);
    numeri.delete(id);
    numeri.set(id, n);
    if (numeri.size > MAX_NUMERI) numeri.delete(numeri.keys().next().value);
  }
  return messaggi;
}

export function numeroDelMessaggio(idMessaggio) {
  if (idMessaggio == null) return null;
  const n = numeri.get(String(idMessaggio));
  return n === undefined ? null : n;
}

// Bloccato adesso (un periodo senza fine).
export function eBloccato(mittente) {
  const elenco = periodi.get(String(mittente || '').trim());
  return Boolean(elenco && elenco.some((p) => p.a === null));
}

// true se il messaggio non va mostrato: chat diretta, autore bloccato quando ha scritto.
// Numero d'ordine sconosciuto: si nasconde solo se il contatto e' bloccato adesso (scelta prudente).
export function messaggioDaBloccato(mittente, idMessaggio, chatDiretta) {
  if (!chatDiretta || !mittente) return false;
  const elenco = periodi.get(String(mittente).trim());
  if (!elenco || elenco.length === 0) return false;
  const n = numeroDelMessaggio(idMessaggio);
  if (n === null) return elenco.some((p) => p.a === null);
  return elenco.some((p) => n > p.da && (p.a === null || n <= p.a));
}

// [palacan-m6e] Bloccato adesso, senza badare a maiuscole e minuscole (i segnali di chiamata portano il nome in minuscolo).
export function bloccatoAdesso(mittente) {
  const chi = String(mittente || '').trim().toLowerCase();
  if (!chi) return false;
  for (const [nome, elenco] of periodi) {
    if (nome.toLowerCase() === chi && elenco.some((p) => p.a === null)) return true;
  }
  return false;
}

// Solo per i test.
export function _dimenticaNumeri() {
  numeri.clear();
}
