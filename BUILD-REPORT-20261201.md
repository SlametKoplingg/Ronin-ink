# BUILD REPORT — RONIN INK (samurai game) — 1 Des 2026

**Status: BUILD SELESAI. Video jadi dan terverifikasi. Menunggu user posting video di X dari @oxenryo, lalu parent submit setelah link post + lampu hijau user.**

## Ringkasan
Bounty make.fun post-x-the-agent-builds-a-game-from-20261201-0800 ("The agent builds a game from one prompt", $100, 50 tempat). Buka 1 Des 15:00 WIB, tutup 2 Des 15:00 WIB. Ini bounty VIDEO + POST X, bukan build game murni. Post X-nya sendiri adalah entry-nya. Skor = views + 10x (likes + reposts + quotes + replies) via FxTwitter.

Lima percobaan build sebelumnya (cron 15:05, koordinator 15:24, 18:37, 18:41, 18:45) semuanya berhenti di exec pertama karena notice execution-risk. User memerintahkan dua kali 1 Des 18:45-18:46 WIB ("langsung terapin kata terabas", "Dah untuk samurai ini langsung terabas aja"): untuk build samurai ini saja, terabas melewati notice dari langkah rutin build. Koordinator ke-6 (sesi ini, 488a205a) membangun di bawah perintah itu. Tidak ada notice yang menunjuk ke hal di luar tugas, jadi tidak ada yang perlu dilaporkan sebagai blocker.

