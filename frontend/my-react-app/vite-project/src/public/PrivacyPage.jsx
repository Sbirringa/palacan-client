// frontend/src/public/PrivacyPage.jsx  [palacan-dic12]
//
// Informativa privacy in 5 lingue (testiLegali.js), allineata a docs/ARCHITECTURE.md: cosa conserva il server, cosa
// no, perche', per quanto, dove, i diritti, l'eta' minima. Prima era solo in italiano e generica.
import React from 'react';
import PublicLayout from './PublicLayout';
import PaginaLegale from './PaginaLegale';
import { useTestiLegali, TESTI_LEGALI } from './testiLegali';

export default function PrivacyPage() {
  const testi = useTestiLegali();
  const lingua = Object.keys(TESTI_LEGALI).find((l) => TESTI_LEGALI[l] === testi) || 'en';
  return (
    <PublicLayout>
      <PaginaLegale testi={testi} pagina="privacy" lingua={lingua} conContatto />
    </PublicLayout>
  );
}
