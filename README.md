# FMU Quiz — Premium v2 (TEST)

Separate test build. The real FMU Quiz site is untouched.

- 1st Year MBBS only · free · no login · vanilla JS/CSS · PWA offline
- Bank: 2,961 MCQs (2,756 past-paper + 205 practice), synced with main site corrections 16 Dec 2026, 37 papers, batch grouping preserved
- Chapters with BD Chaurasia + KLM for Gross Anatomy; General Anatomy separate first
- Learn + Exam modes, SRS Due Review, Weak Areas, bookmarks/flags, mistake review + download
- Student dashboard: today ring, subject/chapter/paper accuracy with Drill 20, revision queue, 14-day trend, streak; progress export/import/reset
- QuizMate English helper with Exam Mode answer guard
- Developed by Dr. Habib Ullah Batch 30 FMU

Run tests: `node tests/check.js`

- Feature bundle test (16 Dec 2026): repeated badge, Night Before Exam, flashcards Again/Good/Easy, per-option notes where verified in existing explanation, weak drill, block A/B/C progress, book/chapter per question (no page numbers in bank), offline PWA, exam mode timer, wrong-answer reasons, score predictor estimate, batch tags, make-your-own-paper share link. English only.
