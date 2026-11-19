# Palacan architecture

This document explains where each part of Palacan runs and what the server stores and sees, for personal accounts
and for companies. The cryptographic details are in [`PROTOCOL.md`](PROTOCOL.md); the threat model, with the attacks
Palacan is designed to resist and its declared limits, is in [`THREAT_MODEL.md`](THREAT_MODEL.md); how to check all
of this yourself is in [`VERIFICATION.md`](VERIFICATION.md).

## 1. Components

| Component | Where it runs | In this repository |
|---|---|---|
| Web app (React, Vite) | in the user's browser | yes: `frontend/my-react-app/vite-project/src` |
| Cryptography module (Rust: vodozemac, ML-KEM-768, ML-DSA-65) | in the browser, as WebAssembly | yes: `crypto/palacan-crypto` |
| Static website hosting (nginx, strict Content-Security-Policy) | server | configuration only: `frontend/my-react-app/vite-project/nginx`, `frontend/my-react-app/vite-project/sicurezza` |
| Backend API and WebSocket relay (Python, FastAPI, PostgreSQL) | server | no |
| TURN relay for calls | server | no |
| **Palacan Verifica** browser extension | in the user's browser | yes: `frontend/my-react-app/vite-project/estensione` |

**Why the server code is not published.** All encryption and decryption happen on the user's device, in the code of
this repository, before anything leaves it. The server only stores and forwards data that is already encrypted and
never has the keys. To check that messages are protected, what matters is the code running on the device, and that
code is here, together with a way to prove that the website serves exactly this code ([`VERIFICATION.md`](VERIFICATION.md)).
What the server stores and sees is described below, and section 6 says what you can and cannot check about it.

## 2. What runs where

**On the device:**

- generating and storing all private keys (Olm, Megolm, ML-KEM, ML-DSA, principal key, envelope keys, delivery key);
- encrypting and decrypting messages, reactions, call signalling, group names, group state and room keys;
- verifying every signature (device keys, prekeys, principal keys, envelope keys, group state, release signature of
  the website);
- for personal accounts: the address book, contact requests, blocks and personal chat lists, kept encrypted on the
  device and in the encrypted backup;
- the encrypted local history and the encrypted key backup.

**On the server:**

- accounts (username and password hash; no email or phone number is required) and sessions. Rate limits and login
  lockouts live only in the server's memory and are never written to the database;
- public keys, signatures and the encrypted backup, stored and handed out without being able to forge them;
- relaying encrypted messages, room keys and sealed boxes, and storing them until they are delivered or expire;
- for companies: separate workspaces, admin roles, employee accounts, departments and tasks.

## 3. What the server stores and sees

The server **cannot** read messages, reactions, call content, group names, group state or room keys, and it cannot
forge signatures. Some metadata is needed to deliver messages; Palacan keeps it as small as it can, and the rules are
different for personal accounts and for company workspaces.

### 3.1 Personal accounts (free)

The server does **not** know who talks to whom:

- **Contacts.** The address book, contact requests and their answers, blocks and personal chat lists live only on
  the device, encrypted, and in the encrypted backup. Requests and answers travel in sealed boxes
  ([`PROTOCOL.md`](PROTOCOL.md), section 6). The server keeps no contact list, no request, no notification and no
  block for personal accounts.
- **Invitation links.** The server only checks that a link is valid and marks it as used. It does not record who
  used it, and no request or chat is created on the server. The part of the link after `#`, which carries the
  inviter's delivery key, is never sent to the server by the browser.
