import { useTranslation } from 'react-i18next';

// ============================================================
// Testi della home, della navigazione pubblica e delle sezioni
// "telefoni" e "codice", in 5 lingue. Inglese = default e fallback.
// Seguono la lingua scelta nel selettore (i18next).
// ============================================================

const en = {
  nav: {
    security: 'Security', technology: 'Technology', openSource: 'Source code', documents: 'Documents', ecosystem: 'Ecosystem', about: 'About', faq: 'FAQ',
    privacy: 'Privacy', terms: 'Terms', login: 'Log in', getStarted: 'Get started', home: 'Home',
    menuOpen: 'Open menu', menuClose: 'Close menu', language: 'Language', skip: 'Skip to content',
  },
  hero: {
    tagline: 'Private. From every point of view.',
    sub: "Messages, calls and video, end-to-end encrypted and protected against tomorrow's quantum computers too. Free for everyone. Built for teams as well.",
    cta: 'Get started free', how: 'See how it works',
    hint: 'Move to leave the point of view', replay: 'Replay',
  },
  identity: {
    eyebrow: 'Your identity',
    title1: 'No number. No email.', title2: 'Just a name you choose.',
    sub: 'Other apps start from your phone number. Palacan starts from a name you pick, and nothing else. Try yours.',
    hint: 'Type the name you want', claim: 'Claim this name', note: "Just a preview. You'll confirm it when you sign up.",
    examples: ['maya', 'leo.nord', 'nightowl', 'studio_kobe', 'ana.rt'],
  },
  features: [
    { t: "Messages", d: "Private and group chats, encrypted on your device. Messages can delete themselves after a time you choose." },
    { t: "Calls and video", d: "Voice and video encrypted between devices, always through a relay: the other person never sees your IP address." },
    { t: "Post-quantum protection", d: "Every key exchange pairs classic cryptography with ML-KEM-768, the new NIST standard. What someone records today stays unreadable tomorrow." },
  ],
  journey: {
    eyebrow: 'In transit',
    title: 'A message is never readable in transit.',
    sub: "It leaves your phone already encrypted, crosses the server as scattered fragments, and comes back together only on the recipient's phone.",
    names: ['Maya', 'Leo'],
    messages: ['See you at 8 pm', 'Perfect, see you tonight'],
    phoneOf: (n) => `${n}'s phone`,
    e2e: 'End-to-end encrypted', composer: 'Message',
    status: { sending: 'Sending…', encrypted: 'Encrypted', delivered: 'Delivered', read: 'Read' },
    server: 'Palacan server', serverIdle: 'forwards, never reads', serverActive: 'sees only this', online: 'online',
    steps: ['Written', 'Encrypted on the phone', 'The server sees only fragments', 'Decrypted on arrival', 'Read'],
    foot: 'The server carries the message. It never knows what it says.',
  },
  vault: {
    eyebrow: "Inside the server",
    title: "Write something. See what reaches our database.",
    sub: "Your message is encrypted right here, in your browser, before it goes anywhere. Below you see what our database really keeps for a private chat.",
    placeholder: "Write a message…",
    send: "Encrypt and send",
    you: "you",
    noCrypto: "Your browser does not allow encryption on this page (it needs HTTPS).",
    stepsLabel: "What happens to your message",
    steps: [
      { t: "Your text", d: "What you write, on your device." },
      { t: "Same size", d: "Stretched to 256 bytes: short or long, it looks the same." },
      { t: "Encrypted", d: "Locked in your browser with a key the server never gets." },
      { t: "Saved", d: "The server stores only this row." },
    ],
    cols: { chat: "Chat", sender: "Sender", time: "Time", message: "Message" },
    dbName: "Palacan database",
    savedDetail: "one more row",
    notStored: "not stored",
    rows: (n) => `${n} rows`,
    sameSize: (b) => `Every row: ${b} bytes, whatever you wrote`,
    open: "Open with your key",
    close: "Lock again",
    openedNote: "Only your row opens: the others were encrypted with keys this page does not have. The server has none of them.",
    caption: "No name, no time, no readable text: the server knows only that a chat with a random code has one more message.",
    foot: "Real AES-256-GCM encryption, done in your browser with a key that exists only on this page. In the app, messages are encrypted with Megolm, and the keys travel in a post-quantum envelope.",
  },
  code: {
    eyebrow: 'Source code', title: "Don't trust us. Read the code.", sub: "Everything this page tells you is written in our public code. Here are the real lines: tap or hover over one to read what it does.",
    open: "Open on GitHub",
    tabs: { MESSAGING: "Messages", POSTQUANTUM: "Post-quantum", SIGNATURE: "Signatures", SECURITY: "Backup" },
    lines: {
      MESSAGING: [
        "The exact time goes inside the message, encrypted: the server never stores when you wrote.",
        "The message is stretched to a fixed size, so its length gives nothing away.",
        "Encrypted with Megolm on your device. Only this unreadable text goes to the server.",
        "On arrival, only a device in the chat holding the right key can decrypt it.",
      ],
      POSTQUANTUM: [
        "No post-quantum key for that device? The chat key does not leave. There is no fallback to the old format.",
        "The recipient's post-quantum key must carry a valid signature from their device.",
        "And a hybrid signature too: whoever forged only the classic one, maybe with a future quantum computer, gets nothing.",
        "The chat key is sealed with ML-KEM-768: to open it, an attacker must break both the classic and the post-quantum layer.",
      ],
      SIGNATURE: [
        "First signature: classic Ed25519, made by your device.",
        "Second signature: ML-DSA-65, the post-quantum NIST standard, on the same text.",
        "A key is accepted only if both signatures hold.",
      ],
      SECURITY: [
        "Three passes over the memory: every guess at your passphrase costs time.",
        "64 MB of memory for each attempt: guessing with graphics cards or special chips becomes very expensive.",
        "The backup key is derived from your passphrase with Argon2id, on your device.",
        "It becomes an AES-256-GCM key that encrypts the backup before it leaves.",
      ],
    },
  },
  keys: {
    title: 'Your private keys never leave your device.',
    sub: "Not because of a policy: the protocol itself makes it impossible. Olm for one-to-one chats, Megolm for groups, and a post-quantum layer on top of both.",
    points: [
      "Every message is encrypted on your device before it leaves. The server only moves data it cannot read.",
      "A new encryption step for every message: compromising one message does not compromise the next.",
      "Chat keys travel in a double envelope, classic and post-quantum: to open it, an attacker would have to break both.",
      "Your encrypted backup is protected with Argon2id, resistant to cracking with dedicated hardware.",
    ],
  },
  verify: {
    title: "Know exactly who you're talking to.",
    sub: 'Compare the safety number with the other person, face to face or on a call. If it matches, nobody is in the middle.',
    match: 'The numbers match', undo: 'Undo', done: 'Identity verified', todo: "Compare with the other person's screen",
  },
  devices: {
    title: 'One identity. Every device verified on its own.',
    sub: 'Each device creates and keeps its own keys. No private key is ever shared between devices, not even yours.',
    points: [
      "Review, rename or revoke any device in seconds, right from the app.",
      "Device keys carry a double signature, classic and post-quantum (Ed25519 + ML-DSA-65): a key swapped by someone else gets noticed.",
    ],
  },
  privacy: {
    title: "The server doesn't even know when you write.",
    sub: "Palacan protects not only what you say, but the traces around it. No phone number, no email.",
    points: [
      "No times are stored: not when you send, read or sign in. The order of messages comes from a sequence number.",
      "No IP addresses and no browser details in sessions or in the server logs.",
      "For private chats, the server doesn't keep the list of who is in them.",
      "Push notifications are off: no browser company learns when a message reaches you.",
    ],
  },
  business: {
    eyebrow: 'For business',
    title: 'Free for everyone. Powerful for teams.',
    sub: 'A business workspace adds departments, roles, licenses and employee management, without ever touching message content, not even for admins.',
    points: [
      'Activate your workspace with a license token and create the first admin in minutes.',
      'Granular roles and permissions, from a single room to the whole organization.',
      'Encryption protects every conversation even from admins: not even a compromised account can read it.',
      "The admin log records actions in order, without times and without ever touching message content.",
    ],
    activate: 'Activate your company', login: 'Business login',
  },
  final: { title: 'Your conversations. Your keys. No one else.', cta: 'Create your free account', preparing: 'Preparing encryption on your device…' },
  footer: { tagline: "End-to-end encrypted with Olm and Megolm, with a post-quantum layer.", login: 'Already have an account? Log in' },
};

