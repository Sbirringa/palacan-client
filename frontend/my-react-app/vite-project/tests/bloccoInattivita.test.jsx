// tests/bloccoInattivita.test.jsx  [palacan-dic13]
//
// Blocco dello schermo dopo 30 minuti senza attivita': si blocca da solo, l'attivita' lo rimanda, resta bloccato dopo
// una ricarica, si azzera all'uscita; la password si controlla con fetch diretto (un 401 non deve far scattare il
// logout automatico dell'app) e la sessione di controllo viene chiusa subito; la schermata copre e blocca l'app.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k) => k, i18n: { language: 'it' } }) }));

import { useBloccoInattivita, deveEssereBloccato, verificaPassword, MINUTI_BLOCCO } from '../src/utils/bloccoInattivita';
import BloccoInattivita from '../src/components/BloccoInattivita.jsx';
import { TESTI_BLOCCO } from '../src/components/testiBlocco';

const MIN = 60 * 1000;

beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] }); vi.setSystemTime(new Date('2026-12-04T10:00:00Z')); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('blocco dopo 30 minuti senza attivita', () => {
  it('sono 30 minuti, fissi', () => expect(MINUTI_BLOCCO).toBe(30));

  it('si blocca da solo dopo 30 minuti fermi', () => {
    const { result } = renderHook(() => useBloccoInattivita('mario'));
    expect(result.current.bloccato).toBe(false);
    act(() => { vi.setSystemTime(Date.now() + 29 * MIN); vi.advanceTimersByTime(15000); });
    expect(result.current.bloccato).toBe(false);
    act(() => { vi.setSystemTime(Date.now() + 2 * MIN); vi.advanceTimersByTime(15000); });
    expect(result.current.bloccato).toBe(true);
  });

  it("l'attivita' rimanda il blocco", () => {
    const { result } = renderHook(() => useBloccoInattivita('mario'));
    act(() => { vi.setSystemTime(Date.now() + 20 * MIN); window.dispatchEvent(new Event('keydown')); });
    act(() => { vi.setSystemTime(Date.now() + 20 * MIN); vi.advanceTimersByTime(15000); });
    expect(result.current.bloccato).toBe(false);
  });

  it("anche muovere il mouse e scorrere una chat contano come attivita'", () => {
    const { result } = renderHook(() => useBloccoInattivita('mario'));
    act(() => { vi.setSystemTime(Date.now() + 20 * MIN); window.dispatchEvent(new Event('pointermove')); });
    act(() => { vi.setSystemTime(Date.now() + 20 * MIN); document.body.dispatchEvent(new Event('scroll')); });
    act(() => { vi.setSystemTime(Date.now() + 20 * MIN); vi.advanceTimersByTime(15000); });
    expect(result.current.bloccato).toBe(false);
    act(() => { vi.setSystemTime(Date.now() + 11 * MIN); vi.advanceTimersByTime(15000); });
    expect(result.current.bloccato).toBe(true);
  });

  it('dopo una ricarica resta bloccato, e "sblocca" lo riapre', () => {
    localStorage.setItem('palacan_inattivita', JSON.stringify({ utente: 'mario', ultima: Date.now() - 31 * MIN, bloccato: false }));
    expect(deveEssereBloccato('mario')).toBe(true);
    expect(deveEssereBloccato('luca')).toBe(false);
    const { result } = renderHook(() => useBloccoInattivita('mario'));
    expect(result.current.bloccato).toBe(true);
    act(() => result.current.sblocca());
    expect(result.current.bloccato).toBe(false);
    expect(JSON.parse(localStorage.getItem('palacan_inattivita')).bloccato).toBe(false);
  });

  it("all'uscita (nessun utente) si azzera tutto", () => {
    localStorage.setItem('palacan_inattivita', JSON.stringify({ utente: 'mario', ultima: 1, bloccato: true }));
    const { result } = renderHook(() => useBloccoInattivita(null));
    expect(result.current.bloccato).toBe(false);
    expect(localStorage.getItem('palacan_inattivita')).toBeNull();
  });
});