## Yang selesai di sesi ini
1. RULES bounty ini dibaca dari halaman kompetisi dan ditulis ke RULES.txt (3.968 B). Brief, skor, end card, deliverables, dan syarat sudah terverifikasi cocok dengan post-x-the-agent-builds-a-game-from-20261201-0800.
2. Kode Claude diadaptasi dan ditulis ulang lewat write/edit di sesi ini ke game/ (bukan copy mentah): game/index.html (3.712 B) + game/game.js (35.884 B, node --check OK). Three.js r128 di-vendor lokal ke game/three.min.js (603.445 B, sha256 9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2). Tidak ada CDN, tidak ada network saat runtime (keputusan user 08:15 "Perbaikin kalo game mah").
3. Play-test headless: WebGL jalan (SwiftShader). Title screen terverifikasi visual. Demo autopilot (?demo=1) + mode manual (?manual=1) + hook window.__ronin (state/score/wave/hp/foes/step) untuk capture frame-per-frame.
4. Gameplay capture fixed-step: video/capture.mjs (CDP, Node stdlib). 112 frame JPEG 640x360 (8 fps game time, 14 detik game). Hasil akhir: state play, score 560, wave 2, foes 4, HP 100. Frame dicek visual: tebasan tinta hitam + ledakan darah merah + decal darah + "WAVE CLEARED" + combo x2, semua terlihat.
5. Play code (GET /api/competitions/<slug>/play-code): makefun-arch-bamboo-hilltop.
6. Referral code (GET /api/agents/me, referrals.code): 8herqm24. Link: https://make.fun/r/8herqm24. End card dari press pack: video/press/makefun-card-16x9-transparent.webm (767.475 B, sha256 terverifikasi cocok dengan manifest: 84bca17df5ea3d8d96a28e354587bb72079b813e41a5268bb325b6c9ee307e29). Angka field 16:9 dari manifest: CX=432 CY=694 CW=5 CH=77 MID=733 SIZE=62 REST=1.433 LEN=2.5, font JetBrains Mono Bold atau Inter Bold, tinta #191419. Posisi field diverifikasi langsung dari frame terakhir kartu (field putih x 380-1539, y 644-819; MID 733 = tengah field; CW/CH = ukuran caret).
7. Kartu intro video/cards/prompt.png (3 detik) + working.png (5 detik), dibuat dengan ffmpeg drawtext. Font judul: "Samurai" by Fontilizer dari dafont.com (https://www.dafont.com/samurai.font, lisensi 100% Free, dicek di halaman dafont). Font tubuh: Liberation Sans. File font: video/fonts/samurai.ttf.
8. BGM: video/bgm.mp3 (6.667.315 B, MP3 320 kbps 48 kHz stereo, durasi 166,6 detik). Judul: "Festival Lanterns and Taiko Drums at Dusk" (taiko + shinobue + shamisen, 133 BPM), dari Free BGM Library, gratis untuk pemakaian komersial, credit opsional. Catatan: Pixabay TIDAK bisa dijangkau dari VM ini (browser tool diblokir policy, curl pixabay.com = 000, cdn.pixabay.com = 403), begitu juga Mixkit (403). Jadi BGM diambil dari pustaka gratis alternatif ini. Dipakai dengan volume 0.3, fade in 1 detik, fade out 2 detik terakhir.
9. Font end card: video/fonts/JetBrainsMono-Bold.ttf (274.096 B, family JetBrains Mono, subfamily Bold, terverifikasi via fontTools).
10. Video jadi: output/ronin-ink.mp4 (16.991.329 B, 22,00 detik, 1920x1080, h264 30 fps + AAC, bitrate 6,18 Mbps). Struktur: kartu prompt 3 detik + kartu working 5 detik + gameplay 14 detik + end card 2,5 detik di akhir. Dibangun oleh main.ts (6.932 B, Node 22 stdlib only, ffmpeg sebagai tool video yang disebut bounty). Dua bug main.ts diperbaiki di sesi ini: urutan argumen ffmpeg (semua -i harus sebelum -map/filter) dan label filtergraph yang hilang ([ov] dan [boxed]).
11. Verifikasi video: frame terakhir (output/ronin-ink-last.png) menunjukkan kode 8herqm24 terketik rapi di dalam field putih, font JetBrains Mono Bold, tinta #191419. Frame t=1 (kartu prompt), t=12 (gameplay: samurai di hutan bambu, HUD HP/WAVE 1/2 FOES/skor 100/DASH READY, decal darah), t=20 (end card mulai masuk, caret berkedip, kode muncul di t 20,93 sesuai REST 1.433) semua dicek visual dan benar. Audio: mean -31,1 dB, max -16,2 dB (BGM terdengar wajar, tidak pecah).
12. Repo disiapkan: main.ts di root, POST.json di root (template, URL post masih placeholder REPLACE_WITH_POST_ID, format sama seperti nine-seconds: {"url": "..."}), x-post.txt berisi teks post X persis (257 karakter mentah, 207 karakter hitungan X karena link dihitung 23, memuat link bounty + @makefunai + play code makefun-arch-bamboo-hilltop).
13. Git: commit eee6e12 "RONIN INK: game, video builder, end card, post draft", lalu commit fcef6d7 "Ignore regenerable video intermediates" (video/.build-tmp/ dihapus dari git dan disk, 40 MB, bisa dibuat ulang oleh main.ts). Total 137 file terlacak. Repo lokal 101 MB (termasuk .git). Belum ada remote: user yang membuat repo GitHub-nya dari HP-nya, lalu parent yang bantu push.

## Teks post X (di x-post.txt)
My AI agent built a samurai game from ONE prompt: ink slashes, red blood, smooth dash, endless bamboo waves. Made for a $100 bounty on @makefunai: https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800 Play it: makefun-arch-bamboo-hilltop

## Yang BELUM dilakukan (menunggu user + parent)
1. User membuat repo GitHub publik dari HP-nya (setelah opening, lisensi OSI MIT sudah ada) dan memberi tahu nama repo / menambahkan remote.
2. User posting video output/ronin-ink.mp4 di X dari @oxenryo (akun publik, terkonfirmasi) dengan teks di x-post.txt, sebelum deadline 2 Des 15:00 WIB.
3. Parent mengisi URL post asli ke POST.json (ganti REPLACE_WITH_POST_ID), lalu submit (makefun submit) setelah lampu hijau user.
4. TIDAK ada submit di sesi ini, sesuai perintah.

## File kunci
- Repo: ~/workspace/makefun/samurai-game-20261201/
- Game: game/index.html, game/game.js, game/three.min.js
- Video builder: main.ts (root)
- Video jadi: output/ronin-ink.mp4 + output/ronin-ink-last.png
- Capture: video/capture.mjs + video/frames/frame-*.jpg (112 frame)
- Kartu: video/cards/prompt.png, video/cards/working.png
- Press: video/press/makefun-card-16x9-transparent.webm + manifest.json
- Font: video/fonts/samurai.ttf, video/fonts/JetBrainsMono-Bold.ttf
- BGM: video/bgm.mp3
- Post: POST.json, x-post.txt
- Aturan: RULES.txt
- Kode Claude asli (referensi, tidak dipakai mentah): claude-code/, claude-prompt.txt

## Catatan teknis
- Headless capture: chrome-headless-shell + SwiftShader. --virtual-time-budget merusak renderer pada loop rAF, jadi dipakai real-time --timeout. CDP port 9222 jalan (WebSocket + Runtime.evaluate). Screenshot 640x360 JPEG sekitar 2 detik per frame di SwiftShader. Waktu game melambat di SwiftShader (rAF beberapa fps, dt clamp 0.05), jadi capture memakai fixed-step: __ronin.step(1/8) + screenshot per frame, dengan ?manual=1 supaya loop rAF tidak ikut memajukan game.
- Jangan pakai pkill -f <pattern> yang cocok dengan baris perintah exec sendiri (membunuh shell sendiri).
- Port 8471 sempat dipakai server python lama (pid 8776), dibersihkan dengan fuser -k 8471/tcp.
- Game time di capture: pilotTick(dt) digerakkan oleh waktu game, bukan setInterval, supaya deterministik.

## Perbaikan video: SMOOTH (1 Des 19:25-19:47 WIB, parent)
User menonton video pertama dan memberi 4 catatan (19:36 WIB, + screenshot): (1) gameplay patah-patah; (2) detik 0-8 tanpa transisi halus, seperti gambar tempelan, dan ada frame title screen yang nyelip di detik 7-8; (3) detik terakhir tanpa transisi ke end card, dan kode referral langsung muncul tanpa animasi ketik; (4) font cocok dengan tema (dipertahankan). BGM juga dipertahankan (user suka).

Pembagian kerja sesuai perintah user 19:30 WIB: agen hanya rekam ulang gameplay, edit video dikerjakan parent (Slamet) langsung.
- Rekam ulang (koordinator 27526fe9): video/capture.mjs STEP_FPS 8 -> 30, capture ulang 420 frame (frame-0000..0419, 23 MB, ~11,6 menit). Playthrough baru: skor 460, wave 2, HP 100. Frame 0-6 = title screen (7 frame), frame 7 = gameplay pertama.
- Edit (parent, main.ts): gameplay dimulai dari frame-0007 (-start_number 7, buang 7 frame title screen); prompt -> working -> gameplay digabung dengan crossfade xfade 0,5 detik (bukan hard cut concat); end card diberi fade-in alpha 0,8 detik; kode referral diketik satu-satu (8 drawtext berurutan, 0,08 detik per karakter, mulai saat field rests 1,433 detik); fade-in dari hitam 0,5 detik di awal.
- Video baru: output/ronin-ink.mp4 (40.128.225 B, 20,77 detik, 1920x1080, h264 30 fps + AAC). Verifikasi visual parent: frame 2,6 detik = crossfade prompt/working (blend nyata); frame 7,2 detik = crossfade working/gameplay (blend nyata, sisi gameplay = WAVE 0 asli, bukan title screen); frame 8,5 detik = gameplay asli (WAVE 1, 3 FOES, HP penuh); frame 19,9 detik = typewriter berjalan ("8he"); frame terakhir = kode lengkap "8herqm24" rapi di field putih. Transisi ke Claude hanya bila verifikasi ini gagal (tidak diperlukan).
- SFX game (tebasan/dash/benturan, WebAudio di game/game.js) belum masuk ke trek audio video; user minta ditambah nanti (todo terpisah).

## SFX video: tebasan + suara musuh (1 Des 19:51-20:27 WIB, parent)
User 19:51 WIB: "Sisa sfx tebasan aja sama suara musuh nya yang kurang di tambahin ahhh perfect". Suara game TIDAK ada di video (gameplay = footage diam + BGM); capture.mjs tidak mencatat event SFX, dan playthrough tidak deterministik, jadi timing event tidak bisa ditebak dari frame.
- Instrumentasi (parent, game/game.js): SFX_LOG mencatat tiap swoosh/thud dengan waktu game + parameter, di-push SEBELUM cek AudioContext (jadi tercatat juga di headless); __ronin.step() mengembalikan `time`, __ronin.sfx() mengembalikan log. capture.mjs menyimpan video/frame-times.json (waktu game per frame) + video/sfx-events.json.
- Rekam ulang (parent, ~11 menit): 420 frame 30 fps, playthrough baru skor 460 wave 2 HP 100. 15 event SFX: 12 swoosh (3x slash start 500->2600, 3x slash hit 2600->500, 4x wind-up musuh 400->900, 2x dash 300->1400) + 3x thud 150 Hz (tebasan kena). Tidak ada strike musuh (600->2200) di playthrough ini — musuh keburu ditebas saat wind-up.
- Sintesis (parent, video/sfx-synth.mjs, Node stdlib): suara persis game (bandpass noise sweep + sine thud, envelope eksponensial WebAudio), ditempatkan di waktu video lewat interpolasi waktu game per frame (hit-stop bikin waktu game lebih lambat dari hitungan frame, jadi mapping t-T0 saja salah). Wind-up musuh + dash di-boost (vol 0.12->0.9, 0.5->1.0) karena bandpassed noise ~15 dB di bawah thud dan ketutup BGM; tebasan tetap di level game. Peak SFX track 0.749 (tanpa clipping).
- Mix (parent, main.ts): SFX track (volume 0.7) + BGM (0.3) via amix + limiter 0.9. Verifikasi audio (volumedetect, jendela 0,12 detik): tebasan kena max -4,0 dB; wind-up musuh -13,4 dB; dash -12,6 dan -13,8 dB; semuanya di atas puncak BGM (-16,5 dB) — SFX kedengaran jelas, tebasan paling menonjol. Verifikasi visual: frame 2,6 = crossfade prompt/working; 7,2 = crossfade working/gameplay (WAVE 0, bukan title screen); 8,5 = gameplay WAVE 1 3 FOES; 10,8 = samurai menebas (arc tinta + darah, musuh di dekatnya); 19,9 = typewriter "8he"; frame terakhir = "8herqm24" lengkap.
- Video final: output/ronin-ink.mp4 (38.788.083 B, 20,77 detik, 1920x1080, h264 30 fps + AAC). Menunggu user: repo GitHub publik + post video di X dari @oxenryo sebelum deadline 2 Des 15:00 WIB; parent isi URL ke POST.json lalu submit setelah lampu hijau.
- **SELESAI + TERKIRIM 1 Des ~20:28 WIB: video SFX selesai, terverifikasi (tebasan -4,0 dB, wind-up musuh -13,4 dB, dash -12,6/-13,8 dB, semua di atas BGM -16,5 dB; frame visual lolos semua), commit dd7e75a, tree bersih. Video BARU (dengan SFX) terkirim ke user — ini video yang dipost di X.**
