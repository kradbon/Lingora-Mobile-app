# HTML and CSS quiz comparison

Run `node scripts/legacy.cjs` from frontend-only. The test compares the current mobile course with the original API data by ID. It checks lesson order, translations, distinct options and answer bounds. Text differences are literal. They can reflect wording or different questions.

14 lessons and 140 IDs match. 132 English prompts, 140 ordered option lists, 3 answer indices and 63 English answer strings differ. The server’s original set only provides English.

Use [mobile v1](../../backend/app/data/mobile_v1.json) for the app and [original units](../../backend/app/data/units.json) for the original API. Deploy the mobile endpoint before upgrading the client. Preserve progress by ID and never regrade old attempts. Prior aggregate counts cannot identify which wording was shown. Any future change to the frozen set needs a new version.

Counts and zero-based indices show mobile / original. Translation checks cover presence and distinct options. Human language review remains open.

| Quiz ID | Choice count | Answer index | Differences | Mobile translations |
|---|---|---|---|---|
| l01-html-intro-q01 | 3 / 4 | 0 / 0 | choices | EN, RU, TG |
| l01-html-intro-q02 | 3 / 4 | 0 / 0 | choices | EN, RU, TG |
| l01-html-intro-q03 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l01-html-intro-q04 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l01-html-intro-q05 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l01-html-intro-q06 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l01-html-intro-q07 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l01-html-intro-q08 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l01-html-intro-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l01-html-intro-q10 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l02-html-structure-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l02-html-structure-q02 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l02-html-structure-q03 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l02-html-structure-q04 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l02-html-structure-q05 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l02-html-structure-q06 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l02-html-structure-q07 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l02-html-structure-q08 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l02-html-structure-q09 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l02-html-structure-q10 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q02 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q03 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q04 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q05 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q06 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q07 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q08 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q09 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l03-formatting-q10 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l04-lists-links-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l04-lists-links-q02 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l04-lists-links-q03 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l04-lists-links-q04 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l04-lists-links-q05 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l04-lists-links-q06 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l04-lists-links-q07 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l04-lists-links-q08 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l04-lists-links-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l04-lists-links-q10 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l05-media-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l05-media-q02 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l05-media-q03 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l05-media-q04 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l05-media-q05 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l05-media-q06 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l05-media-q07 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l05-media-q08 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l05-media-q09 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l05-media-q10 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l06-css-intro-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l06-css-intro-q02 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l06-css-intro-q03 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l06-css-intro-q04 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l06-css-intro-q05 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l06-css-intro-q06 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l06-css-intro-q07 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l06-css-intro-q08 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l06-css-intro-q09 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l06-css-intro-q10 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l07-selectors-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l07-selectors-q02 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l07-selectors-q03 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l07-selectors-q04 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l07-selectors-q05 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l07-selectors-q06 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l07-selectors-q07 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l07-selectors-q08 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l07-selectors-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l07-selectors-q10 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l08-box-model-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l08-box-model-q02 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l08-box-model-q03 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l08-box-model-q04 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l08-box-model-q05 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l08-box-model-q06 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l08-box-model-q07 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l08-box-model-q08 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l08-box-model-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l08-box-model-q10 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l09-fonts-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l09-fonts-q02 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l09-fonts-q03 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l09-fonts-q04 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l09-fonts-q05 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l09-fonts-q06 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l09-fonts-q07 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l09-fonts-q08 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l09-fonts-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l09-fonts-q10 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l10-flexbox-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l10-flexbox-q02 | 3 / 4 | 0 / 0 | choices | EN, RU, TG |
| l10-flexbox-q03 | 3 / 4 | 0 / 0 | choices | EN, RU, TG |
| l10-flexbox-q04 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l10-flexbox-q05 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l10-flexbox-q06 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l10-flexbox-q07 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l10-flexbox-q08 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l10-flexbox-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l10-flexbox-q10 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l11-grid-q01 | 3 / 4 | 0 / 0 | choices | EN, RU, TG |
| l11-grid-q02 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l11-grid-q03 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l11-grid-q04 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l11-grid-q05 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l11-grid-q06 | 3 / 4 | 2 / 0 | question, choices, index, answer | EN, RU, TG |
| l11-grid-q07 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l11-grid-q08 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l11-grid-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l11-grid-q10 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l12-responsive-q01 | 3 / 4 | 0 / 0 | choices | EN, RU, TG |
| l12-responsive-q02 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l12-responsive-q03 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l12-responsive-q04 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l12-responsive-q05 | 3 / 4 | 2 / 0 | question, choices, index, answer | EN, RU, TG |
| l12-responsive-q06 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l12-responsive-q07 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l12-responsive-q08 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l12-responsive-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l12-responsive-q10 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l13-input-forms-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l13-input-forms-q02 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l13-input-forms-q03 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l13-input-forms-q04 | 3 / 4 | 2 / 3 | choices, index, answer | EN, RU, TG |
| l13-input-forms-q05 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l13-input-forms-q06 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l13-input-forms-q07 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l13-input-forms-q08 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l13-input-forms-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l13-input-forms-q10 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l14-semantic-q01 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l14-semantic-q02 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l14-semantic-q03 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l14-semantic-q04 | 3 / 4 | 0 / 0 | choices | EN, RU, TG |
| l14-semantic-q05 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l14-semantic-q06 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l14-semantic-q07 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l14-semantic-q08 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
| l14-semantic-q09 | 3 / 4 | 0 / 0 | question, choices, answer | EN, RU, TG |
| l14-semantic-q10 | 3 / 4 | 0 / 0 | question, choices | EN, RU, TG |