const it = {
  nav: {
    security: 'Sicurezza', technology: 'Tecnologia', openSource: 'Codice sorgente', documents: 'Documenti', ecosystem: 'Ecosistema', about: 'Chi siamo', faq: 'FAQ',
    privacy: 'Privacy', terms: 'Termini', login: 'Accedi', getStarted: 'Inizia', home: 'Home',
    menuOpen: 'Apri il menu', menuClose: 'Chiudi il menu', language: 'Lingua', skip: 'Vai al contenuto',
  },
  hero: {
    tagline: 'Privato. Da ogni punto di vista.',
    sub: "Messaggi, chiamate e video cifrati end-to-end, protetti anche contro i computer quantistici di domani. Gratis per tutti. Pensato anche per i team.",
    cta: 'Inizia gratis', how: 'Guarda come funziona',
    hint: 'Muoviti per uscire dal punto di vista', replay: 'Rivedi',
  },
  identity: {
    eyebrow: 'La tua identità',
    title1: 'Nessun numero. Nessuna email.', title2: 'Solo un nome che scegli tu.',
    sub: "Le altre app partono dal tuo numero di telefono. Palacan parte da un nome che scegli tu, e da nient'altro. Prova il tuo.",
    hint: 'Scrivi il nome che vuoi', claim: 'Prendi questo nome', note: "Solo un'anteprima: lo confermerai in registrazione.",
    examples: ['maya', 'leo.nord', 'nightowl', 'studio_kobe', 'ana.rt'],
  },
  features: [
    { t: "Messaggi", d: "Chat private e di gruppo cifrate sul tuo dispositivo. I messaggi possono cancellarsi da soli dopo il tempo che scegli tu." },
    { t: "Chiamate e video", d: "Voce e video cifrati tra i dispositivi, sempre attraverso un relay: l'altra persona non vede mai il tuo indirizzo IP." },
    { t: "Protezione post-quantum", d: "Ogni scambio di chiavi unisce la crittografia classica a ML-KEM-768, il nuovo standard del NIST. Quello che qualcuno registra oggi resta illeggibile domani." },
  ],
  journey: {
    eyebrow: 'In transito',
    title: 'Un messaggio non è mai leggibile in transito.',
    sub: 'Esce dal telefono già cifrato, attraversa il server in frammenti sparsi e si ricompone solo sul telefono di chi lo riceve.',
    names: ['Maya', 'Leo'],
    messages: ['Ci vediamo alle 20:00', 'Perfetto, a stasera'],
    phoneOf: (n) => `Telefono di ${n}`,
    e2e: 'Cifratura end-to-end', composer: 'Messaggio',
    status: { sending: 'Invio…', encrypted: 'Cifrato', delivered: 'Consegnato', read: 'Letto' },
    server: 'Server Palacan', serverIdle: 'inoltra, non legge', serverActive: 'vede solo questo', online: 'in linea',
    steps: ['Scritto', 'Cifrato sul telefono', 'Il server vede solo frammenti', "Decifrato all'arrivo", 'Letto'],
    foot: 'Il server trasporta il messaggio. Non sa mai cosa dice.',
  },
  vault: {
    eyebrow: "Dentro il server",
    title: "Scrivi qualcosa. Guarda cosa arriva nel nostro database.",
    sub: "Il tuo messaggio viene cifrato qui, nel tuo browser, prima di andare da qualsiasi parte. Sotto vedi cosa conserva davvero il nostro database per una chat privata.",
    placeholder: "Scrivi un messaggio…",
    send: "Cifra e invia",
    you: "tu",
    noCrypto: "Il tuo browser non consente la cifratura in questa pagina (serve HTTPS).",
    stepsLabel: "Cosa succede al tuo messaggio",
    steps: [
      { t: "Il tuo testo", d: "Quello che scrivi, sul tuo dispositivo." },
      { t: "Stessa misura", d: "Allungato a 256 byte: corto o lungo, sembra uguale." },
      { t: "Cifrato", d: "Chiuso nel tuo browser con una chiave che il server non riceve mai." },
      { t: "Salvato", d: "Il server conserva solo questa riga." },
    ],
    cols: { chat: "Chat", sender: "Mittente", time: "Orario", message: "Messaggio" },
    dbName: "Database di Palacan",
    savedDetail: "una riga in più",
    notStored: "non conservato",
    rows: (n) => `${n} righe`,
    sameSize: (b) => `Ogni riga: ${b} byte, qualunque cosa tu abbia scritto`,
    open: "Apri con la tua chiave",
    close: "Richiudi",
    openedNote: "Si apre solo la tua riga: le altre sono cifrate con chiavi che questa pagina non ha. Il server non ne ha nessuna.",
    caption: "Nessun nome, nessun orario, nessun testo leggibile: il server sa solo che una chat con un codice casuale ha un messaggio in più.",
    foot: "Cifratura AES-256-GCM reale, fatta nel tuo browser con una chiave che esiste solo in questa pagina. Nell’app i messaggi sono cifrati con Megolm e le chiavi viaggiano in una busta post-quantum.",
  },
  code: {
    eyebrow: 'Codice sorgente', title: "Non fidarti di noi. Leggi il codice.", sub: "Tutto quello che questa pagina ti dice è scritto nel nostro codice pubblico. Ecco le righe vere: tocca o passa il mouse su una riga per leggere cosa fa.",
    open: "Apri su GitHub",
    tabs: { MESSAGING: "Messaggi", POSTQUANTUM: "Post-quantum", SIGNATURE: "Firme", SECURITY: "Backup" },
    lines: {
      MESSAGING: [
        "L'ora esatta va dentro il messaggio, cifrata: il server non conserva mai quando hai scritto.",
        "Il messaggio viene allungato a una misura fissa, così la lunghezza non rivela niente.",
        "Cifrato con Megolm sul tuo dispositivo. Al server arriva solo questo testo illeggibile.",
        "All'arrivo, solo un dispositivo della chat con la chiave giusta può decifrarlo.",
      ],
      POSTQUANTUM: [
        "Nessuna chiave post-quantum per quel dispositivo? La chiave della chat non parte. Non si torna al formato vecchio.",
        "La chiave post-quantum del destinatario deve avere una firma valida del suo dispositivo.",
        "E anche una firma ibrida: chi falsificasse solo quella classica, magari con un futuro computer quantistico, non ottiene niente.",
        "La chiave della chat viene sigillata con ML-KEM-768: per aprirla bisognerebbe rompere sia lo strato classico sia quello post-quantum.",
      ],
      SIGNATURE: [
        "Prima firma: Ed25519, quella classica, fatta dal tuo dispositivo.",
        "Seconda firma: ML-DSA-65, lo standard post-quantum del NIST, sullo stesso testo.",
        "Una chiave viene accettata solo se reggono entrambe le firme.",
      ],
      SECURITY: [
        "Tre passate sulla memoria: ogni tentativo di indovinare la passphrase costa tempo.",
        "64 MB di memoria per ogni tentativo: provare con schede grafiche o chip dedicati diventa carissimo.",
        "La chiave del backup nasce dalla tua passphrase con Argon2id, sul tuo dispositivo.",
        "Diventa una chiave AES-256-GCM che cifra il backup prima che parta.",
      ],
    },
  },
  keys: {
    title: 'Le tue chiavi private non lasciano mai il dispositivo.',
    sub: "Non per una regola scritta da qualche parte: è il protocollo stesso a renderlo impossibile. Olm per le chat singole, Megolm per i gruppi e uno strato post-quantum sopra entrambi.",
    points: [
      "Ogni messaggio è cifrato sul tuo dispositivo prima di partire. Il server smista solo dati che non può leggere.",
      "Un nuovo passo di cifratura a ogni messaggio: compromettere un messaggio non compromette il successivo.",
      "Le chiavi delle chat viaggiano in una doppia busta, classica e post-quantum: per aprirla un attaccante dovrebbe romperle entrambe.",
      "Il backup cifrato è protetto con Argon2id, resistente al cracking con hardware dedicato.",
    ],
  },
  verify: {
    title: 'Sai con certezza con chi stai parlando.',
    sub: "Confronta il safety number con l'altra persona, di persona o in chiamata. Se coincide, nessuno si è messo in mezzo.",
    match: 'I numeri coincidono', undo: 'Annulla', done: 'Identità verificata', todo: "Confronta con lo schermo dell'altra persona",
  },
  devices: {
    title: "Un'identità. Ogni dispositivo verificato singolarmente.",
    sub: 'Ogni dispositivo crea e conserva le proprie chiavi. Nessuna chiave privata viene condivisa tra dispositivi, nemmeno tra i tuoi.',
    points: [
      "Rivedi, rinomina o revoca qualsiasi dispositivo in pochi secondi, direttamente dall'app.",
      "Le chiavi dei dispositivi hanno una doppia firma, classica e post-quantum (Ed25519 + ML-DSA-65): una chiave sostituita da altri viene scoperta.",
    ],
  },
  privacy: {
    title: "Il server non sa nemmeno quando scrivi.",
    sub: "Palacan protegge non solo cosa dici, ma anche le tracce intorno. Niente numero di telefono, niente email.",
    points: [
      "Nessun orario conservato: né quando invii, né quando leggi, né quando accedi. L'ordine dei messaggi viene da un numero progressivo.",
      "Nessun indirizzo IP e nessun dato del browser nelle sessioni o nei log del server.",
      "Per le chat private il server non conserva nemmeno chi ne fa parte.",
      "Notifiche push spente: nessuna azienda dei browser sa quando ti arriva un messaggio.",
    ],
  },
  business: {
    eyebrow: 'Per le aziende',
    title: 'Gratis per tutti. Potente per i team.',
    sub: 'Un workspace aziendale aggiunge reparti, ruoli, licenze e gestione dei dipendenti, senza mai toccare il contenuto dei messaggi, nemmeno per gli amministratori.',
    points: [
      'Attiva il workspace con un token di licenza e crea il primo amministratore in pochi minuti.',
      "Ruoli e permessi granulari, da una singola stanza all'intera organizzazione.",
      'La cifratura protegge ogni conversazione anche dagli amministratori: nemmeno un account compromesso può leggerla.',
      "Il registro degli amministratori segna le azioni in ordine, senza orari e senza mai toccare il contenuto dei messaggi.",
    ],
    activate: 'Attiva la tua azienda', login: 'Accesso aziendale',
  },
  final: { title: 'Le tue conversazioni. Le tue chiavi. Nessun altro.', cta: 'Crea il tuo account gratuito', preparing: 'Preparazione della cifratura sul tuo dispositivo…' },
  footer: { tagline: "Cifratura end-to-end con Olm e Megolm, con uno strato post-quantum.", login: 'Hai già un account? Accedi' },
};