- **Private chats** (one-to-one and groups) are created by the app, not by the server. For each chat the server
  stores only: a random identifier, an **access verifier** (a hash of a token that only members can derive from the
  chat's secret), the **group state** encrypted and signed by the members, a message counter and the encrypted
  messages. It does not store the members, the creator, the name, or who sent or received a message.
- **Anonymous chat channel.** The app opens the live channel of a private chat, and reads its history, with the chat
  token alone, without logging in: the server knows that "someone with the secret" is connected, not who.
- **Anonymous delivery.** A sealed box (room key, invitation, contact request or answer, key request) addressed to
  someone who has given us their delivery key is sent **without logging in**, like Signal's "sealed sender": the
  server checks the key and stores the recipient and the box, and does not know the sender. Without that key the
  box goes through the recipient's own channel, and the server sees the recipient, never the sender. The "you have
  something new" signal is sent anonymously as well.

### 3.2 Company workspaces

Inside a company the organisation is **declared**, because the admin manages it:

- the server knows the employees of each workspace, the departments and who is in each of them, the company's
  contacts and chat lists, the roles and the tasks;
- company accounts are fully separate from personal accounts: employees cannot find or contact personal accounts or
  employees of other companies;
- **senders.** The server needs to know who is sending while it relays a message (to apply mutes and permissions),
  but it does not store the sender in clear. If the company has set its key, the server stores the sender only sealed
  to that key, so the company admin's device can open it and the server cannot read it back;
- tasks: the due date is encrypted together with the title and the description;
- the admin log records admin actions in order, without any time.

### 3.3 For everyone

- **Times.** The server stores **no times**: not when a message was sent or read, not when an account, session,
  device, key, contact, invitation, notification, report, chat, membership, block or task was created or last used,
  not when an admin action happened. Where an order is needed, rows carry a sequence number instead. The time shown
  next to a message comes from inside the encrypted message. Expiries the server must enforce travel inside the item,
  signed by the server (refresh tokens, invitation links), so the database does not hold them either. The only stored
  dates are the expiry and the revocation deadline of company licenses and, for a chat with self-deleting messages,
  the next deletion time of that chat (rounded, and not tied to any single message).
- **IP addresses and browsers.** Not stored: sessions keep no IP address and no user agent.
- **Order of chats.** The server does not know when a chat was last active. The app orders the chat list on the
  device, using the times inside the encrypted messages; the server only gives the sequence number of the last
  message of each chat.
- **Length.** Messages of private chats are padded, so their exact length is hidden.
- **Group names.** Private group names are end-to-end encrypted, also in invitations.
- **Retention.** Delivery data, used items and dead sessions are cleaned up by count and by state, never by date.
  Messages can delete themselves after a time the user chooses (by sequence number). Company messages are never
  deleted automatically.
- **Server logs.** In production the logs contain no identifiers, not even stable pseudonyms, no IP addresses and no
  per-request access log, and the server writes only warnings and errors. The hosting platform adds its own timestamp
  to each log line that is written.

### 3.4 What the server can still see

- **Usernames on request.** To find someone, the app asks the server for an **exact** username (there is no partial
  search and no list of users). The server sees which account asked for which name.
- **Public keys.** When a device starts encrypting for another person, it downloads that person's public keys. These
  requests can show the server that one account is interested in another.
- **Connections.** While it is delivering messages, and only at that moment: which accounts and devices are
  connected, their transport-level IP addresses and the timing of their connections. These are not stored, but the
  hosting provider of the server sees the IP addresses of connections as well.
- **Chats.** For each chat, how many messages it has (sequence numbers) and the size of the encrypted data.
- **Calls.** That a call is taking place in a chat, and its start and end. The TURN relay sees the IP addresses of the
  two sides (each side's address is hidden from the other, not from the relay).
- **Keys and backup.** Public keys and signatures, the number of prekeys left, the size of the encrypted backup and
  its version number, and the creation time that each device signs into its post-quantum prekeys
  ([`PROTOCOL.md`](PROTOCOL.md), section 4).
- **Push notifications.** If the user turns them on, the server stores the browser's push subscription, and the push
  service of the browser's vendor sees when a notification is delivered to that browser.
- **Reports.** When a user reports someone, the report (who reported whom, the reason, the optional description, and
  the chat and message concerned) is sent to the server on purpose, so that it can be reviewed.
- **Company metadata** as listed in section 3.2.

## 4. Threat model in short

Palacan is designed to protect against a **network attacker**, a **malicious or compromised server** (it cannot read
content, replace keys without being detected, remove the post-quantum protection or, for users of the Palacan
Verifica extension, serve modified website code without being detected), **"harvest now, decrypt later"** attacks
with a future quantum computer, the **theft of a device's state** (within the limits of the ratchets) and someone who
reads the **browser's files**.

It does not protect against malware on an unlocked device, a first contact intercepted before the safety number is
compared (trust on first use), denial of service by the server, or the metadata listed in section 3.4. The full
threat model, with assets, attackers, guarantees and limits, is in [`THREAT_MODEL.md`](THREAT_MODEL.md).

## 5. Formal and automated checks

Every change to the code runs automatically:

- unit tests of the web app (Vitest) and of the server (pytest), and end-to-end tests with real browsers (Playwright);
- the reproducible build and the publication of its fingerprints;
- ProVerif, Kani, proptest and mutation tests on the cryptography.

The full register of guarantees, with the commit and the proof for each one, is in
[`formale/README.md`](../formale/README.md). That register is written in Italian; this document,
[`PROTOCOL.md`](PROTOCOL.md) and [`THREAT_MODEL.md`](THREAT_MODEL.md) summarise it in English.

## 6. What you can check, and what you cannot

Everything that protects the **content** (encryption, signatures, sealed boxes, what the app sends) is in this
repository, and you can check that the website runs exactly this code ([`VERIFICATION.md`](VERIFICATION.md)). The
app is also what decides **what the server receives**: for example, you can read in the code that a private chat is
opened with the chat token alone, or that a contact request leaves the device in a sealed box.

The server code is not public, so you cannot check what the server does with what it receives, for example whether
it keeps connection data it is not supposed to keep. Section 3 describes what it stores today.
