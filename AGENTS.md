# Repository Privacy & Anti-Leakage Rules

Scope: `ptevsoh-alt/Enola-data` (private source) and `ptevsoh-alt/Enola-data-Portfolio` (public GitHub Pages deploy).

## Strictly Forbidden in Both Repositories
Never stage, commit, push, or upload any of the following (including branches, PRs, commit messages, workflow artifacts, or `README.md`):
1. **`qa/` directory and all process/audit documents**:
   - Acceptance reports, JD gap analyses, resume alignment records, content coverage audits, visual comparison logs, before/after review screenshots, and incremental QA snapshots.
   - Keep all process/QA docs strictly local outside the repository or in a separate private archive.
2. **Real employer, brand, and client identifiers**:
   - Company/employer names, client brand names, proprietary slogans, unredacted exhibition photos, or unapproved raw media.
   - Never store forbidden employer/brand names in plaintext (including `\uXXXX` Unicode escapes) inside public scripts or tests; validate using SHA-256 digests only.
3. **Education, job-search strategy, and personal contact data**:
   - Resume PDFs, education-level notes, screening risk analyses, direct email addresses, phone numbers, or private social handles.
4. **Internal tooling & source pointers**:
   - Local filesystem paths (`C:\`, `D:\`, `E:\`, `/Users/...`), private repository names, ChatGPT conversation URLs, or private Google Drive folder links.
5. **Historical leak vectors**:
   - Do not push temporary preview/review branches (`preview/pr*`, `fix/*`, `feat/*`) and leave them uncleaned on the remote.
   - Do not link public `Enola-data-Portfolio/README.md` to source PR histories or describe redacted names/commits.
   - Runtime visual audit outputs (e.g. `live-visual-audit.json`) must write to a gitignored `.audit/` directory and never to `qa/`.

## Mandatory Pre-Commit & CI Gates
1. `.gitignore` must exclude `qa/`, `docs/internal/`, `.audit/`, `*.local.*`, and `*.pdf`.
2. CI and `npm test` must fail if `qa/` exists anywhere in the repository or staged output, or if any tracked file matches internal-path, PII, or SHA-256 forbidden-token rules.
3. Always run `git status` and `git diff --cached` before committing or pushing.
