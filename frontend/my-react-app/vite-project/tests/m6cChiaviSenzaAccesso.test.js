// tests/m6cChiaviSenzaAccesso.test.js  [palacan-m6c]
//
// Blocco M, fase M6c: l'app legge le chiavi pubbliche degli altri SENZA token (il server non sa chi le chiede).
// Riprova con il token solo se il server lo chiede (401), per troppe richieste (429) o se la rete non risponde.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { getBustaKeys, claimPqKeys, queryMatrixKeys } from '../src/apiService';

const json = (stato, corpo) => new Response(JSON.stringify(corpo), { status: stato, headers: { 'Content-Type': 'application/json' } });
const conAccesso = (chiamata) => {
  const h = chiamata[1]?.headers || {};
  return Boolean(h.Authorization || h.authorization);
};

afterEach(() => { vi.unstubAllGlobals(); });

describe('M6c - chiavi pubbliche lette senza accesso', () => {
  it('busta di un utente Free: una sola richiesta, senza token', async () => {
    const fetchFinto = vi.fn(async () => json(200, { busta_key: 'CHIAVE' }));
    vi.stubGlobal('fetch', fetchFinto);
    expect(await getBustaKeys('bea', 'tok')).toMatchObject({ chiave: 'CHIAVE' });
    expect(fetchFinto).toHaveBeenCalledTimes(1);
    expect(conAccesso(fetchFinto.mock.calls[0])).toBe(false);
  });

  it('il server chiede l\'accesso (azienda): si riprova con il token', async () => {
    const fetchFinto = vi.fn()
      .mockResolvedValueOnce(json(401, { detail: "Serve l'accesso" }))
      .mockResolvedValue(json(200, { chiavi: [{ device_id: 'D1' }] }));
    vi.stubGlobal('fetch', fetchFinto);
    expect(await claimPqKeys('bea', 'tok')).toEqual([{ device_id: 'D1' }]);
    expect(conAccesso(fetchFinto.mock.calls[0])).toBe(false);
    expect(conAccesso(fetchFinto.mock.calls[fetchFinto.mock.calls.length - 1])).toBe(true);
  });

  it('utente inesistente (404): niente nuovo tentativo con il token', async () => {
    const fetchFinto = vi.fn(async () => json(404, { detail: 'Utente non trovato' }));
    vi.stubGlobal('fetch', fetchFinto);
    await expect(queryMatrixKeys('nessuno', 'tok')).rejects.toMatchObject({ status: 404 });
    expect(fetchFinto).toHaveBeenCalledTimes(1);
  });
});
