# LR Evidence Workbench

A static web app for literature reviews in epidemiology and public health. It combines a PDF reader, an IMRaD evidence matrix, a claim trace and a strict quote verifier. Everything runs in your browser. No file is uploaded and version 0.1 makes no network calls.

Working title. Interface language: English and Bahasa Melayu (the Malay text is a working translation; please have a native reader check it).

## What version 0.1 does

- Opens PDFs locally and lets you select text in the page.
- Keeps one record per paper with 54 IMRaD-grouped fields (identification, introduction, methods, results, discussion, appraisal, synthesis, verification).
- **Verifies quotes**: a quote passes only if it appears, character for character after artefact-only normalisation, on the page you name.
- Keeps a claim trace (one row per claim you cite) with an advisory check for numbers in your claim that are not in the supporting sentence.
- Keeps a search log.
- Exports an Excel workbook (author and application properties left blank), a matrix CSV and a JSON backup.

It makes no AI calls. Slots for Anthropic, Google Gemini and local models (Ollama) are planned for a later version.

## Publish it with GitHub Pages

1. Create a repository and upload the contents of this folder (or push it with git).
2. Open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/(root)`, then **Save**.
4. After a minute the app is at `https://<your-username>.github.io/<repository-name>/`.

To run it on your own computer, serve the folder over http (browsers block ES modules from `file://`):

```
python3 -m http.server 8080
```

then open `http://localhost:8080`.

## Use it

1. **Open PDF** and choose a paper. A record is created for it.
2. Select a sentence in the PDF, open **Verification**, press **Use PDF selection** under *Quote for check*, then **Verify against PDF**.
3. Read the result. *Pass* means the text exists on that page. You still decide whether it supports your claim.
4. In **Claim trace**, add a row for each claim you will cite, link the paper, verify the sentence and give your verdict (VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, CONTRADICTED).
5. Export Excel. Back up the JSON regularly: clearing browser data deletes your records, and PDFs are never stored (re-open them to verify again).

## How the verifier decides

| Situation | Result |
|---|---|
| Exact match on the stated page (after normalising Unicode form, ligatures, curly quotes, dash and minus variants, soft and line-break hyphens, spaces, letter case) | Pass |
| Quote crosses a page break and matches only when two pages are joined | Pass (pages listed) |
| Quote is on another page | Fail, with the page where it was found |
| Any word or number differs | Fail, with the closest passage and which numbers differ |
| Quote has fewer than 8 words, a segment between ellipses has fewer than 4 words, the page has almost no text (scan), or only spacing differs | Manual check |

Digits, decimal points, percent signs and words are never altered. Similarity scores are shown only to help you read near misses and never count as a pass. Changing a quote or its page clears an earlier result.

## Known limits

- Tested on synthetic PDFs and in Chrome only. Real journal PDFs (two columns, small caps, equations) may behave differently. Please test with your own papers and report problems.
- Text order in two-column PDFs depends on how the PDF stores text. A correct quote can fail if the extraction interleaves columns. Failures are shown with the closest passage so you can check by eye; do not edit a quote to make it pass.
- Scanned PDFs have no text layer. They return Manual check.
- The matrix tab edits one record at a time. Bulk entry is easier in the exported workbook.

## Develop

```
npm install
npm test
```

Tests cover the verifier and the exports (node:test). There is no build step: `index.html`, `css/`, `js/` and `vendor/` are served as they are.

## Licence and citation

MIT (see `LICENSE`; replace the copyright holder line). Bundled libraries are listed in `THIRD_PARTY.md`. Complete `CITATION.cff` before publishing a release.

---

## Ringkasan (Bahasa Melayu)

Aplikasi web statik untuk tinjauan literatur: pembaca PDF, matriks bukti mengikut IMRaD, jejak tuntutan dan penyemak petikan yang ketat. Semua berjalan dalam pelayar anda; tiada fail dimuat naik. Untuk menerbitkan: Settings > Pages > Deploy from a branch > `main` dan `/(root)`. Petikan hanya lulus jika padan tepat pada halaman yang dinyatakan; skor kesamaan tidak pernah dikira sebagai lulus. Keputusan sama ada ayat menyokong tuntutan sentiasa pertimbangan anda.
