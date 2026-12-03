// tests/accessoInForm.test.jsx  [palacan-dic5]
//
// I campi di accesso e registrazione stanno dentro un <form>: Chrome non stampa piu' in console il campo password con il
// suo valore ("Password field is not contained in a form"). Il form non invia niente da solo: l'accesso parte solo dal
// pulsante o dal tasto Invio, una volta sola.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

vi.mock('../src/apiService', () => ({ resetPasswordWithRecoveryCode: vi.fn() }));
const tStabile = (key) => key;
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: tStabile }) }));

import UnifiedAuthCard from '../src/components/UnifiedAuthCard.jsx';

function props(overrides = {}) {
  return {
    view: 'login', onViewChange: vi.fn(), loginUser: 'utente_prova', setLoginUser: vi.fn(),
    loginPass: 'Password-di-prova-1', setLoginPass: vi.fn(), onLogin: vi.fn(), onRegister: vi.fn(),
    authError: '', loading: false, isOlmReady: true, onClose: vi.fn(), ...overrides,
  };
}

beforeEach(() => vi.clearAllMocks());

describe('campi di accesso dentro un form', () => {
  it('accesso: nome utente e password stanno nello stesso <form>', () => {
    render(<UnifiedAuthCard {...props()} />);
    const nome = document.getElementById('consumer-username');
    const password = document.getElementById('consumer-password');
    expect(password.closest('form')).not.toBeNull();
    expect(password.closest('form')).toBe(nome.closest('form'));
  });

  it('registrazione: anche la conferma della password sta nel form', () => {
    render(<UnifiedAuthCard {...props({ view: 'register' })} />);
    const conferma = document.getElementById('consumer-password-confirm');
    expect(conferma.closest('form')).toBe(document.getElementById('consumer-password').closest('form'));
  });

  it('il form da solo non invia niente', () => {
    const p = props();
    render(<UnifiedAuthCard {...p} />);
    fireEvent.submit(document.getElementById('consumer-password').closest('form'));
    expect(p.onLogin).not.toHaveBeenCalled();
    expect(p.onRegister).not.toHaveBeenCalled();
  });

  it('Invio nel campo password: un solo accesso', () => {
    const p = props();
    render(<UnifiedAuthCard {...p} />);
    fireEvent.keyDown(document.getElementById('consumer-password'), { key: 'Enter' });
    expect(p.onLogin).toHaveBeenCalledTimes(1);
  });

  it('il pulsante di accesso funziona come prima', () => {
    const p = props();
    render(<UnifiedAuthCard {...p} />);
    fireEvent.click(document.querySelector('.mt-8 button'));
    expect(p.onLogin).toHaveBeenCalledTimes(1);
  });
});
