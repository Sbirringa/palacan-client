# Palacan threat model

This document lists what Palacan protects, against whom, how, and where the protection stops. It describes the
system as it is today. How the cryptography works is in [`PROTOCOL.md`](PROTOCOL.md); what runs where and what the
server stores is in [`ARCHITECTURE.md`](ARCHITECTURE.md); the formal proofs and the register of guarantees, with the
commit and the test for each one, are in [`formale/README.md`](../formale/README.md).

If you find that any statement here is wrong, please tell us: see [`SECURITY.md`](../SECURITY.md).

## 1. What we protect

| Asset | Protection goal |
|---|---|
| Content of messages, reactions and calls | Only the people in the conversation can read or hear it |
| Names and state of private groups | Only the members can read them |
| Private keys (device, principal, envelope, delivery keys) | Never leave the device in clear; never on the server |
| Integrity of identities | Nobody can impersonate a person or a device without the change being visible |
| The code that runs in the browser | Users can check that it is exactly the published code |
| Social graph of personal accounts | The server does not know who is in contact or in a chat with whom |
| Metadata in general | Store as little as possible, for as short a time as possible |
| Accounts | Not taken over through the server or through weak passwords |

## 2. Who we defend against

| Attacker | Capabilities we assume |
|---|---|
| **Network attacker** | Reads, records, blocks, delays and modifies all traffic between devices and servers |
| **Malicious or compromised server** | Full control of the backend, the database and the WebSocket relay: reads and changes every stored row, answers requests as it wants, keeps everything it sees |
| **Future quantum attacker** | Records traffic today and later has a quantum computer that breaks X25519 and Ed25519 ("harvest now, decrypt later") |
| **Thief of a device's state** | Obtains the keys stored on one device at one moment (for example from a backup of the disk), without keeping control of it |
| **Reader of the browser's files** | Reads the browser profile on disk, or is another website in the same browser |
| **Other users** | Registered users who try to read, write in or join chats they do not belong to, or to impersonate someone |
| **Company admin** | Manages a workspace: creates employee accounts, resets passwords, manages departments and roles |

## 3. Guarantees

| Attacker | What Palacan guarantees | How |
|---|---|---|
| Network attacker | Cannot read or change content, cannot impersonate | TLS, then end-to-end encryption and signatures inside it ([`PROTOCOL.md`](PROTOCOL.md), sections 1–6) |
| Malicious server | Cannot read content, group names, group state or room keys | Everything is encrypted on the device; the server never has the keys |
| Malicious server | Cannot replace a person's keys without it being visible | Principal key that signs every device, identity-change warnings, safety numbers and QR codes; sending is blocked towards a verified contact with an unknown key ([`PROTOCOL.md`](PROTOCOL.md), sections 2.2 and 9) |
| Malicious server | Cannot remove the post-quantum protection | The post-quantum envelope is mandatory; a room key without it is refused, also at first contact (section 5) |
| Malicious server | Cannot keep serving an old, possibly stolen prekey for ever | Prekeys carry a signed creation date and are refused after 21 days (section 4) |
| Malicious server | Cannot put itself in the middle of a call | Call signalling, including the DTLS fingerprints, is encrypted and authenticated with the chat key (section 8) |
| Malicious server | Is not told who is in contact or in a chat with whom (personal accounts) | Contacts, requests and blocks only on the device; private chats opened with a token derived from a secret only members know; sealed boxes delivered anonymously (section 7) |
| Malicious server | Cannot serve modified website code without detection, **for users of the Palacan Verifica extension** | Reproducible build, fingerprint list signed with the hybrid release key, checked by the extension at every page load ([`VERIFICATION.md`](VERIFICATION.md)) |
| Future quantum attacker | Recorded room keys, sealed boxes and invitations stay secret | Hybrid X25519 + ML-KEM-768 envelopes, hybrid Ed25519 + ML-DSA-65 signatures; proven in ProVerif (models 1–3) |
| Thief of a device's state | Earlier messages stay secret; security returns after key rotation | Forward secrecy of Olm and Megolm, Megolm rotation every 50 messages or 24 hours, post-quantum prekey renewal every 7 days; proven in ProVerif (models 4–6) |
| Reader of the browser's files | Cannot read keys or the local history | Everything is encrypted with a non-extractable device key (section 11) |
| Other users | Cannot read or join a chat without being invited; cannot write in someone else's name | Room keys go only to the signed devices of members; every Megolm message is signed by its sender's session |
| Company admin | Cannot read employees' messages | Company chats are end-to-end encrypted like all others. An admin who resets a password and signs in gets a new, unsigned device, which receives no room keys; replacing the employee's identity shows an identity-change warning to every contact |

## 4. What Palacan does not protect against

