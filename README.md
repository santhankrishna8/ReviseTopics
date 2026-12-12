# ReviseNotes

Interview cheat sheets for Java Full Stack, Angular Frontend and AI Engineer roles, as an Angular app.
Every sheet is one file of crisp **cards**; there is no long-form material.

```bash
npm install
npm start          # http://localhost:4200
npm run build      # output in dist/revise-notes/browser
```

## What a card looks like

Each card is built to be said out loud in an interview:

1. **Lead** (large text): the plain-English answer you say first.
2. **Depth**: bullets on how it works, why, and the trade-offs, plus code, tables or diagrams.
3. **Follow-ups** (the "Asked" chips): what the interviewer asks next, with the one-line answer.
4. **Remember**: a hook or mnemonic.

## How to study

- Read a sheet top to bottom the day before; use the right-hand **On this sheet** list (or the part chips on a phone)
  to jump around.
- Turn on **Self-test** to hide the answers on every card: say the card out loud, then reveal it. When you finish a
  sheet, rate it **Shaky / OK / Solid**. Shaky sheets come back sooner in **Due for revision** (2, 7 and 21 day gaps).
- **Random card** (`r`) opens a card from any sheet with its answer hidden, weighted towards sheets you rated Shaky.
- Search (`Ctrl/⌘ K`) covers every sheet, card and follow-up question. `j` / `k` jump to the next / previous sheet.
- Start each session with **Most Asked Questions** (`public/notes/missed.txt`); add new tricky questions there.
- Each sheet's last parts hold the **Interview Follow-ups**: short question and answer drills grouped by topic.

## Eval harness

`examples/eval-harness/` is a runnable Python LLM eval (OpenAI SDK) that the **LLM Evals** cheat sheet walks through:
tagged datasets, code graders, an LLM judge, baselines and a CI gate. See its README; `--mock` runs it with no API key.

## Adding or editing a sheet

1. Write `public/notes/<id>.txt` in the format described at the top of `src/app/notes.ts`:
   `# 01 | Title | summary | short name`, then `### Part`, `## Card`, `> lead`, `- bullet`,
   `? Question → answer`, `! hook`, `| table |` rows and fenced code blocks.
2. List the id in a group in `src/app/topics.ts`. The sidebar and "next sheet" follow that order.
3. Bump the cache name in `public/sw.js` so installed copies pick up the new notes.

Progress (your sheet ratings) is saved in the browser (localStorage) per device. Use **Export** / **Import**
in the sidebar to move it to another device.