const fr = {
  nav: {
    security: 'Sécurité', technology: 'Technologie', openSource: 'Code source', documents: 'Documents', ecosystem: 'Écosystème', about: 'À propos', faq: 'FAQ',
    privacy: 'Confidentialité', terms: 'Conditions', login: 'Se connecter', getStarted: 'Commencer', home: 'Accueil',
    menuOpen: 'Ouvrir le menu', menuClose: 'Fermer le menu', language: 'Langue', skip: 'Aller au contenu',
  },
  hero: {
    tagline: 'Privé. Sous tous les angles.',
    sub: "Messages, appels et vidéo chiffrés de bout en bout, protégés aussi contre les ordinateurs quantiques de demain. Gratuit pour tous. Pensé aussi pour les équipes.",
    cta: 'Commencer gratuitement', how: 'Voir comment ça marche',
    hint: 'Bougez pour quitter le point de vue', replay: 'Revoir',
  },
  identity: {
    eyebrow: 'Votre identité',
    title1: "Pas de numéro. Pas d'e-mail.", title2: 'Juste un nom que vous choisissez.',
    sub: "Les autres apps partent de votre numéro de téléphone. Palacan part d'un nom que vous choisissez, et de rien d'autre. Essayez le vôtre.",
    hint: 'Tapez le nom que vous voulez', claim: 'Réserver ce nom', note: "Simple aperçu : vous le confirmerez à l'inscription.",
    examples: ['maya', 'leo.nord', 'nightowl', 'studio_kobe', 'ana.rt'],
  },
  features: [
    { t: "Messages", d: "Discussions privées et de groupe, chiffrées sur votre appareil. Les messages peuvent s'effacer d'eux-mêmes après le délai que vous choisissez." },
    { t: "Appels et vidéo", d: "Voix et vidéo chiffrées entre appareils, toujours via un relais : l'autre personne ne voit jamais votre adresse IP." },
    { t: "Protection post-quantique", d: "Chaque échange de clés associe la cryptographie classique à ML-KEM-768, la nouvelle norme du NIST. Ce que quelqu'un enregistre aujourd'hui reste illisible demain." },
  ],
  journey: {
    eyebrow: 'En transit',
    title: "Un message n'est jamais lisible en transit.",
    sub: "Il quitte votre téléphone déjà chiffré, traverse le serveur en fragments épars et ne se recompose que sur le téléphone du destinataire.",
    names: ['Maya', 'Leo'],
    messages: ['On se voit à 20 h', 'Parfait, à ce soir'],
    phoneOf: (n) => `Téléphone de ${n}`,
    e2e: 'Chiffré de bout en bout', composer: 'Message',
    status: { sending: 'Envoi…', encrypted: 'Chiffré', delivered: 'Distribué', read: 'Lu' },
    server: 'Serveur Palacan', serverIdle: 'transmet, ne lit pas', serverActive: 'ne voit que ceci', online: 'en ligne',
    steps: ['Écrit', 'Chiffré sur le téléphone', 'Le serveur ne voit que des fragments', "Déchiffré à l'arrivée", 'Lu'],
    foot: "Le serveur transporte le message. Il ne sait jamais ce qu'il dit.",
  },
  vault: {
    eyebrow: "Dans le serveur",
    title: "Écrivez quelque chose. Voyez ce qui arrive dans notre base de données.",
    sub: "Votre message est chiffré ici, dans votre navigateur, avant d’aller où que ce soit. En dessous, ce que notre base de données garde vraiment pour une discussion privée.",
    placeholder: "Écrivez un message…",
    send: "Chiffrer et envoyer",
    you: "vous",
    noCrypto: "Votre navigateur n’autorise pas le chiffrement sur cette page (HTTPS requis).",
    stepsLabel: "Ce qui arrive à votre message",
    steps: [
      { t: "Votre texte", d: "Ce que vous écrivez, sur votre appareil." },
      { t: "Même taille", d: "Allongé à 256 octets : court ou long, il a l’air pareil." },
      { t: "Chiffré", d: "Verrouillé dans votre navigateur avec une clé que le serveur ne reçoit jamais." },
      { t: "Enregistré", d: "Le serveur ne garde que cette ligne." },
    ],
    cols: { chat: "Discussion", sender: "Expéditeur", time: "Heure", message: "Message" },
    dbName: "Base de données Palacan",
    savedDetail: "une ligne de plus",
    notStored: "non conservé",
    rows: (n) => `${n} lignes`,
    sameSize: (b) => `Chaque ligne : ${b} octets, quoi que vous ayez écrit`,
    open: "Ouvrir avec votre clé",
    close: "Refermer",
    openedNote: "Seule votre ligne s’ouvre : les autres sont chiffrées avec des clés que cette page n’a pas. Le serveur n’en a aucune.",
    caption: "Pas de nom, pas d’heure, pas de texte lisible : le serveur sait seulement qu’une discussion au code aléatoire a un message de plus.",
    foot: "Vrai chiffrement AES-256-GCM, fait dans votre navigateur avec une clé qui n’existe que sur cette page. Dans l’app, les messages sont chiffrés avec Megolm et les clés voyagent dans une enveloppe post-quantique.",
  },
  code: {
    eyebrow: 'Code source', title: "Ne nous croyez pas sur parole. Lisez le code.", sub: "Tout ce que cette page vous dit est écrit dans notre code public. Voici les vraies lignes : touchez ou survolez une ligne pour lire ce qu'elle fait.",
    open: "Ouvrir sur GitHub",
    tabs: { MESSAGING: "Messages", POSTQUANTUM: "Post-quantique", SIGNATURE: "Signatures", SECURITY: "Sauvegarde" },
    lines: {
      MESSAGING: [
        "L'heure exacte va dans le message, chiffrée : le serveur ne garde jamais le moment où vous avez écrit.",
        "Le message est allongé à une taille fixe : sa longueur ne révèle rien.",
        "Chiffré avec Megolm sur votre appareil. Seul ce texte illisible part vers le serveur.",
        "À l'arrivée, seul un appareil de la discussion avec la bonne clé peut le déchiffrer.",
      ],
      POSTQUANTUM: [
        "Pas de clé post-quantique pour cet appareil ? La clé de la discussion ne part pas. Aucun retour à l'ancien format.",
        "La clé post-quantique du destinataire doit porter une signature valide de son appareil.",
        "Et une signature hybride aussi : qui falsifierait seulement la classique, peut-être avec un futur ordinateur quantique, n'obtient rien.",
        "La clé de la discussion est scellée avec ML-KEM-768 : pour l'ouvrir, il faudrait casser la couche classique et la couche post-quantique.",
      ],
      SIGNATURE: [
        "Première signature : Ed25519, la classique, faite par votre appareil.",
        "Deuxième signature : ML-DSA-65, la norme post-quantique du NIST, sur le même texte.",
        "Une clé n'est acceptée que si les deux signatures tiennent.",
      ],
      SECURITY: [
        "Trois passes sur la mémoire : chaque essai pour deviner votre phrase secrète coûte du temps.",
        "64 Mo de mémoire par essai : deviner avec des cartes graphiques ou des puces dédiées devient très coûteux.",
        "La clé de sauvegarde est dérivée de votre phrase secrète avec Argon2id, sur votre appareil.",
        "Elle devient une clé AES-256-GCM qui chiffre la sauvegarde avant son départ.",
      ],
    },
  },
  keys: {
    title: 'Vos clés privées ne quittent jamais votre appareil.',
    sub: "Pas à cause d'une règle : c'est le protocole lui-même qui l'empêche. Olm en tête-à-tête, Megolm pour les groupes, et une couche post-quantique par-dessus les deux.",
    points: [
      "Chaque message est chiffré sur votre appareil avant de partir. Le serveur ne fait circuler que des données qu'il ne peut pas lire.",
      "Une nouvelle étape de chiffrement à chaque message : compromettre un message ne compromet pas le suivant.",
      "Les clés des discussions voyagent dans une double enveloppe, classique et post-quantique : pour l'ouvrir, un attaquant devrait casser les deux.",
      "Votre sauvegarde chiffrée est protégée par Argon2id, résistant au cassage avec du matériel dédié.",
    ],
  },
  verify: {
    title: 'Sachez exactement à qui vous parlez.',
    sub: "Comparez le numéro de sécurité avec l'autre personne, en face à face ou en appel. S'il correspond, personne ne s'est glissé entre vous.",
    match: 'Les numéros correspondent', undo: 'Annuler', done: 'Identité vérifiée', todo: "Comparez avec l'écran de l'autre personne",
  },
  devices: {
    title: 'Une identité. Chaque appareil vérifié séparément.',
    sub: "Chaque appareil crée et garde ses propres clés. Aucune clé privée n'est partagée entre appareils, pas même les vôtres.",
    points: [
      "Consultez, renommez ou révoquez n'importe quel appareil en quelques secondes, directement depuis l'app.",
      "Les clés des appareils portent une double signature, classique et post-quantique (Ed25519 + ML-DSA-65) : une clé remplacée par un tiers est repérée.",
    ],
  },
  privacy: {
    title: "Le serveur ne sait même pas quand vous écrivez.",
    sub: "Palacan protège non seulement ce que vous dites, mais aussi les traces autour. Pas de numéro de téléphone, pas d'e-mail.",
    points: [
      "Aucune heure conservée : ni quand vous envoyez, ni quand vous lisez, ni quand vous vous connectez. L'ordre des messages vient d'un numéro de séquence.",
      "Aucune adresse IP ni donnée du navigateur dans les sessions ou les journaux du serveur.",
      "Pour les discussions privées, le serveur ne garde même pas la liste de leurs membres.",
      "Notifications push désactivées : aucun éditeur de navigateur ne sait quand un message vous parvient.",
    ],
  },
  business: {
    eyebrow: 'Pour les entreprises',
    title: 'Gratuit pour tous. Puissant pour les équipes.',
    sub: "Un espace de travail entreprise ajoute services, rôles, licences et gestion des employés, sans jamais toucher au contenu des messages, pas même pour les administrateurs.",
    points: [
      'Activez votre espace avec un jeton de licence et créez le premier administrateur en quelques minutes.',
      "Rôles et permissions précis, d'un simple salon à toute l'organisation.",
      'Le chiffrement protège chaque conversation même des administrateurs : même un compte compromis ne peut pas la lire.',
      "Le journal des administrateurs enregistre les actions dans l'ordre, sans heure et sans jamais toucher au contenu des messages.",
    ],
    activate: 'Activer votre entreprise', login: 'Connexion entreprise',
  },
  final: { title: 'Vos conversations. Vos clés. Personne d’autre.', cta: 'Créer votre compte gratuit', preparing: 'Préparation du chiffrement sur votre appareil…' },
  footer: { tagline: "Chiffré de bout en bout avec Olm et Megolm, avec une couche post-quantique.", login: 'Déjà un compte ? Se connecter' },
};

