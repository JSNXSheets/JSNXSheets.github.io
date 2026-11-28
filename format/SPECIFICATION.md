# JSNXSheets Workbook Profile — draft 1.0

Status: experimental reference profile; not a finalized or registered standard.

A JSNX workbook is a single-volume ZIP archive containing exactly two root entries, case-sensitive `Workbook.json` and `Manifest.json`. The extension is `.jsnx`. The workbook payload is the existing Kendo-compatible JSON representation, UTF-8 without BOM. The reference implementation checks that the JSON root has a `sheets` array; full workbook schema validation belongs to the consuming application. Packaging does not reserialize the payload.

## Container rules

Use ZIP32, STORE (method 0) or DEFLATE (method 8), no encryption, no data descriptors, no extra fields or archive/entry comments, no duplicate paths, and no trailing or leading bytes. Only the two named entries are accepted in this draft. Local and central directory records must agree on name, flags, method, sizes and CRC32. Entries must occupy contiguous nonoverlapping ranges preceding the central directory. Both entries must pass CRC32 validation; the workbook must also pass manifest SHA-256 and length validation. The reference writer uses DEFLATE for the workbook when smaller and STORE otherwise; it stores the manifest uncompressed. File limits in the reference implementation: workbook 64 MiB, manifest 64 KiB, complete archive 64 MiB + 64 KiB + 1024 bytes. Readers must bound decompressed output.

## Manifest example

```json
{
  "format": "JSNX",
  "formatVersion": "1.0",
  "profile": "JSNXSheets.Workbook",
  "documentType": "workbook",
  "schema": "kendo-spreadsheet",
  "content": "Workbook.json",
  "encoding": "UTF-8",
  "compression": "DEFLATE",
  "generator": {"application": "JSNXSheets Local", "version": "77"},
  "integrity": {"algorithm": "SHA-256", "entries": {"Workbook.json": {"size": 123, "sha256": "<64 lowercase hexadecimal digits>"}}}
}
```

`compression` describes the workbook entry, either `DEFLATE` or `STORE`. Generator identifies the writer, not the profile. Size is the exact uncompressed byte count. The hash is over the exact UTF-8 workbook bytes, not parsed or normalized JSON. The example size and hash are illustrative only. Hashes detect corruption, not deliberate tampering by someone able to replace the manifest. JSNX itself provides no encryption or authenticity guarantee.

## Reference API

Load `jsnx.js` as a classic script (or embed its source in a standalone HTML application). `await JSNX.pack(textOrBytes, {application, version})` returns a `Uint8Array`. `await JSNX.unpack(archiveBytes)` returns `{bytes, text, manifest}` after validation. Requires native `CompressionStream`/`DecompressionStream` with `deflate-raw`, Web Crypto SHA-256 and standard browser byte/stream APIs. No runtime network dependency. Browser compatibility and consuming application integration require validation.

## Background and scope

This independently written profile uses standard ZIP, DEFLATE (RFC 1951), JSON (RFC 8259) and SHA-256. ISO/IEC 21320-1 is relevant background; formal conformance has not been assessed. Prior use of `.jsnx` for compressed JSON has been identified in RyzStudio-based applications. This profile does not claim compatibility with or endorsement by those projects. No third-party implementation code is incorporated. Future resources and other document types are outside this draft.

Public reference code is supplied for inspection; no open-source license has yet been selected. This draft does not include the spreadsheet applications.
