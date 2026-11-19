// tests/m3bStanze.test.js  [palacan-m3b]
//
// Blocco M, fase M3b (app): ordine delle chat deciso dal dispositivo, versione d'ingresso nei gruppi al posto
// dell'ora, scadenza dei compiti dentro il contenuto cifrato, blocchi per numero d'ordine.
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { impostaUtenteAttivita, segnaAttivita, ordinaStanze, ultimaAttivita } from '../src/utils/ultimaAttivita';
import { registraCreatore, leggiCreatore } from '../src/utils/creatoriChiavi';
import { chiaviDaInoltrare } from '../src/utils/richiesteChiavi';

const ORA = Date.parse('2026-11-16T12:00:00Z');

beforeEach(() => {
  localStorage.clear();
  impostaUtenteAttivita('alice');
});
afterEach(() => vi.useRealTimers());

describe('ordine delle chat sul dispositivo', () => {
  it('l\'ora dell\'ultimo messaggio decifrato decide l\'ordine', () => {
    vi.useFakeTimers();
    vi.setSystemTime(ORA);
    segnaAttivita('a', '2026-11-16T09:00:00.000Z');
    segnaAttivita('b', '2026-11-16T11:00:00.000Z');
    segnaAttivita('b', '2026-11-16T10:00:00.000Z'); // piu' vecchia: non torna indietro
    const ordinate = ordinaStanze([{ id: 'a' }, { id: 'c' }, { id: 'b' }]);
    expect(ordinate.map((s) => s.id)).toEqual(['b', 'a', 'c']);
    expect(ordinate[0].last_message_at).toBe('2026-11-16T11:00:00.000Z');
    expect(ordinate[2].last_message_at).toBeUndefined();
  });

  it('segnaAttivita restituisce l\'ora com\'e\' e ignora ore assurde', () => {
    vi.useFakeTimers();
    vi.setSystemTime(ORA);
    expect(segnaAttivita('a', 'boh')).toBe('boh');
    expect(segnaAttivita('a', '2030-01-01T00:00:00Z')).toBe('2030-01-01T00:00:00Z');
    expect(ultimaAttivita('a')).toBeNull();
  });

  it('un numero d\'ordine cresciuto dall\'ultima volta vuol dire "nuovo messaggio adesso"', () => {
    const prima = ordinaStanze([{ id: 'a', ultimo_numero: 5 }, { id: 'b', ultimo_numero: 3 }], ORA);
    expect(prima.map((s) => s.id)).toEqual(['a', 'b']); // prima volta: solo memorizzati
    const dopo = ordinaStanze([{ id: 'a', ultimo_numero: 5 }, { id: 'b', ultimo_numero: 4 }], ORA + 1000);
    expect(dopo.map((s) => s.id)).toEqual(['b', 'a']);
    expect(Date.parse(dopo[0].last_message_at)).toBe(ORA + 1000);
  });

  it('ogni utente ha il suo ordine; senza utente non si scrive niente', () => {
    segnaAttivita('a', new Date().toISOString());
    impostaUtenteAttivita('bob');
    expect(ultimaAttivita('a')).toBeNull();
    impostaUtenteAttivita(null);
    segnaAttivita('z', new Date().toISOString());
    expect(Object.keys(localStorage).filter((k) => k.includes('ultima_attivita'))).toEqual(['palacan_ultima_attivita_alice']);
  });
});

describe('ingresso nei gruppi per versione dei membri', () => {
  it('il registro delle chiavi proprie ricorda la versione dei membri', () => {
    registraCreatore('alice', 's1', { utente: 'alice', verifica: 'propria', stanza: 'S', versione: 7 });
    registraCreatore('alice', 's2', { utente: 'alice', verifica: 'propria', stanza: 'S' });
    expect(leggiCreatore('alice', 's1').versione).toBe(7);
    expect(leggiCreatore('alice', 's2').versione).toBeUndefined();
  });

  it('si inoltrano solo le chiavi nate quando chi chiede era gia\' dentro', () => {
    registraCreatore('alice', 'v6', { utente: 'alice', verifica: 'propria', stanza: 'S', versione: 6 });
    registraCreatore('alice', 'v7', { utente: 'alice', verifica: 'propria', stanza: 'S', versione: 7 });
    registraCreatore('alice', 'v8', { utente: 'alice', verifica: 'propria', stanza: 'S', versione: 8 });
    const sessioniEntranti = { v6: {}, v7: {}, v8: {} };
    const base = { io: 'alice', richiedente: 'bob', stanza: 'S', sessioniEntranti };
    expect(chiaviDaInoltrare({ ...base, partecipanti: [{ username: 'bob', ingresso_versione: 7 }] }).sort()).toEqual(['v7', 'v8']);
    expect(chiaviDaInoltrare({ ...base, partecipanti: [{ username: 'bob', ingressoVersione: '8' }] })).toEqual(['v8']);
    expect(chiaviDaInoltrare({ ...base, partecipanti: [{ username: 'bob', joined_at: '2026-01-01T00:00:00Z' }] })).toEqual([]);
  });
});

describe('collegamenti nell\'app', () => {
  const app = () => readFileSync('src/App.jsx', 'utf8');
  const api = () => readFileSync('src/apiService.js', 'utf8');

  it('la chiave propria registra la versione dei membri', () => {
    expect(app()).toMatch(/verifica: 'propria', stanza: normalizedRoom, versione: olmService\.loadRoomMembershipVersion\(username, normalizedRoom\)/);
  });

  it('il blocco guarda il numero d\'ordine del messaggio, non l\'ora', () => {
    const a = app();
    const i = a.indexOf('if (messaggioDaBloccato(');
    expect(a.slice(i, i + 200)).toContain('messageId,');
    expect(a.slice(i, i + 200)).not.toContain('oraMessaggio');
  });

  it('la scadenza del compito viaggia cifrata, il server non la riceve', () => {
    const a = app();
    const i = a.indexOf('const handleCreateTask');
    const blocco = a.slice(i, a.indexOf('const decryptTaskList', i));
    expect(blocco).toContain('due_date: dueDate || null,  // [palacan-m3b]');
    expect(blocco).toContain('due_date: null,');
    expect(a).toContain('due_date: (parsed && parsed.due_date) || null,');
  });

  it('elenco delle chat ordinato sul dispositivo e numeri d\'ordine della cronologia ricordati', () => {
    const s = api();
    expect(s).toContain('ordinaStanze(await applicaElenco(res.map(normalizeRoom)))');  // [palacan-m6a1] passando dall'elenco del dispositivo
    expect(s).toContain("import { ricordaNumeri } from './utils/bloccati';");
    expect(s.split('ricordaNumeri(').length - 1).toBe(2); // i due percorsi della cronologia
    expect(app()).toContain('created_at: segnaAttivita(normalizedRoom, oraMessaggio(parsed, createdAt))');
    expect(app()).toContain('impostaUtenteAttivita(currentUsername);');
  });
});
