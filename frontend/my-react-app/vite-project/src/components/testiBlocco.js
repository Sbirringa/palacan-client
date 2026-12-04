// src/components/testiBlocco.js  [palacan-dic13]
// Testi della schermata di blocco dopo 30 minuti di inattivita', in 5 lingue (inglese = riserva).
import { useTranslation } from 'react-i18next';

export const TESTI_BLOCCO = {
  en: { title: 'Palacan is locked', text: 'To protect your chats, after 30 minutes without activity you need your password again. Nothing has been deleted.', password: 'Password', unlock: 'Unlock', unlocking: 'Checking…', wrong: 'Wrong password.', tooMany: 'Too many attempts. Try again in a few minutes.', network: 'Cannot reach the server. Try again.', logout: 'Log out' },
  it: { title: 'Palacan è bloccato', text: 'Per proteggere le tue chat, dopo 30 minuti senza attività serve di nuovo la password. Non è stato cancellato niente.', password: 'Password', unlock: 'Sblocca', unlocking: 'Controllo…', wrong: 'Password non corretta.', tooMany: 'Troppi tentativi. Riprova tra qualche minuto.', network: 'Non riesco a contattare il server. Riprova.', logout: 'Esci' },
  fr: { title: 'Palacan est verrouillé', text: 'Pour protéger tes discussions, après 30 minutes sans activité ton mot de passe est de nouveau nécessaire. Rien n’a été supprimé.', password: 'Mot de passe', unlock: 'Déverrouiller', unlocking: 'Vérification…', wrong: 'Mot de passe incorrect.', tooMany: 'Trop de tentatives. Réessaie dans quelques minutes.', network: 'Impossible de joindre le serveur. Réessaie.', logout: 'Se déconnecter' },
  es: { title: 'Palacan está bloqueado', text: 'Para proteger tus chats, tras 30 minutos sin actividad vuelve a hacer falta la contraseña. No se ha borrado nada.', password: 'Contraseña', unlock: 'Desbloquear', unlocking: 'Comprobando…', wrong: 'Contraseña incorrecta.', tooMany: 'Demasiados intentos. Vuelve a intentarlo en unos minutos.', network: 'No se puede contactar con el servidor. Inténtalo de nuevo.', logout: 'Cerrar sesión' },
  de: { title: 'Palacan ist gesperrt', text: 'Zum Schutz deiner Chats brauchst du nach 30 Minuten ohne Aktivität wieder dein Passwort. Es wurde nichts gelöscht.', password: 'Passwort', unlock: 'Entsperren', unlocking: 'Wird geprüft…', wrong: 'Falsches Passwort.', tooMany: 'Zu viele Versuche. Versuche es in ein paar Minuten erneut.', network: 'Der Server ist nicht erreichbar. Versuche es erneut.', logout: 'Abmelden' },
};

export function useTestiBlocco() {
  const { i18n } = useTranslation();
  const lingua = String((i18n && (i18n.resolvedLanguage || i18n.language)) || 'en').split('-')[0];
  return TESTI_BLOCCO[lingua] || TESTI_BLOCCO.en;
}