const es = {
  nav: {
    security: 'Seguridad', technology: 'Tecnología', openSource: 'Código fuente', documents: 'Documentos', ecosystem: 'Ecosistema', about: 'Quiénes somos', faq: 'FAQ',
    privacy: 'Privacidad', terms: 'Términos', login: 'Iniciar sesión', getStarted: 'Empezar', home: 'Inicio',
    menuOpen: 'Abrir menú', menuClose: 'Cerrar menú', language: 'Idioma', skip: 'Ir al contenido',
  },
  hero: {
    tagline: 'Privado. Desde cualquier punto de vista.',
    sub: "Mensajes, llamadas y vídeo cifrados de extremo a extremo, protegidos también contra los ordenadores cuánticos del mañana. Gratis para todos. Pensado también para equipos.",
    cta: 'Empieza gratis', how: 'Mira cómo funciona',
    hint: 'Muévete para salir del punto de vista', replay: 'Repetir',
  },
  identity: {
    eyebrow: 'Tu identidad',
    title1: 'Sin número. Sin email.', title2: 'Solo un nombre que eliges tú.',
    sub: 'Otras apps empiezan por tu número de teléfono. Palacan empieza por un nombre que eliges tú, y nada más. Prueba el tuyo.',
    hint: 'Escribe el nombre que quieras', claim: 'Quedarme este nombre', note: 'Solo una vista previa: lo confirmarás al registrarte.',
    examples: ['maya', 'leo.nord', 'nightowl', 'studio_kobe', 'ana.rt'],
  },
  features: [
    { t: "Mensajes", d: "Chats privados y de grupo, cifrados en tu dispositivo. Los mensajes pueden borrarse solos tras el tiempo que tú elijas." },
    { t: "Llamadas y vídeo", d: "Voz y vídeo cifrados entre dispositivos, siempre a través de un relay: la otra persona nunca ve tu dirección IP." },
    { t: "Protección poscuántica", d: "Cada intercambio de claves combina la criptografía clásica con ML-KEM-768, el nuevo estándar del NIST. Lo que alguien grabe hoy seguirá siendo ilegible mañana." },
  ],
  journey: {
    eyebrow: 'En tránsito',
    title: 'Un mensaje nunca es legible en tránsito.',
    sub: 'Sale de tu teléfono ya cifrado, cruza el servidor en fragmentos dispersos y solo se recompone en el teléfono de quien lo recibe.',
    names: ['Maya', 'Leo'],
    messages: ['Nos vemos a las 20:00', 'Perfecto, hasta esta noche'],
    phoneOf: (n) => `Teléfono de ${n}`,
    e2e: 'Cifrado de extremo a extremo', composer: 'Mensaje',
    status: { sending: 'Enviando…', encrypted: 'Cifrado', delivered: 'Entregado', read: 'Leído' },
    server: 'Servidor de Palacan', serverIdle: 'reenvía, no lee', serverActive: 'solo ve esto', online: 'en línea',
    steps: ['Escrito', 'Cifrado en el teléfono', 'El servidor solo ve fragmentos', 'Descifrado al llegar', 'Leído'],
    foot: 'El servidor transporta el mensaje. Nunca sabe lo que dice.',
  },
  vault: {
    eyebrow: "Dentro del servidor",
    title: "Escribe algo. Mira lo que llega a nuestra base de datos.",
    sub: "Tu mensaje se cifra aquí, en tu navegador, antes de ir a ninguna parte. Debajo ves lo que nuestra base de datos guarda de verdad para un chat privado.",
    placeholder: "Escribe un mensaje…",
    send: "Cifrar y enviar",
    you: "tú",
    noCrypto: "Tu navegador no permite el cifrado en esta página (se necesita HTTPS).",
    stepsLabel: "Qué le pasa a tu mensaje",
    steps: [
      { t: "Tu texto", d: "Lo que escribes, en tu dispositivo." },
      { t: "Mismo tamaño", d: "Alargado a 256 bytes: corto o largo, parece igual." },
      { t: "Cifrado", d: "Cerrado en tu navegador con una clave que el servidor nunca recibe." },
      { t: "Guardado", d: "El servidor guarda solo esta fila." },
    ],
    cols: { chat: "Chat", sender: "Remitente", time: "Hora", message: "Mensaje" },
    dbName: "Base de datos de Palacan",
    savedDetail: "una fila más",
    notStored: "no se guarda",
    rows: (n) => `${n} filas`,
    sameSize: (b) => `Cada fila: ${b} bytes, escribas lo que escribas`,
    open: "Abrir con tu clave",
    close: "Volver a cerrar",
    openedNote: "Solo se abre tu fila: las demás están cifradas con claves que esta página no tiene. El servidor no tiene ninguna.",
    caption: "Ni nombre, ni hora, ni texto legible: el servidor solo sabe que un chat con un código aleatorio tiene un mensaje más.",
    foot: "Cifrado AES-256-GCM real, hecho en tu navegador con una clave que solo existe en esta página. En la app, los mensajes se cifran con Megolm y las claves viajan en un sobre poscuántico.",
  },
  code: {
    eyebrow: 'Código fuente', title: "No te fíes de nosotros. Lee el código.", sub: "Todo lo que te dice esta página está escrito en nuestro código público. Aquí tienes las líneas reales: toca o pasa el ratón por una para leer qué hace.",
    open: "Abrir en GitHub",
    tabs: { MESSAGING: "Mensajes", POSTQUANTUM: "Poscuántico", SIGNATURE: "Firmas", SECURITY: "Copia" },
    lines: {
      MESSAGING: [
        "La hora exacta va dentro del mensaje, cifrada: el servidor nunca guarda cuándo escribiste.",
        "El mensaje se alarga a un tamaño fijo, así su longitud no revela nada.",
        "Cifrado con Megolm en tu dispositivo. Al servidor solo llega este texto ilegible.",
        "Al llegar, solo un dispositivo del chat con la clave correcta puede descifrarlo.",
      ],
      POSTQUANTUM: [
        "¿No hay clave poscuántica para ese dispositivo? La clave del chat no sale. No se vuelve al formato antiguo.",
        "La clave poscuántica del destinatario debe llevar una firma válida de su dispositivo.",
        "Y también una firma híbrida: quien falsificara solo la clásica, quizá con un futuro ordenador cuántico, no consigue nada.",
        "La clave del chat se sella con ML-KEM-768: para abrirla habría que romper la capa clásica y la poscuántica.",
      ],
      SIGNATURE: [
        "Primera firma: Ed25519, la clásica, hecha por tu dispositivo.",
        "Segunda firma: ML-DSA-65, el estándar poscuántico del NIST, sobre el mismo texto.",
        "Una clave se acepta solo si se sostienen las dos firmas.",
      ],
      SECURITY: [
        "Tres pasadas sobre la memoria: cada intento de adivinar tu frase de contraseña cuesta tiempo.",
        "64 MB de memoria por intento: probar con tarjetas gráficas o chips dedicados sale carísimo.",
        "La clave de la copia nace de tu frase de contraseña con Argon2id, en tu dispositivo.",
        "Se convierte en una clave AES-256-GCM que cifra la copia antes de salir.",
      ],
    },
  },
  keys: {
    title: 'Tus claves privadas nunca salen de tu dispositivo.',
    sub: "No por una norma: es el propio protocolo el que lo hace imposible. Olm para chats individuales, Megolm para grupos y una capa poscuántica sobre ambos.",
    points: [
      "Cada mensaje se cifra en tu dispositivo antes de salir. El servidor solo mueve datos que no puede leer.",
      "Un nuevo paso de cifrado en cada mensaje: comprometer un mensaje no compromete el siguiente.",
      "Las claves de los chats viajan en un doble sobre, clásico y poscuántico: para abrirlo, un atacante tendría que romper ambos.",
      "Tu copia de seguridad cifrada está protegida con Argon2id, resistente al cracking con hardware dedicado.",
    ],
  },
  verify: {
    title: 'Sabe exactamente con quién hablas.',
    sub: 'Compara el número de seguridad con la otra persona, en persona o en una llamada. Si coincide, nadie se ha metido en medio.',
    match: 'Los números coinciden', undo: 'Deshacer', done: 'Identidad verificada', todo: 'Compara con la pantalla de la otra persona',
  },
  devices: {
    title: 'Una identidad. Cada dispositivo verificado por separado.',
    sub: 'Cada dispositivo crea y guarda sus propias claves. Ninguna clave privada se comparte entre dispositivos, ni siquiera entre los tuyos.',
    points: [
      "Revisa, renombra o revoca cualquier dispositivo en segundos, directamente desde la app.",
      "Las claves de los dispositivos llevan una doble firma, clásica y poscuántica (Ed25519 + ML-DSA-65): una clave sustituida por otra persona se detecta.",
    ],
  },
  privacy: {
    title: "El servidor ni siquiera sabe cuándo escribes.",
    sub: "Palacan protege no solo lo que dices, sino también los rastros a su alrededor. Sin número de teléfono, sin email.",
    points: [
      "No se guarda ninguna hora: ni cuándo envías, ni cuándo lees, ni cuándo entras. El orden de los mensajes viene de un número de secuencia.",
      "Ninguna dirección IP ni dato del navegador en las sesiones o en los registros del servidor.",
      "En los chats privados, el servidor ni siquiera guarda quién forma parte de ellos.",
      "Notificaciones push desactivadas: ninguna empresa de navegadores sabe cuándo te llega un mensaje.",
    ],
  },
  business: {
    eyebrow: 'Para empresas',
    title: 'Gratis para todos. Potente para equipos.',
    sub: 'Un espacio de trabajo empresarial añade departamentos, roles, licencias y gestión de empleados, sin tocar nunca el contenido de los mensajes, ni siquiera para los administradores.',
    points: [
      'Activa tu espacio con un token de licencia y crea el primer administrador en minutos.',
      'Roles y permisos detallados, desde una sala hasta toda la organización.',
      'El cifrado protege cada conversación incluso de los administradores: ni una cuenta comprometida puede leerla.',
      "El registro de administradores anota las acciones en orden, sin horas y sin tocar nunca el contenido de los mensajes.",
    ],
    activate: 'Activa tu empresa', login: 'Acceso para empresas',
  },
  final: { title: 'Tus conversaciones. Tus claves. Nadie más.', cta: 'Crea tu cuenta gratis', preparing: 'Preparando el cifrado en tu dispositivo…' },
  footer: { tagline: "Cifrado de extremo a extremo con Olm y Megolm, con una capa poscuántica.", login: '¿Ya tienes cuenta? Inicia sesión' },
};

