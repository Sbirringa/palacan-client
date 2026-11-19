// tests/m6d1bFirmaDispositivo.test.js  [palacan-m6d1b]
//
// Dispositivo nuovo (account ripristinato): la firma con la chiave principale puo' partire prima che il dispositivo
// sia registrato sul server (404). Si riprova qualche volta a breve, invece di restare non firmato fino al prossimo
// accesso: senza firma gli altri non gli mandano le chiavi di stanza.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';

vi.mock('../src/crypto/olm.js', () => ({ default: {} }));
vi.mock('../src/apiService', () => ({}));
vi.mock('../src/utils/chiaveDispositivo', () => ({ cifraConDispositivo: vi.fn(), decifraConDispositivo: vi.fn() }));
vi.mock('../src/utils/firmaPq', () => ({ improntaDi: vi.fn() }));

const { finoAlDispositivo, ATTESE_DISPOSITIVO_MS } = await import('../src/utils/chiavePrincipale');

const errore = (status) => Object.assign(new Error(`HTTP ${status}`), { status });

describe('M6d1b - firma del dispositivo appena registrato', () => {
  it('404 (dispositivo non ancora registrato): si riprova con attese crescenti, poi riesce', async () => {
    const attese = [];
    let n = 0;
    const esito = await finoAlDispositivo(async () => {
      n += 1;
      if (n < 3) throw errore(404);
      return 'ok';
    }, async (ms) => { attese.push(ms); });
    expect(esito).toBe('ok');
    expect(n).toBe(3);
    expect(attese).toEqual(ATTESE_DISPOSITIVO_MS.slice(0, 2));
  });

  it('dopo l\'ultima attesa l\'errore arriva come prima', async () => {
    let n = 0;
    await expect(finoAlDispositivo(async () => { n += 1; throw errore(404); }, async () => {})).rejects.toMatchObject({ status: 404 });
    expect(n).toBe(ATTESE_DISPOSITIVO_MS.length + 1);
    expect(ATTESE_DISPOSITIVO_MS.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(20000);
  });

  it('altri errori (rete, 403, 500): nessuna ripetizione', async () => {
    for (const e of [errore(403), errore(500), new Error('rete')]) {
      let n = 0;
      await expect(finoAlDispositivo(async () => { n += 1; throw e; }, async () => {})).rejects.toBe(e);
      expect(n).toBe(1);
    }
  });

  it('collegamento: la firma di questo dispositivo passa da finoAlDispositivo', () => {
    const testo = readFileSync('src/utils/chiavePrincipale.js', 'utf8');
    expect(testo).toContain('await finoAlDispositivo(() => api.putFirmaDispositivo(t(dispositivo), { impronta_principale: locale.impronta, firma_ed: f.fe, firma_pq: f.fq }, token));');
  });
});
