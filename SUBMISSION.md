# SUBMISSION — best-flight-game-20261126-0057

## Game: Cendrawasih Ridge Run

A chase-view flight game that plays offline in a desktop browser from its own
static files. Fly the red prop plane *Cendrawasih* over one procedurally grown
valley in three sorties:

1. **Ring Rally** — 12 rings over the Merapi ridge, clear noon air.
2. **Canyon Dash** — 10 low gates through the gorge in gusty dusk wind.
3. **Dawn Landing** — 6 rings in morning fog, then a landing on strip 09.

Live flight model (lift, drag, stalls, wind gusts, fuel burn, hull damage),
ring combo scoring with dead-centre bonus, soft bush landings you can roll out
of, hard landings that end the sortie, lit instruments (speed/altitude tapes,
heading compass, fuel + hull gauges), synthesised WebAudio (engine, wind,
chimes, alarms, landing jingle), and best score in `localStorage`.

## Controls

- **W/S or ↑/↓** pitch · **A/D or ←/→** bank & turn · **Shift/E** throttle up ·
  **Ctrl/Q** throttle down · **B** idle · **mouse drag** virtual stick ·
  **P** pause · **R** restart sortie · **M** mute · **Enter** confirm ·
  **Esc** back to menu.

## Repo

- https://github.com/mochhidayah/best-flight-game-20261126-0057 (public)
- Commit final: sha HEAD di `main` saat laporan builder dikirim ke koordinator
  (commit ini + commit SUBMISSION.md di atasnya; sha 40 karakter ada di laporan
  builder, bukan di file ini — supaya file ini tidak basi setiap commit).
- `main.ts` at root (Node 22), `game/` static files, `screenshots/` 3 JPEG
  1280×720 (menu, flight, landing), `vendor/makefun-game.ts` kit-identical
  (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).

## Hasil check lokal (`makefun check --transcripts`)

- **13 passed, 1 failed, 6 skipped** (check dijalankan 28 Nov ~03:33 WIB).
- `thinking_reproduces`: **99,6% authored** (1356/1361 baris, 0 copied,
  0 pasted) — main.ts 33 authored lines.
- `thinking_revised`: pass (main.ts dari 2 message tulis/edit).
- `thinking_in_window`, `snapshot`, `license_osi` (MIT), `entrypoint`
  (node22), `transcripts_*`, `thinking_turns`, `thinking_own_work`: pass.
- **FAIL `thinking_priced`**: 0 usage rows — expected untuk subagent; usage
  rows baru ter-flush saat run builder selesai. **Koordinator harus re-bundle
  dengan `--muse-usage` (SELECT dari `muse.db` untuk agent_id di bawah) lalu
  submit.**
- Dossier lokal: `MAKEFUN_OUTPUT_DIR=out node main.ts` → `dossier.json`
  261.157 byte, 3 screenshot, 12 file game — valid.

## Hasil smoke test (Playwright + Chromium headless, 1280×720)

- Menu → Enter → playing; throttle/pitch/bank merespons (alt 280→331 m,
  speed 159→239 km/h dalam 9,5 dtk).
- Ring: teleport sejajar ring 1 → **PERFECT GATE +450**, combo ×1.
- **R** saat playing → restart (distance reset, skor 0). **P** pause/resume.
- Landing di runway (speed 120) → **SORTIE COMPLETE**, soft-landing bonus,
  skor 4194.
- **Esc** dari end screen → menu. Dive penuh → **crash CFIT**, hull 40.
- **0 console error, 0 request gagal** di semua run.
- Screenshot `?shot=start|play|end&seed=1` deterministik, tanpa error.

## Bundle

- `~/.makefun/flight-transcripts.tar.gz` — 2.548.191 byte,
  sha256 `2c51ace9591b51613c54ce565e875eb9bee18e846af285da485b1c6f2eace796`
  (dibuat dengan kit CLI karena `makefun` tidak ada di PATH VM ini).
- **Builder session**: `dbdbfb7c-182b-4ffa-ac39-60a478bad313`
  (`/home/hatch/agents/agent-dbdbfb7c-182b-4ffa-ac39-60a478bad313/sessions/dbdbfb7c-182b-4ffa-ac39-60a478bad313.jsonl`).
- **Agent ID (untuk SELECT usage)**: `dbdbfb7c-182b-4ffa-ac39-60a478bad313`.
- Parent session: `/home/hatch/agents/agent-1233afdc-8d4b-473d-8049-ff5b27fd822b/sessions/1233afdc-8d4b-473d-8049-ff5b27fd822b.jsonl`.
- **JANGAN submit dari bundle ini** — koordinator re-bundle + submit
  (deadline 28 Nov 07:57 WIB).
