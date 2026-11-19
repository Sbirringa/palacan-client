// tests/rinominaGruppoPrivato.test.js  [palacan-rinomina_gruppo]
//
// Gruppi privati (Blocco M): il server non sa chi li ha creati, quindi non puo' decidere chi li rinomina. Decide lo stato
// firmato del gruppo: solo il creatore. L'app non chiede piu' il permesso al server e accetta un nome nuovo arrivato in
// un messaggio cifrato solo se lo manda il creatore (un altro membro non puo' rinominare il gruppo per tutti).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';

const memoria = vi.hoisted(() => ({ stati: {} }));
vi.mock('../src/utils/statoGruppo', async (originale) => ({
  ...(await originale()),
  statoConosciuto: (id) => memoria.stati[String(id)] || null,
}));

import * as api from '../src/apiService';

const leggi = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

beforeEach(() => { memoria.stati = {}; });

describe('creatore di un gruppo privato, dallo stato firmato', () => {
  it('stato conosciuto: il creatore e\' quello dello stato', () => {
    memoria.stati.g1 = { creatore: 'alice', membri: ['alice', 'bob'] };
    expect(api.creatoreGruppoNoto('g1')).toBe('alice');
  });

  it('stato non conosciuto o senza creatore: nessuno (si aspetta lo stato, il nome arriva con quello)', () => {
    expect(api.creatoreGruppoNoto('g2')).toBe(null);
    memoria.stati.g3 = { membri: ['alice'] };
    expect(api.creatoreGruppoNoto('g3')).toBe(null);
    expect(api.creatoreGruppoNoto('')).toBe(null);
    expect(api.creatoreGruppoNoto(null)).toBe(null);
  });
});

describe('collegamenti', () => {
  it('Dashboard: gruppo privato rinominato senza chiedere al server, solo dal creatore; voce nascosta agli altri', () => {
    const dash = leggi('src/pages/Dashboard.jsx');
    expect(dash).toContain("if (privato && apiService.creatoreGruppoNoto(room.id) !== currentUsername) throw new Error(t('account.group_rename_only_creator'));");
    expect(dash).toContain('if (!privato) await apiService.renameRoom(room.id, value.trim(), authToken);');
    expect(dash).not.toContain("privato ? ' ' : value.trim()");
    expect(dash).toContain('onRename={puoRinominare(currentRoom, currentUsername) ? () => setShowRenamePanel(true) : undefined}');
    expect(dash).toContain('function puoRinominare(stanza, io) {');
  });

  it('App: un nome nuovo in un messaggio cifrato vale solo se lo manda il creatore', () => {
    const app = leggi('src/App.jsx');
    expect(app).toContain('if (apiService.creatoreGruppoNoto(normalizedRoom) === verificaMittente.mittente) {');
  });

  it('la frase c\'e\' in tutte e 5 le lingue', () => {
    for (const l of ['it', 'en', 'de', 'es', 'fr']) {
      const frase = JSON.parse(readFileSync(`src/locales/${l}.json`, 'utf8')).account.group_rename_only_creator;
      expect(typeof frase === 'string' && frase.length > 10, l).toBe(true);
    }
  });
});
