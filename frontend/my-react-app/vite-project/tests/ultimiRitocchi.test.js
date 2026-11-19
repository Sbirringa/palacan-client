// tests/ultimiRitocchi.test.js  [palacan-ultimi_ritocchi]
//
// Ritocchi dopo il Blocco M: membri delle chat private senza chiedere al server, attesa del nome all'avvio per i Free,
// e nessun testo dell'interfaccia solo in italiano.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const CHIAVI = ["dashboard.actions_menu.contact_removed", "dashboard.actions_menu.delete_conversation", "dashboard.actions_menu.delete_conversation_confirm", "dashboard.actions_menu.leave_confirm", "dashboard.actions_menu.panel_title", "dashboard.actions_menu.remove_contact_error", "dashboard.actions_menu.verify_identity", "dashboard.call_screen.answer", "dashboard.call_screen.calling", "dashboard.call_screen.close", "dashboard.call_screen.end_call", "dashboard.call_screen.in_call", "dashboard.call_screen.incoming_video", "dashboard.call_screen.incoming_voice", "dashboard.call_screen.no_calls", "dashboard.call_screen.video_call_aria", "dashboard.call_screen.voice_call_aria", "dashboard.chat_bubble.retry", "dashboard.chat_layout.all_lists", "dashboard.chat_layout.contacts_list_aria", "dashboard.chat_layout.emoji_search", "dashboard.contacts_list.empty", "dashboard.contacts_list.remove", "dashboard.contacts_list.remove_error", "dashboard.contacts_list.removed", "dashboard.contacts_list.title", "dashboard.recovery_code_panel.copied", "dashboard.recovery_code_panel.copy", "dashboard.recovery_code_panel.error", "dashboard.task_errors.create", "dashboard.task_errors.delete", "dashboard.task_errors.status"];
const LINGUE = ['en', 'it', 'de', 'es', 'fr'];
const leggi = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const valore = (dati, chiave) => chiave.split('.').reduce((n, k) => (n && typeof n === 'object' ? n[k] : undefined), dati);

describe('traduzioni', () => {
  const locali = Object.fromEntries(LINGUE.map((l) => [l, JSON.parse(readFileSync(`src/locales/${l}.json`, 'utf8'))]));

  it('ogni chiave nuova c\'e\' in tutte e 5 le lingue, e fuori dall\'italiano non e\' italiana', () => {
    for (const chiave of CHIAVI) {
      for (const l of LINGUE) {
        const v = valore(locali[l], chiave);
        expect(typeof v === 'string' && v.length > 0, `${l}: ${chiave}`).toBe(true);
      }
      expect(valore(locali.en, chiave)).not.toBe(valore(locali.it, chiave));
    }
  });

  it('la Dashboard non ha piu\' i testi fissi in italiano', () => {
    const dash = leggi('src/pages/Dashboard.jsx');
    for (const testo of ['aria-label="Chiudi"', '>Nessuna chiamata ancora<', "'Chiamata in arrivo…'", 'aria-label="Rispondi"',
      "'In chiamata'", 'aria-label="Chiudi chiamata"', "'Copia codice'", 'searchPlaceholder="Cerca emoji..."',
      '            Tutte\n', 'aria-label="Chiamata"', 'aria-label="Videochiamata"', "'Errore creazione task'"]) {
      expect(dash, testo).not.toContain(testo);
    }
  });
});

describe('collegamenti', () => {
  it('chat privata: i membri dallo stato firmato, senza /participants', () => {
    const api = leggi('src/apiService.js');
    expect(api).toContain("if (await privataNota(safeRoomId).catch(() => false)) {\n    const dalloStato = await membriDalloStato(safeRoomId, token);");
  });

  it('all\'avvio un account senza azienda aspetta il nome invece di andare al server come aziendale', () => {
    const api = leggi('src/apiService.js');
    expect(api).toContain('if (azienda) return false;\n  return attendiUtenteNomi(2000);');
    expect(api).not.toContain('  if (!utenteCorrenteNomi()) return false;\n  try {\n    const azienda');
  });
});
