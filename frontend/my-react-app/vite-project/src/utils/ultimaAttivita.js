// src/utils/ultimaAttivita.js  [palacan-m3b]
//
// Ordine delle chat senza orari del server. Il server non sa piu' quando una chat e' stata creata ne' quando c'e' stato
// l'ultimo messaggio. L'ordine lo decide il dispositivo:
//   - l'ora dell'ultimo messaggio letto in ogni chat, presa dal messaggio cifrato (solo i membri la leggono);
//   - se il numero d'ordine dell'ultimo messaggio di una chat (ultimo_numero, che il server conosce comunque) e'
//     cresciuto dall'ultima volta, nella chat e' arrivato qualcosa di nuovo: conta come "adesso".
// Tutto resta sul dispositivo (localStorage di questo utente), mai sul server.

const chiave = (utente) => `palacan_ultima_attivita_${utente}`;
let utente = null;

export function impostaUtenteAttivita(nome) {
  utente = nome ? String(nome).trim() || null : null;
}

function leggi() {
  if (!utente) return {};
  try {
    const mappa = JSON.parse(localStorage.getItem(chiave(utente)) || '{}');
    return mappa && typeof mappa === 'object' ? mappa : {};
  } catch (_) {
    return {};
  }
}

function scrivi(mappa) {
  if (!utente) return;
  try {
    localStorage.setItem(chiave(utente), JSON.stringify(mappa));
  } catch (_) {
    /* spazio esaurito: l'ordine resta quello di prima */
  }
}

const idDi = (stanza) => String((stanza && (stanza.id ?? stanza.room_id ?? stanza.roomId)) ?? '').trim();

// Segna l'ora di un messaggio della stanza (la piu' recente vince). Restituisce l'ora com'e' (si puo' usare in linea).
export function segnaAttivita(stanza, quando) {
  const s = String(stanza ?? '').trim();
  const ms = quando ? Date.parse(quando) : NaN;
  if (!utente || !s || !Number.isFinite(ms) || ms > Date.now() + 5 * 60 * 1000) return quando;
  const mappa = leggi();
  const voce = mappa[s] || {};
  if (!voce.t || ms > voce.t) {
    mappa[s] = { ...voce, t: ms };
    scrivi(mappa);
  }
  return quando;
}

export function ultimaAttivita(stanza) {
  const voce = leggi()[String(stanza ?? '').trim()];
  return voce && voce.t ? voce.t : null;
}

// Elenco delle stanze con l'ora dell'ultima attivita' nota al dispositivo, dalla piu' recente. A parita' (o senza ora)
// resta l'ordine ricevuto.
export function ordinaStanze(stanze, adesso = Date.now()) {
  if (!Array.isArray(stanze)) return stanze;
  const mappa = leggi();
  let cambiato = false;
  const elenco = stanze.map((stanza, posto) => {
    const id = idDi(stanza);
    const voce = { ...(mappa[id] || {}) };
    const numero = Number(stanza && (stanza.ultimo_numero ?? stanza.ultimoNumero));
    if (id && Number.isFinite(numero)) {
      if (typeof voce.n === 'number' && numero > voce.n) voce.t = Math.max(voce.t || 0, adesso);
      if (voce.n !== numero) {
        voce.n = numero;
        mappa[id] = voce;
        cambiato = true;
      }
    }
    const dalServer = stanza && (stanza.last_message_at ?? stanza.lastMessageAt);
    const quando = dalServer || (voce.t ? new Date(voce.t).toISOString() : null);
    const pronta = quando && !dalServer ? { ...stanza, last_message_at: quando, lastMessageAt: quando } : stanza;
    const ms = quando ? Date.parse(quando) : NaN;
    return { stanza: pronta, ms: Number.isFinite(ms) ? ms : 0, posto };
  });
  if (cambiato && utente) scrivi(mappa);
  return elenco.sort((x, y) => (y.ms - x.ms) || (x.posto - y.posto)).map((x) => x.stanza);
}
