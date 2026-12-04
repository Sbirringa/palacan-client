// src/utils/bloccoInattivita.js  [palacan-dic13]
//
// Blocco dello schermo dopo 30 minuti senza attivita' (come Signal e WhatsApp): le chat si nascondono e per riaprirle
// serve di nuovo la password. NON e' un logout: niente viene cancellato, i messaggi continuano ad arrivare e la
// cronologia del dispositivo resta (un logout la cancellerebbe). Vale anche tra piu' schede e dopo una ricarica:
// l'ultima attivita' e lo stato "bloccato" stanno nel localStorage (solo un orario e un si'/no, niente di riservato).
// Limite dichiarato: il blocco nasconde le chat a chi si siede davanti al computer; chi usa gli strumenti per
// sviluppatori del browser puo' aggirarlo. La protezione dei dati sul dispositivo resta la loro cifratura.
import { useCallback, useEffect, useRef, useState } from 'react';

export const MINUTI_BLOCCO = 30;
const LIMITE_MS = MINUTI_BLOCCO * 60 * 1000;
const CHIAVE = 'palacan_inattivita';
// cosa conta come attivita' (solo dentro Palacan: il browser non fa vedere cosa si fa negli altri siti). Lo
// scorrimento si ascolta in "capture", cosi' vale anche dentro le liste e le chat, non solo per la pagina.
const EVENTI = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'];

function leggi() {
  try {
    const v = JSON.parse(localStorage.getItem(CHIAVE) || 'null');
    return v && typeof v === 'object' ? v : null;
  } catch (_) {
    return null;
  }
}

function scrivi(v) {
  try {
    if (v) localStorage.setItem(CHIAVE, JSON.stringify(v));
    else localStorage.removeItem(CHIAVE);
  } catch (_) {
    /* memoria non disponibile: il blocco vale solo per questa scheda */
  }
}

/** Questo utente deve trovare lo schermo bloccato? (bloccato prima, o fermo da almeno 30 minuti) */
export function deveEssereBloccato(utente, ora = Date.now()) {
  const v = leggi();
  if (!utente || !v || v.utente !== utente) return false;
  return Boolean(v.bloccato) || (typeof v.ultima === 'number' && ora - v.ultima >= LIMITE_MS);
}

/** Stato del blocco per l'utente collegato (null = nessuno collegato: si azzera tutto). */
export function useBloccoInattivita(utente) {
  const [bloccato, setBloccato] = useState(() => deveEssereBloccato(utente));
  const bloccatoRef = useRef(bloccato);
  bloccatoRef.current = bloccato;
  const ultimaScrittura = useRef(0);

  useEffect(() => {
    if (!utente) {
      scrivi(null);
      setBloccato(false);
      return undefined;
    }
    const subito = deveEssereBloccato(utente);
    const prima = leggi();
    scrivi({ utente, ultima: subito && prima ? prima.ultima : Date.now(), bloccato: subito });
    setBloccato(subito);

    const segna = () => {
      if (bloccatoRef.current) return;
      const ora = Date.now();
      if (ora - ultimaScrittura.current < 5000) return;  // al massimo una scrittura ogni 5 secondi
      ultimaScrittura.current = ora;
      scrivi({ utente, ultima: ora, bloccato: false });
    };
    const controlla = () => {
      const v = leggi();
      if (!v || v.utente !== utente) return;
      if (deveEssereBloccato(utente)) {
        if (!v.bloccato) scrivi({ ...v, bloccato: true });
        setBloccato(true);
      } else if (bloccatoRef.current) {
        setBloccato(false);  // sbloccato da un'altra scheda
      }
    };

    EVENTI.forEach((e) => window.addEventListener(e, segna, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', controlla);
    window.addEventListener('storage', controlla);
    const id = setInterval(controlla, 15000);
    return () => {
      EVENTI.forEach((e) => window.removeEventListener(e, segna, { capture: true }));
      document.removeEventListener('visibilitychange', controlla);
      window.removeEventListener('storage', controlla);
      clearInterval(id);
    };
  }, [utente]);

  const sblocca = useCallback(() => {
    ultimaScrittura.current = Date.now();
    scrivi({ utente, ultima: Date.now(), bloccato: false });
    setBloccato(false);
  }, [utente]);

  return { bloccato, sblocca };
}

/**
 * Controlla la password chiedendo al server un accesso nuovo, poi chiude subito quella sessione nuova. Usa fetch
 * diretto, NON apiService: li' un 401 (password sbagliata) farebbe scattare il logout automatico dell'app.
 * Lancia un errore con .tipo = 'password' | 'troppi' | 'rete'.
 */
export async function verificaPassword({ apiUrl, utente, azienda, password }) {
  const percorso = azienda ? '/auth/login-enterprise' : '/auth/login-consumer';
  const corpo = azienda ? { company_name: azienda, username: utente, password } : { username: utente, password };
  let risposta;
  try {
    risposta = await fetch(`${apiUrl}${percorso}`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
  } catch (_) {
    const e = new Error('rete');
    e.tipo = 'rete';
    throw e;
  }
  if (!risposta.ok) {
    const e = new Error('password');
    e.tipo = risposta.status === 429 ? 'troppi' : risposta.status >= 500 ? 'rete' : 'password';
    throw e;
  }
  let dati = null;
  try { dati = await risposta.json(); } catch (_) { dati = null; }
  const token = dati && dati.access_token;
  if (token) {
    try {
      await fetch(`${apiUrl}/auth/logout`, { method: 'POST', headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } });
    } catch (_) {
      /* la sessione di controllo scade comunque da sola */
    }
  }
  return true;
}
