// src/components/BloccoInattivita.jsx  [palacan-dic13]
//
// Schermata di blocco dopo 30 minuti senza attivita' (utils/bloccoInattivita.js). Copre tutta l'app, che sotto resta
// aperta (i messaggi continuano ad arrivare) ma diventa irraggiungibile: niente clic, niente Tab (#root "inert").
// Per riaprire serve la password; "Esci" fa il logout normale.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lock } from 'lucide-react';
import { BRAND } from './palacanBrand';
import { useTestiBlocco } from './testiBlocco';

export default function BloccoInattivita({ utente, onSblocca, onEsci }) {
  const t = useTestiBlocco();
  const [password, setPassword] = useState('');
  const [errore, setErrore] = useState('');
  const [inCorso, setInCorso] = useState(false);
  const campo = useRef(null);

  useEffect(() => {
    const radice = document.getElementById('root');
    if (radice) radice.setAttribute('inert', '');
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    campo.current?.focus();
    return () => {
      if (radice) radice.removeAttribute('inert');
      document.body.style.overflow = overflow;
    };
  }, []);

  const invia = async (e) => {
    e.preventDefault();
    if (!password || inCorso) return;
    setInCorso(true);
    setErrore('');
    try {
      await onSblocca(password);
      setPassword('');
    } catch (err) {
      setErrore(err && err.tipo === 'troppi' ? t.tooMany : err && err.tipo === 'rete' ? t.network : t.wrong);
      setPassword('');
      campo.current?.focus();
    } finally {
      setInCorso(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="blocco-titolo"
      style={{ position: 'fixed', inset: 0, zIndex: 2147483000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: `radial-gradient(ellipse at 50% 30%, rgba(157,180,255,0.12), ${BRAND.abisso} 65%)`, color: BRAND.luce, fontFamily: "'Geist', ui-sans-serif, system-ui, sans-serif" }}
    >
      <form onSubmit={invia} style={{ width: '100%', maxWidth: 380, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 16 }}>
        <span aria-hidden="true" style={{ width: 56, height: 56, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(243,241,236,0.06)', boxShadow: `inset 0 0 0 1px ${BRAND.linea}` }}>
          <Lock size={22} color={BRAND.ghiaccio} />
        </span>
        <h1 id="blocco-titolo" style={{ margin: 0, fontSize: 28, fontWeight: 300, letterSpacing: '-0.03em' }}>{t.title}</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: BRAND.nebbia }}>{t.text}</p>
        <p style={{ margin: '4px 0 0', fontSize: 15 }}>@{utente}</p>
        <label htmlFor="blocco-password" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{t.password}</label>
        <input
          ref={campo}
          id="blocco-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t.password}
          aria-invalid={errore ? 'true' : 'false'}
          aria-describedby={errore ? 'blocco-errore' : undefined}
          style={{ width: '100%', boxSizing: 'border-box', minHeight: 48, padding: '0 18px', borderRadius: 14, border: 0, outline: 'none', background: 'rgba(243,241,236,0.05)', boxShadow: `inset 0 0 0 1px ${errore ? 'rgba(200,80,74,0.6)' : BRAND.lineaForte}`, color: BRAND.luce, fontSize: 16, fontFamily: 'inherit' }}
        />
        {errore ? <p id="blocco-errore" role="alert" style={{ margin: 0, fontSize: 14, color: '#E8968F' }}>{errore}</p> : null}
        <button type="submit" disabled={!password || inCorso} style={{ width: '100%', minHeight: 48, borderRadius: 999, border: 0, background: BRAND.luce, color: BRAND.abisso, fontSize: 15, fontWeight: 500, fontFamily: 'inherit', cursor: !password || inCorso ? 'default' : 'pointer', opacity: !password || inCorso ? 0.6 : 1 }}>
          {inCorso ? t.unlocking : t.unlock}
        </button>
        <button type="button" onClick={onEsci} style={{ minHeight: 44, padding: '0 16px', border: 0, background: 'transparent', color: BRAND.nebbia, fontSize: 14, fontFamily: 'inherit', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>
          {t.logout}
        </button>
      </form>
    </div>,
    document.body,
  );
}
