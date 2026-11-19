// tests/campoScrittura.test.js  [palacan-campo_scrittura]
//
// Il campo dove si scrive il messaggio cresce con il testo (fino a circa 6 righe, poi scorre al suo interno): un testo
// lungo non si nasconde piu'. Invio manda, Maiusc+Invio va a capo; sui telefoni Invio va a capo e si manda col pulsante.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { invioMandaMessaggio, adattaAltezza, ALTEZZA_MAX_CAMPO } from '../src/utils/campoScrittura';

const tasto = (key, extra = {}) => ({ key, shiftKey: false, altKey: false, nativeEvent: { isComposing: false }, ...extra });

describe('Invio nel campo di scrittura', () => {
  it('Invio manda; Maiusc+Invio e Alt+Invio vanno a capo; altri tasti niente', () => {
    expect(invioMandaMessaggio(tasto('Enter'))).toBe(true);
    expect(invioMandaMessaggio(tasto('Enter', { shiftKey: true }))).toBe(false);
    expect(invioMandaMessaggio(tasto('Enter', { altKey: true }))).toBe(false);
    expect(invioMandaMessaggio(tasto('a'))).toBe(false);
    expect(invioMandaMessaggio(null)).toBe(false);
  });

  it('mai mentre si compone una parola (tastiere giapponesi, cinesi, coreane...)', () => {
    expect(invioMandaMessaggio(tasto('Enter', { nativeEvent: { isComposing: true } }))).toBe(false);
    expect(invioMandaMessaggio(tasto('Enter', { isComposing: true }))).toBe(false);
  });

  it('sui telefoni (schermo touch) Invio va a capo', () => {
    expect(invioMandaMessaggio(tasto('Enter'), true)).toBe(false);
  });
});

describe('altezza del campo', () => {
  const campo = (scrollHeight) => ({ tagName: 'TEXTAREA', scrollHeight, style: {} });
  it('cresce con il testo fino al massimo, poi scorre al suo interno', () => {
    const corto = campo(40);
    adattaAltezza(corto);
    expect(corto.style).toEqual({ height: '40px', overflowY: 'hidden' });
    const lungo = campo(900);
    adattaAltezza(lungo);
    expect(lungo.style).toEqual({ height: `${ALTEZZA_MAX_CAMPO}px`, overflowY: 'auto' });
  });
  it('niente se non e\' un textarea', () => {
    const input = { tagName: 'INPUT', scrollHeight: 900, style: {} };
    adattaAltezza(input);
    adattaAltezza(null);
    expect(input.style).toEqual({});
  });
});

describe('collegamenti', () => {
  it('il campo e\' un textarea che cresce con il testo e manda con Invio', () => {
    const dash = readFileSync('src/pages/Dashboard.jsx', 'utf8').replace(/\r\n/g, '\n');
    expect(dash).toContain('<textarea\n                      ref={composerInputRef} // [palacan-messaggi]\n                      rows={1}');
    expect(dash).toContain('if (!invioMandaMessaggio(e, schermoTouch())) return;');
    expect(dash).toContain('e.currentTarget.form?.requestSubmit?.();');
    expect(dash).toContain('useEffect(() => { adattaAltezza(composerInputRef.current); }, [msgInput]);');
    expect(dash).toContain("from '../utils/campoScrittura';");
    expect(dash).toContain('resize-none');
  });
});
