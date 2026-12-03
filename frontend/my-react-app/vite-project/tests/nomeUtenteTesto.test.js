// tests/nomeUtenteTesto.test.js  [palacan-dic7b]
//
// Il testo della regola dei nomi utente dice chiaramente "niente spazi", elenca i simboli ammessi e da' un esempio
// che rispetta davvero la regola, in tutte e 5 le lingue.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { nomeUtenteValido } from '../src/utils/nomeUtente';

const SPAZI = { it: /niente spazi/i, en: /no spaces/i, es: /sin espacios/i, fr: /pas d'espaces/i, de: /keine leerzeichen/i };

describe('testo della regola dei nomi utente', () => {
  for (const [lingua, spazi] of Object.entries(SPAZI)) {
    it(`${lingua}: niente spazi, simboli ammessi, esempio valido`, () => {
      const testo = JSON.parse(readFileSync(join('src', 'locales', `${lingua}.json`), 'utf8')).account.username_rules;
      expect(testo).toMatch(spazi);
      for (const simbolo of ['(a-z)', '(0-9)', '(.)', '(-)', '(_)']) expect(testo).toContain(simbolo);
      const esempio = testo.trim().split(/\s+/).pop();
      expect(esempio).toBe('mario.rossi');
      expect(nomeUtenteValido(esempio)).toBe(true);
    });
  }
});
