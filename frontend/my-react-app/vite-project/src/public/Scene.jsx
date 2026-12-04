// src/public/Scene.jsx  [palacan-dic9]
//
// Blocchi delle pagine pubbliche rifatte "a scene": una frase forte con due righe di spiegazione e, accanto, un piccolo
// pezzo d'app disegnato che MOSTRA la cosa invece di elencarla. Stessa identita' della home e di PublicLayout
// (Abisso, Luce, Nebbia, Ghiaccio, Ambra, Geist). Le scene compaiono piano mentre si scorre, tranne con
// "riduci movimento". Tutti i blocchi sono "not-prose": gli stili dell'articolo di PublicLayout non li toccano.
import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { BRAND, SPETTRO, FONT_MONO, useInViewSicuro } from '../components/palacanBrand';

export const MONO = { fontFamily: FONT_MONO };
export const TESTO_TENUE = 'rgba(243,241,236,0.76)';
export const SUPERFICIE = BRAND.grafite;
export const SUPERFICIE_SCURA = '#0B0C13';
export const BORDO = BRAND.linea;

/** Fa comparire il contenuto con una dissolvenza morbida quando entra nella finestra. */
export function Comparsa({ children, ritardo = 0, className, style }) {
  const ref = useRef(null);
  const visibile = useInViewSicuro(ref, { once: true, margin: '-80px' });
  const riduci = useReducedMotion();
  return (
    <motion.div
      ref={ref}
      className={className}
      style={style}
      initial={riduci ? false : { opacity: 0, y: 28 }}
      animate={visibile || riduci ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.9, delay: ritardo, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Etichetta piccola in maiuscolo, carattere monospaziato. */
export function Etichetta({ children, colore = BRAND.nebbia, style }) {
  return (
    <p style={{ ...MONO, margin: 0, fontSize: 11, letterSpacing: '0.16em', textTransform: 'uppercase', color: colore, ...style }}>
      {children}
    </p>
  );
}

/** Titolo di scena su due righe: la seconda in grigio. */
export function TitoloScena({ titolo, grigio, as: Tag = 'h2' }) {
  return (
    <Tag style={{ margin: '0 0 18px', fontWeight: 300, fontSize: 'clamp(32px, 4vw, 52px)', lineHeight: 1.05, letterSpacing: '-0.04em', color: BRAND.luce }}>
      {titolo}
      {grigio ? <><br /><span style={{ color: BRAND.nebbia }}>{grigio}</span></> : null}
    </Tag>
  );
}

/** Una scena: testo da una parte, disegno dall'altra (inversa = disegno a sinistra). */
export function Scena({ id, titolo, grigio, testo, sopra, sotto, inversa = false, children }) {
  return (
    <section
      id={id}
      className="not-prose"
      style={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', flexDirection: inversa ? 'row-reverse' : 'row',
        gap: 'clamp(32px, 6vw, 96px)', padding: 'clamp(64px, 9vw, 120px) 0', borderTop: `1px solid ${BORDO}`,
      }}
    >
      <Comparsa style={{ flex: '1 1 360px', minWidth: 0 }}>
        {sopra ? <Etichetta colore={BRAND.ghiaccio} style={{ marginBottom: 18 }}>{sopra}</Etichetta> : null}
        <TitoloScena titolo={titolo} grigio={grigio} />
        {(Array.isArray(testo) ? testo : [testo]).map((p, i) => (
          <p key={i} style={{ margin: i ? '16px 0 0' : 0, maxWidth: 460, fontSize: 17, lineHeight: 1.7, fontWeight: 300, color: TESTO_TENUE }}>{p}</p>
        ))}
        {sotto}
      </Comparsa>
      <Comparsa ritardo={0.12} style={{ flex: '1 1 380px', minWidth: 0, display: 'flex', justifyContent: 'center' }}>
        {children}
      </Comparsa>
    </section>
  );
}

/** Pulsante a pillola: un collegamento interno (to) o esterno (href). */
export function Pillola({ to, href, primario = false, children }) {
  const stile = {
    display: 'inline-flex', alignItems: 'center', minHeight: 52, padding: '0 28px', borderRadius: 999, fontSize: 16,
    textDecoration: 'none', fontWeight: primario ? 500 : 400,
    background: primario ? BRAND.luce : 'transparent', color: primario ? BRAND.abisso : BRAND.luce,
    boxShadow: primario ? 'none' : `inset 0 0 0 1px ${BRAND.lineaForte}`,
  };
  if (href) return <a href={href} className="pl-focus" style={stile}>{children}</a>;
  return <Link to={to || '/'} className="pl-focus" style={stile}>{children}</Link>;
}

/** Chiusura della pagina: frase grande al centro e i pulsanti. */
export function Chiusura({ titolo, grigio, testo, children }) {
  return (
    <section className="not-prose" style={{ padding: 'clamp(64px, 9vw, 120px) 0 clamp(16px, 3vw, 40px)', textAlign: 'center', borderTop: `1px solid ${BORDO}` }}>
      <Comparsa>
        <div aria-hidden="true" style={{ height: 1, maxWidth: 420, margin: '0 auto 56px', background: SPETTRO, opacity: 0.55 }} />
        <h2 style={{ margin: '0 auto 18px', maxWidth: 760, fontWeight: 300, fontSize: 'clamp(36px, 5vw, 64px)', lineHeight: 1.02, letterSpacing: '-0.045em', color: BRAND.luce }}>
          {titolo}
          {grigio ? <><br /><span style={{ color: BRAND.nebbia }}>{grigio}</span></> : null}
        </h2>
        {testo ? <p style={{ margin: '0 auto 32px', maxWidth: 460, fontSize: 17, lineHeight: 1.6, fontWeight: 300, color: TESTO_TENUE }}>{testo}</p> : null}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>{children}</div>
      </Comparsa>
    </section>
  );
}

/** Riquadro scuro con bordo sottile, base dei disegni. */
export function Riquadro({ children, style }) {
  return (
    <div style={{ width: '100%', maxWidth: 420, padding: 26, borderRadius: 26, background: SUPERFICIE_SCURA, boxShadow: `inset 0 0 0 1px ${BRAND.linea}`, ...style }}>
      {children}
    </div>
  );
}
