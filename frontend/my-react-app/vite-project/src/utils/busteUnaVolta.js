// src/utils/busteUnaVolta.js  [palacan-m6a5d2a]
//
// La stessa busta (stesso id del server) puo' arrivare due volte: dal vivo sul canale di presenza quando nessuna chat e'
// aperta e, subito dopo, dalla riconsegna delle buste in attesa quando si apre una stanza (prima che la conferma arrivi
// al server). Aprirla due volte e' dannoso: il secondo messaggio Olm pre-key non si decifra piu' (chiave usa e getta gia'
// consumata) e l'app scambierebbe la sessione buona per una sessione guasta.
// Qui: una busta alla volta per id; se e' gia' stata confermata (ack) non si riapre, si riconferma soltanto.
// Solo memoria, mai salvato.
const MASSIMO = 1000;
const confermate = new Set();
const inCorso = new Map();

export function idBusta(evento) {
  const id = evento && typeof evento === 'object' ? (evento.id || evento.event_id || evento.eventId) : null;
  return id ? String(id).trim() || null : null;
}

/** Chiamata da sendAck: questa busta e' stata aperta (o scartata di proposito) e confermata. */
export function segnaConfermata(id) {
  if (!id) return;
  confermate.add(String(id));
  while (confermate.size > MASSIMO) confermate.delete(confermate.values().next().value);
}

export function giaConfermata(id) {
  return !!id && confermate.has(String(id));
}

/**
 * Prende la busta per aprirla. Restituisce una funzione da chiamare a lavoro finito (sempre, anche in caso d'errore),
 * oppure null se la busta e' gia' stata confermata: in quel caso chiama riconferma(id, evento) e non va riaperta.
 */
export async function prendiBusta(evento, riconferma) {
  const id = idBusta(evento);
  if (!id) return () => {};
  while (inCorso.has(id)) {
    try {
      await inCorso.get(id);
    } catch (_) {
      /* conta solo che sia finita */
    }
  }
  if (confermate.has(id)) {
    try {
      riconferma?.(id, evento);
    } catch (_) {
      /* il server la riconsegnera' */
    }
    return null;
  }
  let libera;
  const promessa = new Promise((r) => { libera = r; });
  inCorso.set(id, promessa);
  return () => {
    if (inCorso.get(id) === promessa) inCorso.delete(id);
    libera();
  };
}

/** Apre la busta una volta sola (vedi prendiBusta). */
export async function apriUnaVolta(evento, apri, riconferma) {
  const fine = await prendiBusta(evento, riconferma);
  if (!fine) return false;
  try {
    await apri(evento);
    return true;
  } finally {
    fine();
  }
}

export function _azzeraPerProve() {
  confermate.clear();
  inCorso.clear();
}
