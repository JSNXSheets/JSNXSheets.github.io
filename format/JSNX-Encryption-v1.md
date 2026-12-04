# JSNX encryption envelope v1 — release candidate specification

Status: implemented in JSNXSheets Local v78.3 and Cloud v11.10; interoperability/release acceptance pending. This independently implementable specification describes the outer encryption envelope, not a change to the existing ZIP/JSON JSNX 1.0 or 1.1 container. All integers are unsigned little-endian. The envelope is filename-independent. JSNXSheets RC5 (Local v78.7 / Cloud v11.14) uses .jsnxs for new workbooks and continues reading legacy .jsnx. The JSNXDocs .jsnxd extension uses the shared envelope architecture; the document profile remains a separate development workstream. See the [JSNX Format Family](https://jsnxsheets.github.io/format/) for current migration and recovery guidance.

## 1. Wire format

| Offset (bytes) | Length | Meaning |
|---:|---:|---|
| 0 | 8 | ASCII `JSNXENC1` (hex `4a534e58454e4331`) |
| 8 | 4 | PBKDF2 iteration count, exactly 600000 in version 1 |
| 12 | 16 | Cryptographically random salt |
| 28 | 12 | Cryptographically random AES-GCM nonce |
| 40 | 8 | Length N of plaintext ZIP archive, 1 through 536870912 bytes |
| 48 | N | Ciphertext |
| 48 + N | 16 | AES-GCM authentication tag (128 bits) |

Total length is exactly 64 + N. Reject unsupported magic, parameters, out-of-range size or nonmatching length before attempting key derivation or allocating a plaintext buffer. The first 48 bytes, unchanged, are authenticated additional data (AAD). No padding is added by the envelope. The plaintext is the complete original standard ZIP archive, including its manifest, active Workbook.json and any retained history. A valid decrypted JSNX must additionally satisfy the native JSNX format's entry, size, CRC and SHA-256 checks. ZIP entry names, manifests, history and their contents are not exposed by the outer envelope. The outer file length and encryption parameters remain visible. File name and file-system metadata are not encrypted.

## 2. Cryptography and encoding

- Password: exact Unicode string (well-formed, no isolated UTF-16 surrogate), encoded in UTF-8 without BOM or normalization. Whitespace and case are significant. Decoder accepts 1–4096 UTF-16 code units; JSNXSheets new-password dialog limits input to 255 units. Recommend a long unique passphrase; short passwords are vulnerable to offline guessing.
- Key: PBKDF2-HMAC-SHA256(password_UTF8, salt, 600000, 32 bytes).
- Cipher: AES-256-GCM with the 12-byte nonce, full header AAD, and 16-byte tag.
- Use the operating system/browser CSPRNG to generate a fresh salt and nonce for EVERY encryption, even when the same password or workbook is reused. Never reuse a key/nonce pair. Keep cryptographic parameters fixed for this envelope version; future changes require a new explicit version.
- Authenticate before exposing any plaintext. Wrong password and authentication failure are indistinguishable to the user. There is no master password, escrow or reset mechanism. Do not log passwords or store them in workbook data. A live unlocked browser necessarily holds readable data and may hold the password in memory; do not claim secure erasure of JavaScript strings.
- Compression precedes encryption. Do not recompress encrypted data or interpret ciphertext as ZIP. The existing ZIP reader handles the decrypted container; direct WinZip/7-Zip decryption of this envelope is not supported.

Pseudocode (byte arrays):

```text
header = ASCII("JSNXENC1") || LE32(600000) || random(16) || random(12) || LE64(len(zip))
key = PBKDF2_HMAC_SHA256(UTF8(password), header[12:28], 600000, 32)
ciphertext_and_tag = AES_256_GCM_ENCRYPT(key, header[28:40], zip, AAD=header, tag_bits=128)
file = header || ciphertext_and_tag
```

## 3. Independent recovery

No spreadsheet engine is required. Use either the current [JSNX Family Recovery v1.1](../downloads/JSNX-Recovery-Family-v1.1.html) in a local browser with Web Crypto available, or [the corresponding Python recovery script](../downloads/jsnx-recover-family-v1.1.py) in Python 3 with the independent `cryptography` package installed. Both recover the exact original ZIP. The browser utility operates offline and uses no external libraries; Python has no network requirement once its prerequisite is installed. The Python command prompts privately for the password:

```sh
python jsnx-recover.py workbook.jsnx recovered.zip
```

Then extract the profile's active JSON payload (`Workbook.json` for Sheets), `Manifest.json` and any `History/` entries with WinZip, 7-Zip, or a standard ZIP utility. The recovered ZIP and JSON are **unencrypted**. Store them appropriately. The tool is a decryption utility, not a full spreadsheet-format validator; authenticate first, then follow the native JSNX limits and normal archive safety rules when parsing. Older JSNXSheets releases cannot open encrypted envelopes; unencrypted JSNX 1.0/1.1 remains unchanged.

## 4. Test vector / independent verification

The `Test-Fixtures` directory contains a synthetic workbook with one historical revision, its encrypted version, a separate synthetic XLSX, and its Office Agile encrypted version. All use the deliberately public password `LongTestPassword-🧪` for testing only. The fixtures contain no user workbook data. The original ZIP and XLSX are included to permit byte-for-byte independent verification. The supplied encrypted files are fixed test vectors generated with real random salts and nonces; never copy those values into new encryptions.

| File | SHA-256 |
|---|---|
| `JSNX-Test-Encrypted.jsnx` | `57c5d56ebeb459f202a44d0065523f58a3aa324a4bc63b95b58db8112fe02a80` |
| `JSNX-Test-Expected.zip` | `78e611014e84f099f6104c0d3ebd17d8a10cbafe5845064cf8bb2f706fe7e45a` |
| `XLSX-Test-Encrypted.xlsx` | `81d141dafec875a649bb57981ad3d6a79f0796b8a3341af72367d8eb11f42077` |
| `XLSX-Test-Expected.xlsx` | `c3ff91a5e2cdee8f62c435237a3161d072e25e2ee0e885b4908e0fd55c1f9e9e` |

## 5. XLSX and recovery-draft profiles (separate from JSNX envelope)

Password-protected XLSX export uses Microsoft Office Agile Encryption 4.4 (AES-256-CBC, SHA-512, 100,000 spin iterations, HMAC-SHA512 data integrity, 4096-byte payload segments) in a CFB v3 compound file. Refer to Microsoft's public MS-OFFCRYPTO and MS-CFB specifications for that format. This is not a JSNX wrapper around an XLSX, and does not use GCM for Excel compatibility. Actual Microsoft Excel validation is pending. The existing Agile reader supports compatible password-based AES-CBC Office files; legacy Standard/RC4 modes are not newly supported. XLSX export retains only the information supported by existing XLSX export, not native JSNX revision history. Native saves remain JSNX/JSON; use File → Export → XLSX for Excel.

Cloud browser recovery drafts for protected workbooks use a distinct internal `JSNXDRF1` magic with the same KDF/cipher, but AAD also includes the UTF-8 draft binding ID and the plaintext is recovery data, not a ZIP. This private browser record is NOT an interchangeable JSNX file. The existing device-key profile remains for workbooks without a workbook password. Old copies, backups, trash and other applications' exports are not retroactively protected. Password changes remove the current old-profile recovery draft before applying the new policy; protection of later saves and recovery is not a substitute for a verified backup.

## 6. Release limitations

Web Crypto must be available in the browser's secure context (normally current HTTPS and supported local-file contexts). Local-file behavior under managed policies must be tested. Whole-container GCM has a bounded 512 MiB input, but substantial memory overhead at the limit; practical browser/VDI limits can be lower. Native JSNX limits remain 256 MiB expanded per workbook snapshot, 512 MiB archive. Encrypted XLSX retains the existing 60 MiB inner ZIP size limit. Strong passwords and verified backups remain necessary. Plain JSON/CSV, printed output, ordinary cell clipboard, an unlocked browser and already existing copies are not protected by the file password.
