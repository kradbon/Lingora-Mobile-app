# Decisions

## Resuming PHP lessons

Keep a separate newest-first list in AsyncStorage at `<academy owner>.resume.v1`. The existing owner distinguishes guests, local profiles and online accounts by API origin and user ID. A bookmark identifies the lesson version and either the walkthrough line or the versioned exercise, attempt count, input and hints. A checked answer refers to the last recorded attempt by UUID. Restoration never writes an attempt. The grade and attempt history remain authoritative if the process exits between writes. In that case a stale bookmark can be skipped and Learn falls back to progress.

Learn recommends due reviews first. The course outline still opens a saved lesson, including an unfinished replay. Starting from the beginning is also available. Scheduled recall starts with a blank answer. Grading a question supersedes older drafts of that question. Drafts for other exercises remain available.

Save the first edit immediately and combine edits while a write is in flight. Use the same lock as grading and replace only the snapshot being edited. Different answers from two tabs remain available in the outline. Web Locks protect tabs in supported browsers. The fallback queue covers one JavaScript runtime. A failed write keeps the lesson open until retry or explicit exit. A damaged bookmark list is preserved. This storage is local, unencrypted and separate from authentication data.

## Study plans and daily activity

Offer setup from Learn without blocking the first lesson. Skipping hides the offer until the learner opens Profile. Language remains a device preference and changes immediately. Store the plan or its skipped state under the current Academy owner with suffix `.plan.v1`. Keep the optional two-question check separate from graded work. Save only the recommended focus.

The suggested count uses an estimate of two minutes per exercise, rounded down. The daily count includes distinct exercises with a successful attempt since local midnight, including reviews. Older records without timestamps cannot establish activity today. Independent work and retention remain separate in Skills.

Preserve FastAPI, PostgreSQL, native package, scheme, legacy learning IDs and progress. No database change in this checkpoint. PHP starts as an offline course with curated execution traces. Do not offer Run, hidden tests or tutor controls until real isolated infrastructure is reviewed. Treat client results as local practice only.
