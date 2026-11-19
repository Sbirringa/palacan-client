// tests/m6a5d2b1ConChi.test.js  [palacan-m6a5d2b1]
//
// Chat diretta appena ricevuta: lo stato firmato non si sa ancora verificare (la chiave di firma dell'altro arriva con
// la sua prima chiave di stanza). Il dispositivo ricorda con chi e' la chat (dalla busta verificata o da chi la crea):
// serve per il nome nell'elenco e per chiedere le chiavi mancanti all'altro.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { impostaUtenteNomi } from '../src/utils/nomiStanze';
import { applicaElenco, segnaCon, conChi } from '../src/utils/elencoStanze';

const ID = '11111111-2222-4333-8444-666666666666';

describe('M6a5d2b1 - con chi e\' la chat diretta', () => {
  it('ricordato sul dispositivo, solo per una chat nota', async () => {
    await impostaUtenteNomi('ada');
    expect(segnaCon(ID, 'bea')).toBe(false);  // chat non ancora nell'elenco
    await applicaElenco([{ id: ID, room_kind: 'direct', workspace_id: null, is_corporate: false }]);
    expect(segnaCon(ID, 'bea')).toBe(true);
    expect(conChi(ID)).toBe('bea');
    expect(segnaCon(ID, 'bea')).toBe(false);  // gia' cosi'
    expect(conChi('altra')).toBe(null);
  });

  it('collegamenti: nome nell\'elenco e membri quando lo stato non si sa ancora verificare', () => {
    const api = readFileSync('src/apiService.js', 'utf8');
    expect(api).toContain('if (diretta && !altri.length && conChi(id)) altri.push(conChi(id));');
    expect(api).toContain('if (!stato && conChi(id)) stato = { membri: [io, conChi(id)] };');
    const chat = readFileSync('src/utils/chatDirette.js', 'utf8');
    expect(chat).toContain('segnaCon(stanza.id, chi);');
    expect(chat).toContain('segnaCon(stanza, da);');
  });
});