These limits are known and declared. Some are common to every messenger; others are specific to Palacan today.

- **Trust on first use.** Keys are trusted the first time they are seen. A server that substitutes keys at the very
  first contact is detected only when the two people compare the safety number or scan the QR code. An attacker who
  already has a quantum computer at that first contact is not covered, as with every hybrid protocol today.
- **The website is delivered by the server.** Users without the Palacan Verifica extension cannot check the code
  before it runs; a change targeted at one person can only be detected afterwards. The extension itself has limits,
  listed in [`formale/README.md`](../formale/README.md). An installable app signed with the release key is planned.
- **The release key** is held by one person, encrypted with a passphrase. Whoever obtained both the key file and the
  passphrase could sign a release.
- **A compromised device.** Malware on an unlocked device, or physical access to it, can read everything the user can
  read. A stolen recipient device reads the Megolm history it had already received. After the theft of a device's
  state, security comes back only after a round of keys that the attacker does not tamper with; post-quantum prekeys
  stolen with the state stay usable until they are renewed (at most 7 days with the app open, at most 21 days if the
  attacker also controls the server).
- **Denial of service.** A malicious server can refuse to deliver messages, keys or calls, or end a call. It cannot
  read or forge them.
- **Metadata that remains.** Traffic analysis is not prevented. The server sees which account looks up which exact username, which accounts download
  each other's public keys, when accounts and devices are connected and from which IP address (not stored, but seen
  while delivering), the number and size of messages in a chat, and that a call happens in a chat. The hosting provider and the TURN relay see IP addresses. See
  [`ARCHITECTURE.md`](ARCHITECTURE.md), section 3.4.
- **Company workspaces declare their organisation.** The server knows employees, departments and their members,
  company contacts and roles. The sender of a company message is stored sealed to the company's key, so the company
  admin can see who sent each message (never its content). The admin also chooses the temporary password of a new
  employee account: until the employee signs in for the first time, the admin could sign in in their place, so
  employees should check their safety numbers with their contacts after their first sign-in.
- **Reports are explicit.** When a user reports someone, what the report contains is sent to the server on purpose.
- **Browsers without IndexedDB** run in a reduced mode with weaker local protection of keys.
- **The server code is not public.** You can check everything that protects content and everything the app sends, but
  not what the server does with what it receives.

## 5. Assumptions

Palacan's guarantees rely on:

- the user's browser and operating system working correctly, including the Web Crypto API and its random numbers;
- the cryptographic implementations: vodozemac (audited), libcrux ML-KEM and ML-DSA (formally verified by their
  authors, and tested here against independent implementations), the browser's AES-GCM, HKDF, X25519 and Argon2id;
- the hardness of the problems behind X25519, Ed25519, ML-KEM-768 and ML-DSA-65: the hybrid constructions stay secure
  if **either** half holds;
- the safety number or QR code being compared over a channel the attacker does not control, for users who want
  protection against a first-contact attack;
- the release key staying with its holder.

**Lattice results of December 2026.** On 1 December 2026 Anthropic published theoretical results on structured
lattices, the family of problems behind ML-KEM and ML-DSA. According to the papers and the first public analyses, the
main result is a quantum algorithm that is asymptotically faster on some of these problems but, at the key sizes used
in practice, far slower than the attacks already known; a signature scheme that was not standardised (HAWK, not used by
Palacan) was broken. This does not change Palacan's guarantees today: messages are protected only by symmetric
cryptography, every post-quantum protection is hybrid (recorded keys stay secret as long as X25519 **or** ML-KEM-768
holds; a signature is valid only if Ed25519 **and** ML-DSA-65 both verify), and the parameter sets are ML-KEM-768 and
ML-DSA-65, not the smallest ones. Envelopes and signatures carry a version, so another post-quantum algorithm (for
example one not based on structured lattices) can be added without breaking existing chats, if standards bodies
recommend it.

## 6. How this model is checked

- **Formal models** (ProVerif): post-quantum envelope, hybrid signature, Megolm and Olm ratchets, prekey renewal after
  theft. Each model also checks that the attack it rules out is found when the protection is removed.
- **Code-level proofs** (Kani), property tests (proptest) and mutation tests on the cryptography module.
- **Automated tests** on every change: unit tests of the app and the server, including tests that the server refuses
  to store or serve what it should not, and end-to-end tests with real browsers.
- **Manual review** of every server route that touches user or company data, for cross-account and cross-workspace
  access.

- **Automated web security scan** (OWASP ZAP, November 2026) of the API on a local test environment with a real
  PostgreSQL database, also as a signed-in user; the findings were fixed. **Static analysis** (GitHub CodeQL) of the
  public code on every change.

Next steps: a systematic check that the code matches the formal models, and an independent review.
