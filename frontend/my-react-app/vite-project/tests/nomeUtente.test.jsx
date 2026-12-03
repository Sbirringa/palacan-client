// tests/nomeUtente.test.jsx  [palacan-dic7]
//
// Nomi utente NUOVI: solo a-z 0-9 . _ -, primo carattere lettera o numero, 3-50 caratteri (stessa regola del server).
// In registrazione il campo scrive in minuscolo, mostra la regola se il nome non va bene, e non registra niente.
// Attivazione azienda e nuovo dipendente: minuscole e attributo pattern. L'accesso resta libero.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

vi.mock('../src/apiService', () => ({ resetPasswordWithRecoveryCode: vi.fn() }));
const tStabile = (key) => key;
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: tStabile }) }));

import { nomeUtenteValido, SCHEMA_NOME_UTENTE_HTML } from '../src/utils/nomeUtente';
import UnifiedAuthCard from '../src/components/UnifiedAuthCard.jsx';
import WorkspaceActivationWizard from '../src/components/WorkspaceActivationWizard.jsx';

const CATTIVI = ['Mario', 'mаrio', 'mario rossi', 'mario​', '‮mario', 'marìo', '.mario', '-mario', 'ma',
  'm'.repeat(51), 'mario@casa', ' mario', 'mario ', 'mario\n', ''];
const BUONI = ['mario', 'mario.rossi', 'mario_rossi', 'mario-rossi', 'm4r10', '123', 'a.b', 'm'.repeat(50)];

function props(overrides = {}) {
  return {
    view: 'register', onViewChange: vi.fn(), loginUser: '', setLoginUser: vi.fn(),
    loginPass: 'Password-Valida-123!', setLoginPass: vi.fn(), onLogin: vi.fn(), onRegister: vi.fn(),
    authError: '', loading: false, isOlmReady: true, onClose: vi.fn(), ...overrides,
  };
}

beforeEach(() => vi.clearAllMocks());

describe('regola dei nomi utente nuovi', () => {
  it.each(BUONI)('accetta %j', (nome) => expect(nomeUtenteValido(nome)).toBe(true));
  it.each(CATTIVI)('rifiuta %j', (nome) => expect(nomeUtenteValido(nome)).toBe(false));

  it('rifiuta valori che non sono testo', () => {
    for (const v of [null, undefined, 123, {}]) expect(nomeUtenteValido(v)).toBe(false);
  });

  it('l\'attributo pattern del browser accetta e rifiuta gli stessi nomi', () => {
    const schema = new RegExp(`^(?:${SCHEMA_NOME_UTENTE_HTML})$`, 'v');
    for (const nome of BUONI) expect(schema.test(nome), nome).toBe(true);
    for (const nome of CATTIVI) expect(schema.test(nome), JSON.stringify(nome)).toBe(false);
  });

  it('tutte e 5 le lingue hanno il testo della regola', () => {
    for (const lingua of ['it', 'en', 'es', 'fr', 'de']) {
      const testi = JSON.parse(readFileSync(join('src', 'locales', `${lingua}.json`), 'utf8'));
      expect(testi.account.username_rules, lingua).toMatch(/50/);
    }
  });
});

describe('registrazione', () => {
  it('scrive il nome in minuscolo', () => {
    const p = props();
    render(<UnifiedAuthCard {...p} />);
    fireEvent.change(document.getElementById('consumer-username'), { target: { value: 'MaRio' } });
    expect(p.setLoginUser).toHaveBeenCalledWith('mario');
  });

  it('nome non ammesso: regola visibile, pulsante spento, niente registrazione neanche con Invio', () => {
    const p = props({ loginUser: 'mario rossi' });
    render(<UnifiedAuthCard {...p} />);
    expect(screen.getByText('account.username_rules')).toBeInTheDocument();
    fireEvent.keyDown(document.getElementById('consumer-password'), { key: 'Enter' });
    expect(p.onRegister).not.toHaveBeenCalled();
    expect(screen.getByText('account.title_register', { selector: 'span' }).closest('button')).toBeDisabled();
  });

  it('nome ammesso: nessuna regola mostrata', () => {
    render(<UnifiedAuthCard {...props({ loginUser: 'mario.rossi' })} />);
    expect(screen.queryByText('account.username_rules')).toBeNull();
  });

  it('accesso: i nomi gia\' registrati si scrivono come sono', () => {
    const p = props({ view: 'login' });
    render(<UnifiedAuthCard {...p} />);
    fireEvent.change(document.getElementById('consumer-username'), { target: { value: 'Vecchio_Nome' } });
    expect(p.setLoginUser).toHaveBeenCalledWith('Vecchio_Nome');
    expect(screen.queryByText('account.username_rules')).toBeNull();
  });
});

describe('altri punti dove nasce un nome', () => {
  const base = {
    companyName: '', setCompanyName: vi.fn(), licenseToken: '', setLicenseToken: vi.fn(),
    enterpriseUsername: '', enterprisePassword: '', setEnterprisePassword: vi.fn(),
    loading: false, enterpriseError: '', onSubmit: vi.fn(), onClose: vi.fn(), onSwitchToActivation: vi.fn(),
  };

  it('attivazione azienda: minuscole e regola; accesso azienda: nome libero', () => {
    const nuovo = vi.fn();
    const { unmount } = render(<WorkspaceActivationWizard {...base} isActivationMode setEnterpriseUsername={nuovo} />);
    const campo = document.getElementById('workspace-username');
    expect(campo.getAttribute('pattern')).toBe(SCHEMA_NOME_UTENTE_HTML);
    fireEvent.change(campo, { target: { value: 'Admin.Uno' } });
    expect(nuovo).toHaveBeenCalledWith('admin.uno');
    unmount();

    const accesso = vi.fn();
    render(<WorkspaceActivationWizard {...base} isActivationMode={false} setEnterpriseUsername={accesso} />);
    const campo2 = document.getElementById('workspace-username');
    expect(campo2.hasAttribute('pattern')).toBe(false);
    fireEvent.change(campo2, { target: { value: 'Admin.Uno' } });
    expect(accesso).toHaveBeenCalledWith('Admin.Uno');
  });

  it('pannello amministratore: il campo del nuovo dipendente usa la stessa regola', () => {
    const codice = readFileSync(join('src', 'pages', 'Dashboard.jsx'), 'utf8');
    expect(codice).toContain('onChange={(e) => setNewEmpUser(e.target.value.toLowerCase())}');
    expect(codice).toContain('pattern={SCHEMA_NOME_UTENTE_HTML');
  });
});