const de = {
  nav: {
    security: 'Sicherheit', technology: 'Technologie', openSource: 'Quellcode', documents: 'Dokumente', ecosystem: 'Ökosystem', about: 'Über uns', faq: 'FAQ',
    privacy: 'Datenschutz', terms: 'AGB', login: 'Anmelden', getStarted: 'Loslegen', home: 'Start',
    menuOpen: 'Menü öffnen', menuClose: 'Menü schließen', language: 'Sprache', skip: 'Zum Inhalt springen',
  },
  hero: {
    tagline: 'Privat. Aus jedem Blickwinkel.',
    sub: "Nachrichten, Anrufe und Video, Ende-zu-Ende-verschlüsselt und auch gegen die Quantencomputer von morgen geschützt. Kostenlos für alle. Auch für Teams gemacht.",
    cta: 'Kostenlos starten', how: "So funktioniert's",
    hint: 'Bewege dich, um den Blickwinkel zu verlassen', replay: 'Nochmal',
  },
  identity: {
    eyebrow: 'Deine Identität',
    title1: 'Keine Nummer. Keine E-Mail.', title2: 'Nur ein Name, den du wählst.',
    sub: 'Andere Apps beginnen mit deiner Telefonnummer. Palacan beginnt mit einem Namen, den du wählst, und mit nichts sonst. Probier deinen aus.',
    hint: 'Tippe den Namen, den du willst', claim: 'Diesen Namen sichern', note: 'Nur eine Vorschau: Du bestätigst ihn bei der Registrierung.',
    examples: ['maya', 'leo.nord', 'nightowl', 'studio_kobe', 'ana.rt'],
  },
  features: [
    { t: "Nachrichten", d: "Einzel- und Gruppenchats, verschlüsselt auf deinem Gerät. Nachrichten können sich nach einer von dir gewählten Zeit selbst löschen." },
    { t: "Anrufe und Video", d: "Sprache und Video verschlüsselt zwischen den Geräten, immer über ein Relay: Die andere Person sieht nie deine IP-Adresse." },
    { t: "Post-Quanten-Schutz", d: "Jeder Schlüsselaustausch verbindet klassische Kryptografie mit ML-KEM-768, dem neuen NIST-Standard. Was heute jemand mitschneidet, bleibt auch morgen unlesbar." },
  ],
  journey: {
    eyebrow: 'Unterwegs',
    title: 'Eine Nachricht ist unterwegs nie lesbar.',
    sub: 'Sie verlässt dein Telefon bereits verschlüsselt, durchquert den Server als verstreute Fragmente und setzt sich erst auf dem Telefon des Empfängers wieder zusammen.',
    names: ['Maya', 'Leo'],
    messages: ['Wir sehen uns um 20 Uhr', 'Perfekt, bis heute Abend'],
    phoneOf: (n) => `${n}s Telefon`,
    e2e: 'Ende-zu-Ende-verschlüsselt', composer: 'Nachricht',
    status: { sending: 'Wird gesendet…', encrypted: 'Verschlüsselt', delivered: 'Zugestellt', read: 'Gelesen' },
    server: 'Palacan-Server', serverIdle: 'leitet weiter, liest nie', serverActive: 'sieht nur das', online: 'online',
    steps: ['Geschrieben', 'Auf dem Telefon verschlüsselt', 'Der Server sieht nur Fragmente', 'Bei Ankunft entschlüsselt', 'Gelesen'],
    foot: 'Der Server transportiert die Nachricht. Er weiß nie, was sie sagt.',
  },
  vault: {
    eyebrow: "Im Server",
    title: "Schreib etwas. Sieh, was in unserer Datenbank ankommt.",
    sub: "Deine Nachricht wird hier in deinem Browser verschlüsselt, bevor sie irgendwohin geht. Darunter siehst du, was unsere Datenbank für einen privaten Chat wirklich speichert.",
    placeholder: "Schreib eine Nachricht…",
    send: "Verschlüsseln und senden",
    you: "du",
    noCrypto: "Dein Browser erlaubt auf dieser Seite keine Verschlüsselung (HTTPS nötig).",
    stepsLabel: "Was mit deiner Nachricht passiert",
    steps: [
      { t: "Dein Text", d: "Was du schreibst, auf deinem Gerät." },
      { t: "Gleiche Größe", d: "Auf 256 Byte verlängert: kurz oder lang, sie sieht gleich aus." },
      { t: "Verschlüsselt", d: "In deinem Browser verschlossen, mit einem Schlüssel, den der Server nie bekommt." },
      { t: "Gespeichert", d: "Der Server speichert nur diese Zeile." },
    ],
    cols: { chat: "Chat", sender: "Absender", time: "Uhrzeit", message: "Nachricht" },
    dbName: "Palacan-Datenbank",
    savedDetail: "eine Zeile mehr",
    notStored: "nicht gespeichert",
    rows: (n) => `${n} Zeilen`,
    sameSize: (b) => `Jede Zeile: ${b} Byte, egal was du geschrieben hast`,
    open: "Mit deinem Schlüssel öffnen",
    close: "Wieder schließen",
    openedNote: "Nur deine Zeile öffnet sich: Die anderen sind mit Schlüsseln verschlüsselt, die diese Seite nicht hat. Der Server hat keinen davon.",
    caption: "Kein Name, keine Uhrzeit, kein lesbarer Text: Der Server weiß nur, dass ein Chat mit einem zufälligen Code eine Nachricht mehr hat.",
    foot: "Echte AES-256-GCM-Verschlüsselung, in deinem Browser, mit einem Schlüssel, der nur auf dieser Seite existiert. In der App werden Nachrichten mit Megolm verschlüsselt, und die Schlüssel reisen in einem Post-Quanten-Umschlag.",
  },
  code: {
    eyebrow: 'Quellcode', title: "Vertrau uns nicht. Lies den Code.", sub: "Alles, was dir diese Seite sagt, steht in unserem öffentlichen Code. Hier sind die echten Zeilen: Tippe auf eine oder fahre darüber, um zu lesen, was sie tut.",
    open: "Auf GitHub öffnen",
    tabs: { MESSAGING: "Nachrichten", POSTQUANTUM: "Post-Quanten", SIGNATURE: "Signaturen", SECURITY: "Backup" },
    lines: {
      MESSAGING: [
        "Die genaue Uhrzeit steckt verschlüsselt in der Nachricht: Der Server speichert nie, wann du geschrieben hast.",
        "Die Nachricht wird auf eine feste Größe verlängert, so verrät ihre Länge nichts.",
        "Mit Megolm auf deinem Gerät verschlüsselt. Nur dieser unlesbare Text geht an den Server.",
        "Beim Empfang kann nur ein Gerät im Chat mit dem richtigen Schlüssel sie entschlüsseln.",
      ],
      POSTQUANTUM: [
        "Kein Post-Quanten-Schlüssel für dieses Gerät? Dann geht der Chat-Schlüssel nicht raus. Kein Rückfall auf das alte Format.",
        "Der Post-Quanten-Schlüssel des Empfängers muss eine gültige Signatur seines Geräts tragen.",
        "Und auch eine hybride Signatur: Wer nur die klassische fälscht, vielleicht mit einem künftigen Quantencomputer, bekommt nichts.",
        "Der Chat-Schlüssel wird mit ML-KEM-768 versiegelt: Um ihn zu öffnen, müsste man die klassische und die Post-Quanten-Schicht brechen.",
      ],
      SIGNATURE: [
        "Erste Signatur: Ed25519, die klassische, von deinem Gerät.",
        "Zweite Signatur: ML-DSA-65, der Post-Quanten-Standard des NIST, über denselben Text.",
        "Ein Schlüssel wird nur akzeptiert, wenn beide Signaturen gültig sind.",
      ],
      SECURITY: [
        "Drei Durchläufe über den Speicher: Jeder Versuch, deine Passphrase zu erraten, kostet Zeit.",
        "64 MB Speicher pro Versuch: Raten mit Grafikkarten oder Spezialchips wird sehr teuer.",
        "Der Backup-Schlüssel entsteht aus deiner Passphrase mit Argon2id, auf deinem Gerät.",
        "Daraus wird ein AES-256-GCM-Schlüssel, der das Backup verschlüsselt, bevor es losgeht.",
      ],
    },
  },
  keys: {
    title: 'Deine privaten Schlüssel verlassen nie dein Gerät.',
    sub: "Nicht wegen einer Regel: Das Protokoll selbst macht es unmöglich. Olm für Einzelchats, Megolm für Gruppen und eine Post-Quanten-Schicht über beiden.",
    points: [
      "Jede Nachricht wird auf deinem Gerät verschlüsselt, bevor sie es verlässt. Der Server bewegt nur Daten, die er nicht lesen kann.",
      "Ein neuer Verschlüsselungsschritt für jede Nachricht: Wird eine Nachricht kompromittiert, ist die nächste trotzdem sicher.",
      "Die Chat-Schlüssel reisen in einem doppelten Umschlag, klassisch und post-quanten: Um ihn zu öffnen, müsste ein Angreifer beide brechen.",
      "Dein verschlüsseltes Backup ist mit Argon2id geschützt, widerstandsfähig gegen Knacken mit spezieller Hardware.",
    ],
  },
  verify: {
    title: 'Wisse genau, mit wem du sprichst.',
    sub: 'Vergleiche die Sicherheitsnummer mit der anderen Person, persönlich oder im Anruf. Stimmt sie überein, hat sich niemand dazwischengeschaltet.',
    match: 'Die Nummern stimmen überein', undo: 'Rückgängig', done: 'Identität bestätigt', todo: 'Vergleiche mit dem Bildschirm der anderen Person',
  },
  devices: {
    title: 'Eine Identität. Jedes Gerät einzeln überprüft.',
    sub: 'Jedes Gerät erzeugt und verwahrt eigene Schlüssel. Kein privater Schlüssel wird zwischen Geräten geteilt, nicht einmal zwischen deinen.',
    points: [
      "Prüfe, benenne um oder widerrufe jedes Gerät in Sekunden, direkt in der App.",
      "Geräteschlüssel tragen eine doppelte Signatur, klassisch und post-quanten (Ed25519 + ML-DSA-65): Ein von anderen ausgetauschter Schlüssel fällt auf.",
    ],
  },
  privacy: {
    title: "Der Server weiß nicht einmal, wann du schreibst.",
    sub: "Palacan schützt nicht nur, was du sagst, sondern auch die Spuren drumherum. Keine Telefonnummer, keine E-Mail.",
    points: [
      "Es werden keine Zeiten gespeichert: weder wann du sendest, liest oder dich anmeldest. Die Reihenfolge der Nachrichten ergibt sich aus einer laufenden Nummer.",
      "Keine IP-Adressen und keine Browserdaten in den Sitzungen oder in den Server-Logs.",
      "Bei privaten Chats speichert der Server nicht einmal, wer dazugehört.",
      "Push-Benachrichtigungen sind aus: Kein Browserhersteller erfährt, wann dich eine Nachricht erreicht.",
    ],
  },
  business: {
    eyebrow: 'Für Unternehmen',
    title: 'Kostenlos für alle. Stark für Teams.',
    sub: 'Ein Unternehmens-Workspace ergänzt Abteilungen, Rollen, Lizenzen und Mitarbeiterverwaltung, ohne jemals Nachrichteninhalte zu berühren, auch nicht für Admins.',
    points: [
      'Aktiviere deinen Workspace mit einem Lizenz-Token und lege in Minuten den ersten Admin an.',
      'Feingranulare Rollen und Rechte, vom einzelnen Raum bis zur ganzen Organisation.',
      'Die Verschlüsselung schützt jedes Gespräch auch vor Admins: Nicht einmal ein kompromittiertes Konto kann es lesen.',
      "Das Admin-Protokoll hält Aktionen der Reihe nach fest, ohne Uhrzeiten und ohne je Nachrichteninhalte zu berühren.",
    ],
    activate: 'Unternehmen aktivieren', login: 'Unternehmens-Login',
  },
  final: { title: 'Deine Gespräche. Deine Schlüssel. Niemand sonst.', cta: 'Kostenloses Konto erstellen', preparing: 'Verschlüsselung wird auf deinem Gerät vorbereitet…' },
  footer: { tagline: "Ende-zu-Ende-verschlüsselt mit Olm und Megolm, mit einer Post-Quanten-Schicht.", login: 'Schon ein Konto? Anmelden' },
};

// Ogni lingua viene completata con l'inglese: se una voce manca (per
// esempio dopo una modifica a mano), si vede il testo inglese invece
// di un errore che blocca la pagina.
function completa(base, lingua) {
  if (Array.isArray(base)) return Array.isArray(lingua) ? lingua : base;
  if (typeof base !== 'object' || base === null) return lingua ?? base;
  const out = {};
  Object.keys(base).forEach((k) => {
    out[k] = completa(base[k], lingua ? lingua[k] : undefined);
  });
  return out;
}

export const TESTI = { en, it: completa(en, it), fr: completa(en, fr), es: completa(en, es), de: completa(en, de) };
export const LINGUE = [
  { code: 'en', label: 'English' },
  { code: 'it', label: 'Italiano' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
];

export function linguaAttiva(i18n) {
  const code = String(i18n?.resolvedLanguage || i18n?.language || 'en').slice(0, 2).toLowerCase();
  return TESTI[code] ? code : 'en';
}

export function useTesti() {
  const { i18n } = useTranslation();
  const code = linguaAttiva(i18n);
  return { t: TESTI[code], lingua: code, i18n };
}
