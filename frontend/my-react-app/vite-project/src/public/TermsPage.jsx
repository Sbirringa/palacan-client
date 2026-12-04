// frontend/src/public/TermsPage.jsx  [palacan-dic12]
//
// Termini di utilizzo in 5 lingue (testiLegali.js): eta' minima 16 anni, account e chiavi, cosa non e' permesso,
// aziende, codice pubblico, responsabilita', legge applicabile. Prima erano solo in italiano e generici.
import React from 'react';
import PublicLayout from './PublicLayout';
import PaginaLegale from './PaginaLegale';
import { useTestiLegali, TESTI_LEGALI } from './testiLegali';

export default function TermsPage() {
  const testi = useTestiLegali();
  const lingua = Object.keys(TESTI_LEGALI).find((l) => TESTI_LEGALI[l] === testi) || 'en';
  return (
    <PublicLayout>
      <PaginaLegale testi={testi} pagina="terms" lingua={lingua} />
    </PublicLayout>
  );
}
