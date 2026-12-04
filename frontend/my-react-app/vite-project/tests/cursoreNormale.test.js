// tests/cursoreNormale.test.js  [palacan-dic8]
//
// Il sito usa il cursore normale del sistema: nessuna pagina monta CursorePremium (che nascondeva la freccia con
// "cursor: none" e la sostituiva con un punto e una scia).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function fileJsx(cartella) {
  return readdirSync(cartella).flatMap((nome) => {
    const percorso = join(cartella, nome);
    if (statSync(percorso).isDirectory()) return fileJsx(percorso);
    return /\.(jsx?|tsx?)$/.test(nome) ? [percorso] : [];
  });
}

describe('cursore del mouse', () => {
  it('nessun componente monta CursorePremium', () => {
    for (const f of fileJsx('src')) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/<CursorePremium\b/);
    }
  });

  it('la home non lo importa piu\'', () => {
    const home = readFileSync(join('src', 'components', 'LandingPage.jsx'), 'utf8');
    expect(home).not.toMatch(/import\s*\{[^}]*\bCursorePremium\b[^}]*\}\s*from/);
  });
});
