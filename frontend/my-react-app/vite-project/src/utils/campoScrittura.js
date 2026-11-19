// src/utils/campoScrittura.js  [palacan-campo_scrittura]
//
// Campo dove si scrive il messaggio: cresce con il testo fino a ALTEZZA_MAX_CAMPO (circa 6 righe), poi scorre al suo
// interno. Invio manda il messaggio, Maiusc+Invio (o Alt+Invio) va a capo. Sui telefoni (schermo touch) Invio va a capo
// e si manda con il pulsante, come nelle altre app di messaggi. Mai mentre una tastiera sta componendo una parola
// (giapponese, cinese, coreano...).

export const ALTEZZA_MAX_CAMPO = 160;

export const invioMandaMessaggio = (evento, touch = false) =>
  Boolean(evento) && evento.key === 'Enter' && !evento.shiftKey && !evento.altKey
  && !(evento.nativeEvent && evento.nativeEvent.isComposing) && !evento.isComposing && !touch;

export function schermoTouch() {
  try {
    return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  } catch (_) {
    return false;
  }
}

// Adatta l'altezza del campo al testo (campo = il <textarea>). Niente se non e' un textarea.
export function adattaAltezza(campo) {
  if (!campo || campo.tagName !== 'TEXTAREA') return;
  campo.style.height = 'auto';
  campo.style.height = `${Math.min(campo.scrollHeight, ALTEZZA_MAX_CAMPO)}px`;
  campo.style.overflowY = campo.scrollHeight > ALTEZZA_MAX_CAMPO ? 'auto' : 'hidden';
}
