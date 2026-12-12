# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People preparing for software interviews for three roles: Java Full Stack, Angular Frontend and AI Engineer, usually with a couple of years of experience who already know most topics. The owner uses it for their own prep and shares it with friends who prepare for the same roles. Sessions happen in every scene: desk sessions on a laptop in daylight, late-night study, and short phone sessions on the go or just before an interview.

## Product Purpose

Interview cheat sheets as an installable web app. Every card is a short, deep answer the learner can explain to an interviewer in simple, impressive terms: a plain-English lead, the mechanism behind it, the follow-ups interviewers ask next, and a hook to remember it. Success: the learner can say each card out loud, and knows which sheets are still shaky.

## Positioning

Not a course and not a question bank. Cheat sheets only: crisp but deep, one idea per card, no long-form chapters. Self-testing is built into the reading (Self-test hides the answers, Random card drills one at a time) and spaced revision comes from the learner's own Shaky / OK / Solid sheet ratings.

## Operating Context

- Content lives in plain-text notes files (`public/notes/<id>.txt`) parsed by `src/app/notes.ts`; sheets and groups are listed in `src/app/topics.ts`.
- One sheet kind: a title, parts, and numbered cards. A card has a lead (`>`), bullets, optional code, table or diagram, follow-up questions (`?`) and a hook (`!`).
- Hash routing `#/<sheet>` and `#/<sheet>/<card number>`; old long-form links redirect to the matching cheat sheet. Keyboard shortcuts: Ctrl/⌘K search, j/k next/previous sheet, r random card (weighted to shaky sheets).
- Progress, ratings, theme and UI toggles are stored in localStorage per device, with Export/Import of progress as JSON.
- PWA: manifest and service worker; works offline once loaded.

## Capabilities and Constraints

- Angular 22, standalone components and signals, one global stylesheet (`src/styles.css`), no UI framework. Fonts self-hosted via Fontsource. Motion is CSS only.
- The sidebar is one flat list of cheat sheets grouped by area, with a "Due for revision" list on top once something is rated. Single-column cards; a right-hand "On this sheet" list on wide screens and part chips on phones.
- Features that must keep working: search over sheets, cards and follow-up questions; Self-test; Shaky/OK/Solid ratings with the due-for-revision list; random card; print styles (all cards expanded in two columns); resizable sidebar on desktop and drawer on phones; light and dark theme; skip link and live announcements.

## Brand Commitments

- Name: ReviseNotes. Existing icon `public/icon.svg`.
- Voice: plain, direct, second person ("say it out loud", "Remember"). No hype.

## Evidence on Hand

- Real content: 39 cheat sheets in `public/notes/`. No user counts, testimonials or ratings exist; none may be invented.

## Product Principles

1. Crisp and deep: every card gives the simple answer first and the depth behind it; cut anything that does not help in an interview.
2. Say it out loud: testing yourself is the default reading mode, not an extra.
3. Progress must be visible and honest: what is solid, what is shaky, what is due.
4. Fast to resume: one tap to the next sheet or a random card.
5. Works the same at a desk, at night and on a phone.

## Accessibility & Inclusion

WCAG 2.2 AA: full keyboard path, visible focus, 44px touch targets, reduced-motion support, forced-colors support, screen-reader announcements on navigation.