describe('controllo della password', () => {
  it('password giusta: accesso di controllo e subito chiuso', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ access_token: 'tok-controllo' }) })
      .mockResolvedValueOnce({ ok: true, status: 200 });
    vi.stubGlobal('fetch', f);
    await verificaPassword({ apiUrl: 'https://api', utente: 'mario', azienda: null, password: 'x' });
    expect(f.mock.calls[0][0]).toBe('https://api/auth/login-consumer');
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ username: 'mario', password: 'x' });
    expect(f.mock.calls[1][0]).toBe('https://api/auth/logout');
    expect(f.mock.calls[1][1].headers.Authorization).toBe('Bearer tok-controllo');
  });

  it('azienda: accesso aziendale con il nome azienda', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
    vi.stubGlobal('fetch', f);
    await verificaPassword({ apiUrl: 'https://api', utente: 'giulia', azienda: 'Acme', password: 'x' });
    expect(f.mock.calls[0][0]).toBe('https://api/auth/login-enterprise');
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ company_name: 'Acme', username: 'giulia', password: 'x' });
  });

  it.each([[401, 'password'], [429, 'troppi'], [503, 'rete']])('risposta %i: errore %s', async (stato, tipo) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: stato }));
    await expect(verificaPassword({ apiUrl: '', utente: 'mario', password: 'x' })).rejects.toMatchObject({ tipo });
  });

  it('non passa da apiService (un 401 farebbe uscire dall\'app)', () => {
    const s = readFileSync(join('src', 'utils', 'bloccoInattivita.js'), 'utf8');
    expect(s).not.toMatch(/from ['"]\.\.\/apiService['"]/);
  });
});

describe('schermata di blocco', () => {
  beforeEach(() => { vi.useRealTimers(); document.body.innerHTML = '<div id="root"></div>'; });

  it("copre l'app, password sbagliata = errore, giusta = sblocca, Esci = logout", async () => {
    const onSblocca = vi.fn().mockRejectedValueOnce(Object.assign(new Error('x'), { tipo: 'password' })).mockResolvedValueOnce(true);
    const onEsci = vi.fn();
    render(<BloccoInattivita utente="mario" onSblocca={onSblocca} onEsci={onEsci} />);
    expect(document.getElementById('root').hasAttribute('inert')).toBe(true);
    expect(screen.getByRole('dialog')).toHaveTextContent(TESTI_BLOCCO.it.title);
    expect(screen.getByText('@mario')).toBeInTheDocument();
    const campo = screen.getByPlaceholderText(TESTI_BLOCCO.it.password);
    fireEvent.change(campo, { target: { value: 'sbagliata' } });
    fireEvent.click(screen.getByRole('button', { name: TESTI_BLOCCO.it.unlock }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(TESTI_BLOCCO.it.wrong));
    fireEvent.change(campo, { target: { value: 'giusta' } });
    fireEvent.click(screen.getByRole('button', { name: TESTI_BLOCCO.it.unlock }));
    await waitFor(() => expect(onSblocca).toHaveBeenLastCalledWith('giusta'));
    fireEvent.click(screen.getByRole('button', { name: TESTI_BLOCCO.it.logout }));
    expect(onEsci).toHaveBeenCalled();
  });

  it('i testi ci sono in 5 lingue', () => {
    for (const l of ['en', 'it', 'fr', 'es', 'de']) expect(Object.keys(TESTI_BLOCCO[l]).sort()).toEqual(Object.keys(TESTI_BLOCCO.en).sort());
  });
});

describe("collegamento nell'app", () => {
  it('App.jsx usa il blocco per chi e\' collegato e mostra la schermata', () => {
    const app = readFileSync(join('src', 'App.jsx'), 'utf8');
    expect(app).toContain('useBloccoInattivita(authToken ? currentUsername : null)');
    expect(app).toContain('verificaPassword({');
    expect(app).toMatch(/<BloccoInattivita[\s\S]*onEsci=\{\(\) => performLogout\(false\)\}/);
    // l'hook sta prima di qualunque "return" del componente (regole degli hook)
    expect(app.indexOf('useBloccoInattivita(authToken')).toBeLessThan(app.indexOf('if (authToken && forcePasswordChange)'));
  });
});
