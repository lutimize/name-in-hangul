# Name in Hangul

Type your name and watch it typed on a Korean keyboard, one key at a time. Each syllable block is explained from your own name, you can hear it with a Korean voice, and you can save a 1080 x 1920 card in three lettering styles.

Live: https://name-in-hangul.embarko.app (hosted on [Embarko](https://embarko.ai))

## How it works

- `site/translit.js` turns a Latin-spelled name into Hangul by sound: it splits the spelling into sounds (digraphs like `sh`, `th`, `aa`), builds syllable blocks (initial + vowel + optional final), and composes them with the Unicode Hangul formula. Common names use their standard Korean spelling.
- `site/app.js` replays the two-set (Dubeolsik) keystrokes on an on-screen keyboard, explains every block, speaks the name with the browser's `ko-KR` voice, and draws the share card on a canvas.
- No build step, no server code, no tracking. Nothing you type leaves the browser.

## Run locally

Serve `site/` with any static server, for example `npx serve site`.

Tests: `npm test` (Node 18+).

## Deploy

`site/` is a static site deployed to Embarko:

```
tar -czf app.tar.gz -C site .
curl -X POST https://ship.embarko.ai/apps -H "X-App-Name: name-in-hangul" -H "X-Agent-Name: claude-code" -F "source=@app.tar.gz"
```

## License

MIT