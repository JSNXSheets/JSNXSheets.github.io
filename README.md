# JSNXSheets

**Your spreadsheets. Your data. Your control.**

JSNXSheets is an independent, local-first spreadsheet application and portable workbook format designed for serious spreadsheet work without requiring a traditional desktop installation, a dedicated application server, or a subscription.

The application combines a multi-worksheet editing environment, an independently implemented formula engine, Excel and Kendo-style workbook interchange, and persistent, self-contained workbook version history. Its compact, single-file delivery is a deployment advantage—not a restriction to basic spreadsheet functionality.

## Get started

**Current owner-approved public evaluation release candidate (RC22): JSNXSheets Local v79.13 and Cloud v11.31**

- [Launch JSNXSheets Local in your browser](https://jsnxsheets.github.io/downloads/JSNXSheets-Local-v79.13.html)
- [Download for offline use](https://jsnxsheets.github.io/) — use the Download Local button on the project website.
- [Launch JSNXSheets Cloud v11.31](https://jsnxsheets.github.io/downloads/JSNXSheets-Cloud-v11.31.html) — independent, unofficial MEGA integration; provider approval has not been received.
- [Cloud v11.31 self-contained Builder](https://jsnxsheets.github.io/downloads/JSNXSheets-Cloud-v11.31-Builder.html)
- [Read the User Guide](https://jsnxsheets.github.io/help/)
- [View the application source](downloads/JSNXSheets-Local-v79.13.html)

Microsoft Edge is the primary tested browser. For disconnected environments, download the standalone HTML file, save it locally, and open it directly in a supported browser. No installation, local web server, account, or external JavaScript runtime library is required for the Local edition.

GitHub Pages delivers the application itself; workbook processing takes place in the browser. The Local edition does not require a cloud service or upload workbooks to a server. The GitHub repository's source-file view is not the running application. Browser and organizational security policies can affect direct file access; where direct writing is unavailable, use Save As or Export. Always save your work before leaving or reloading the page.

## Application capabilities

| Area | Capabilities |
| --- | --- |
| Workbook management | Multiple worksheets; create, rename, color, reorder and delete tabs; local file opening, saving and drag-and-drop import; independent application windows. |
| Editing | Cell and formula bars, rectangular and nonadjacent selections, row and column operations, fill/copy and number/date series, relative and absolute references, Undo/Redo. |
| Clipboard | Copy and paste, paste values, values plus number formats, formatting only, transposed values and transposed linked formulas. |
| Calculations | Independent formula engine with a broad set of recognized function names, including conditional aggregation, lookup, date and financial calculations; cross-sheet references and formula diagnostics. |
| Formatting | Fonts, sizes, bold, italic, underline, alignment, wrapping, fill and text colors, borders, merged cells, currency, date, percentage and custom numeric formats. |
| Data management | Selection-scoped Find and Replace, result-aware color matches, filtering, sorting by up to four levels, conversion of formulas to values and True Text. |
| Worksheet presentation | Adjustable row heights and column widths with point/pixel resize feedback, fine-scroll controls at both ends of each scrollbar, auto-fit, frozen panes, gridline controls, worksheet zoom from 25% to 200%, remembered cell and scroll positions. |
| Cell annotations | Plain-text cell comments, smaller corner indicators, bold cell identifier in hover/click display, workbook-wide comment finder, Excel Notes import/export. |
| Printing | Current worksheet, selected cells or a custom range; Letter/A4, portrait/landscape, fit to width, optional headings/gridlines and PDF output through the browser. |
| Recovery | Persistent JSNX revision history, rollback, configurable retention, export of historical snapshots, history-free Published copies. |
| Productivity | Selection-specific context menus, single-level flyouts, keyboard shortcuts, quick colors, floating calculator, status indicators, new-window toolbar control and embedded offline Help. |
| Diagnostics | Formula audit, XLSX import compatibility report, workbook size audit and approximate browser heap measurements where available. |

The current editable grid supports up to **10,000 rows and 70 columns per worksheet**, with column widths up to **1,790 logical pixels**. Practical capacity depends on the workbook's complexity, browser and available memory. Virtualized worksheet rendering and incremental Undo for supported formatting operations reduce unnecessary work.

## The JSNX workbook format

See the [JSNX Format Family](https://jsnxsheets.github.io/format/) page for the reason for the application-specific `.jsnxs` (Sheets) and `.jsnxd` (Docs) extensions, migration guidance and independent recovery. JSNXDocs is a separate document editor in development; this release does not publish the Docs application.

JSNX is a family of compressed, portable ZIP/JSON containers. JSNXSheets now uses `.jsnxs` as its native workbook extension; legacy `.jsnx` files remain readable. The workbook container is built on standard ZIP and UTF-8 JSON. Rather than making workbook data dependent on an opaque binary representation, JSNX retains a Kendo-style JSON workbook payload that can be extracted and inspected with standard ZIP tools after decryption when password-protected.

The format profile is `JSNXSheets.Workbook`. It uses ZIP STORE or DEFLATE compression, ZIP CRC-32 and manifest SHA-256 verification of the uncompressed workbook bytes. The application uses browser-native compression and cryptographic APIs, with no third-party compression library required.

### Two workbook profiles in practice

| | Working workbook (draft JSNX 1.1) | Published workbook (JSNX 1.0) |
| --- | --- | --- |
| Active workbook | `Workbook.json` | `Workbook.json` |
| Container metadata | `Manifest.json` | `Manifest.json` |
| Historical snapshots | Compressed revision entries under `History/` | None |
| Cell comments | Retained | Optionally removed at export |
| Intended use | Ongoing editing and recovery | Distribution of the current workbook |

A Published export does not change the working file or its save destination. Published workbooks remain editable; publication is not access control or a comprehensive privacy scrubber. Published and historical JSNX exports retain workbook password protection if enabled.

Current v79.13 implementation limits are **256 MiB of uncompressed JSON per revision** and **512 MiB for the complete archive**. Older readers may reject larger workbooks or the additional entries in draft JSNX 1.1.

### Native filename migration

New native Sheets saves and exports use `.jsnxs`; legacy `.jsnx` workbooks remain readable. On the next normal Save choose a new `.jsnxs` destination. A verified unchanged archive can be copied byte-for-byte; an edited workbook retains its history and password protection under normal save semantics. The legacy file remains intact; migration refuses populated local destinations and existing remote names. Cloud Auto Save cannot migrate a legacy file automatically. Alternatively close, back up, rename a known workbook and reopen to validate. The container, profile and encryption have not changed. JSON-bound normal Save and explicit XLSX/CSV/JSON exports remain unchanged.

### Persistent version history

Unlike session Undo/Redo, JSNX version history travels with the workbook itself. Each retained historical revision is a complete independently compressed workbook snapshot, rather than a chain of dependent changes.

- Retain up to 20 previous revisions (default: five).
- Inspect saved revision timestamps and sizes, restore a selected revision, or export it separately.
- Restoring a revision marks the workbook unsaved; saving commits it as a new revision, subject to retention.
- Identical serialized saves do not create duplicate revisions.
- Historical snapshots remain compressed until needed.
- Export a Published copy to omit all historical revisions, optionally removing current cell comments as well.

Version history is not a substitute for independent backups. Loss or corruption of the entire container can affect every revision. Working files may contain data that was removed from the active workbook. Review all current data and metadata before distributing a Published file.

### Format documentation

The [original JSNX 1.0 draft specification](format/SPECIFICATION.md) and [original JavaScript reference implementation](format/jsnx.js) describe the earlier two-entry profile and its original 64 MiB limit. The [current User Guide](https://jsnxsheets.github.io/help/#history) documents the newer application behavior, including draft 1.1 history and current capacity limits. The format remains under development; a finalized 1.1 specification has not been published in this repository.

The profile uses established ZIP, JSON, DEFLATE and SHA-256 technologies. It is an independent proposed format, not a registered standard or a claim of compatibility with unrelated uses of these extensions. The inner ZIP integrity checks detect corruption but do not provide encryption, digital signatures or author authentication. The optional authenticated encryption envelope is specified separately.

## Compatibility and interchange

The current release includes Kendo-compatible time editing and drag-fill: time-only values are stored as numeric day fractions, and the formula bar presents readable clock values. Valid clock entry supports AM/PM and seconds; elapsed durations use `[h]:mm`. Unchanged commits retain precision. Time and duration patterns repeat exactly during drag-fill instead of adding whole days; numeric/calendar series and relative formulas remain supported. Existing invalid time text or unintended day increments are not automatically repaired; re-enter or refill from a correct source.

| Format | Purpose |
| --- | --- |
| JSNX | Native compressed workbook, including optional embedded revision history. |
| JSON | Kendo-style workbook interchange, including compatible Standard Notes spreadsheets. |
| XLSX | Microsoft Excel import and export of supported worksheets, values, formulas, styles, dimensions, merges, frozen panes, zoom, selection and scroll position. |
| CSV | Single-sheet tabular data exchange. |

JSNXSheets prioritizes Kendo-style JSON interoperability while offering familiar spreadsheet operations and Excel XLSX interchange. It does not embed Telerik's calculation engine or Microsoft Excel. Compatibility is substantial but not complete: formula names, argument semantics and workbook features may differ. For example, SUMIFS requires equally sized ranges, and the custom UNIQUE function returns a comma-separated result in one cell rather than an Excel dynamic spill range.

Traditional Excel Notes are exchanged as plain text; threaded comments, original authorship and rich-text note formatting are not preserved. VBA macros, charts, pivot tables, external connections and unsupported or complex formulas are outside the intended interchange scope. CSV does not preserve formatting, comments, formulas or multiple sheets. XLSX and JSON exports do not preserve JSNX history.

Keep the source workbook and verify important calculations and formatting after conversion. Use the built-in Formula Audit and XLSX import report to identify compatibility concerns.

### Workbook password protection

Use **File → Workbook Password** to set, change or remove protection on the next successful save. Protected JSNX uses AES-256-GCM and PBKDF2-SHA-256 (600,000 iterations), encrypting the whole compressed archive, including history and comments. Supported encrypted XLSX imports retain their password for subsequent JSNX saves and XLSX exports. Protected XLSX export uses Office Agile 4.4 AES-256-CBC, SHA-512 and HMAC-SHA-512. Legacy Office encryption, certificate encryption and enterprise rights management are not supported. Independent cryptographic tests passed; actual Excel interoperability was not independently verified. JSON/CSV output, clipboard JSON and printing are not encrypted. Password protection does not retroactively protect older copies or an unlocked session. No password reset or recovery backdoor exists.

Recover the exact original ZIP without the spreadsheet editor using the [standalone offline recovery utility](downloads/JSNX-Recovery-Family-v1.1.html) or [independent Python script](downloads/jsnx-recover-family-v1.1.py) (requires Python 3 and the cryptography package). Then extract the JSON with standard ZIP utilities. The [encryption envelope specification](format/JSNX-Encryption-v1.md) documents the complete byte layout and independent implementation. Encrypted JSNX is not directly readable by WinZip or 7-Zip; unencrypted JSNX remains standard ZIP.

## Architecture and project direction

**Local edition (available):** standalone HTML/CSS/JavaScript, client-side workbook processing, local or user-selected file storage, and operation in disconnected environments. No account or dedicated application server is required. The Local build has a restrictive content security policy that prohibits network connections by the application.

**Cloud edition (public evaluation preview, v11.31 / RC22):** shares the Local workbook architecture and adds optional direct MEGA.io storage integration, verified workbook transfers, Fast/Strict verification modes, optional protected session restoration and nonintrusive background Auto Save. Edits made during an automatic upload remain pending for the next save. The standard build loads the pinned, independent third-party MEGAJS 1.3.10 library; the separate Builder verifies and embeds the SDK into a self-contained HTML copy. Internet access is still required for MEGA authentication and transfers.

**Independent, unofficial MEGA integration:** JSNXSheets Cloud is an evaluation project for people who choose to try it; MEGA has not endorsed or supported this integration. MEGA has cautioned that third-party clients may have compatibility problems, including shared-folder write behavior, and may reproduce security issues MEGA has already addressed in its own software. This is a general caution, not a report of a specific defect in JSNXSheets. Shared-folder writes have not been independently verified for this release. Use Cloud at your own discretion, follow [MEGA's terms](https://mega.io/terms), and keep another copy of important workbooks; do not rely on Cloud as the sole copy. See [Cloud Help](https://jsnxsheets.github.io/help/#cloud) for session protection, Auto Save, verification limitations and backup guidance.

JSNXSheets is designed around portability, data ownership and practical deployment. Its compact single-file application and standard ZIP/JSON container make it possible to retain both the tool and the workbook without dependence on a proprietary hosted editing service.

## Documentation, feedback and distribution

Read the [online User Guide](https://jsnxsheets.github.io/help/) or use the Help menu within the application. Topics include getting started, file compatibility, editing, formatting, formulas, diagnostics, printing, version history, keyboard shortcuts and support.

Questions, concerns, bug reports and feature requests are welcome at **[JSNXSheets@pm.me](mailto:JSNXSheets@pm.me)**. Include the application version, browser, operating system, file format, reproduction steps and exact error message. Use a small non-sensitive example if possible. Never send passwords, recovery keys or confidential workbook data.

Both editions are available without charge as owner-approved stable release candidates, under the distribution and warranty notice in Help → About & Licenses. No open-source license has been selected. The source is available for inspection; public visibility does not itself grant unrestricted rights to redistribute or modify the software. Verify important results and maintain separate backups.

JSNXSheets is an independent project. References to Microsoft Excel, Telerik Kendo, Standard Notes, GitHub and MEGA describe interoperability, hosting or integration and do not imply affiliation or endorsement.

[Project website](https://jsnxsheets.github.io/) · [User Guide](https://jsnxsheets.github.io/help/) · [Support](mailto:JSNXSheets@pm.me)
