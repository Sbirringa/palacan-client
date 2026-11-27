// tests/zapCorrezioni.test.js  [palacan-zap_correzioni]
//
// Correzioni dopo OWASP ZAP e la revisione dei testi pubblici:
//   - i campi di ricerca hanno name e autoComplete="off" (il browser non li compila e non ricorda cosa si cerca);
//   - rotazione della sessione Megolm piu' stretta: 50 messaggi o 24 ore (rinnovo post-quantum periodico);
//   - pagina per le aziende: tolta la frase falsa "l'amministratore non vede chi ha mandato un messaggio"
//     (il mittente e' sigillato per la chiave dell'azienda, che l'amministratore puo' aprire);
//   - pagina Documenti: la copertina dei PDF indica la data della versione, non il commit.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const leggi = (...p) => readFileSync(join(...p), 'utf8');

describe('correzioni dopo ZAP', () => {
  it('ogni campo di ricerca della dashboard ha name e autoComplete="off"', () => {
    const d = leggi('src', 'pages', 'Dashboard.jsx');
    for (const [chiave, nome] of [
      ['dashboard.chat_layout.search_placeholder', 'cerca_chat'],
      ['dashboard.add_friend_panel.search_placeholder', 'cerca_utente'],
      ['dashboard.contact_requests.search_placeholder', 'cerca_richieste'],
      ['dashboard.admin_panel.search_user_placeholder', 'cerca_dipendente'],
    ]) {
      const i = d.indexOf(`placeholder={t('${chiave}')}`);
      expect(i, chiave).toBeGreaterThan(-1);
      const dopo = d.slice(i, i + 200);
      expect(dopo, chiave).toContain(`name="${nome}"`);
      expect(dopo, chiave).toContain('autoComplete="off"');
    }
  });

  it('rotazione Megolm: 50 messaggi o 24 ore', () => {
    const app = leggi('src', 'App.jsx');
    expect(app).toContain('const ROOM_KEY_MAX_MESSAGES = 50;');
    expect(app).toContain('const ROOM_KEY_MAX_AGE_MS = 24 * 60 * 60 * 1000;');
    expect(app).not.toContain('ROOM_KEY_MAX_MESSAGES = 100');
  });

  it('i testi pubblici dicono 50 messaggi e 24 ore, in ogni lingua', () => {
    const t = leggi('src', 'public', 'testiPagine.js');
    for (const vecchio of ['100 messages or 7 days', '100 messaggi o 7 giorni', '100 messages ou 7 jours', '100 mensajes o 7 días', '100 Nachrichten oder 7 Tagen']) {
      expect(t, vecchio).not.toContain(vecchio);
    }
    for (const nuovo of ['50 messages or 24 hours', '50 messaggi o 24 ore', '50 messages ou 24 heures', '50 mensajes o 24 horas', '50 Nachrichten oder 24 Stunden']) {
      expect(t, nuovo).toContain(nuovo);
    }
  });

  it('nessuna lingua dice che l\'amministratore non vede chi ha mandato un messaggio', () => {
    const t = leggi('src', 'public', 'testiPagine.js');
    for (const falso of ['See who sent a message', 'Vedere chi ha mandato un messaggio', 'Voir qui a envoyé un message', 'Ver quién ha enviado un mensaje', 'Sehen, wer eine Nachricht geschickt hat']) {
      expect(t, falso).not.toContain(falso);
    }
  });

  it('la pagina Documenti non dice piu\' che la copertina indica il commit', () => {
    const t = leggi('src', 'public', 'testiPagine.js');
    for (const vecchio of ['names the commit of the public repository', 'indica il commit del repository', 'indique le commit du dépôt', 'indica el commit del repositorio', 'stehen der Commit des öffentlichen']) {
      expect(t, vecchio).not.toContain(vecchio);
    }
  });
});
