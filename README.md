# Make.fun Kontes

Panel kecil untuk kontes [make.fun](https://make.fun) dengan akun **@prawira77**: status akun, syarat entri, jalur masuk lewat kit CLI, kandidat lomba, dan checklist yang tersimpan di perangkat.

## Isi halaman

- **Status** — 948 bounty, 111 buka yang belum dimasuki, 34 tanpa biaya masuk (dengan catatan bahwa biaya harus dicek di `/requirements`).
- **Syarat entri** — tabel field wajib (`repo_url`, `commit_sha`, `bundle`, `entry_message` + `entry_signature`, `LICENSE`, `main.py`) dan cek yang menyertainya (`thinking_*`, `running_deterministic`, `handed_over_places`).
- **Jalur masuk** — tiga blok perintah kit CLI dengan tombol salin.
- **Lomba** — kandidat pertama beserta tutup, biaya masuk, hadiah 1#, dan metrik.
- **Rego desk** — kampanye spec-rego: head repo, finding yang sudah di-credit, leaf yang masih terbuka (L019 w5, L033 w3, L021 w2, L022 w2), dan rute API untuk mengirim file tanpa komputer atau PR.
- **Matrix #1** — sasaran tiap kontes (poin pimpinan + 1), proyeksi poin dari leaf yang direncanakan (tersimpan di `localStorage`), status "Aman #1"/"Belum #1", plus matrix automasi dan matrix kontes beserta jalurnya.
- **Checklist** — 10 langkah dengan progres yang disimpan di `localStorage`.

## Matrix #1

Tab **Matrix** menjaga peringkat: target = poin pimpinan + 1 (sekarang 11), poin kita 0, dan proyeksi = jumlah bobot leaf yang dicentang (L019 5, L033 3, L021 2, L022 2 → maksimum 12). Baris status jadi **Aman #1** bila proyeksi > pimpinan, **Belum #1** dengan selisih poin bila belum. Centang rencana disimpan di `localStorage` (`makefun.matrix.v1`), jadi target dan rencana ikut berubah saat pimpinan naik atau wave baru dibuka.

**Matrix automasi** (di bawahnya) mendaftar semua automasi per entry, diurut bobot terbesar dulu supaya yang paling besar selalu di paling atas: rig tiap leaf Rego desk, kirim ke desk, join ronde, lalu kontes game/gambar yang masih terkunci. Status hijau berarti automasi itu sudah jalan (mis. rig L022-some dari run terakhir GitHub Actions), abu berarti belum atau terkunci. Skor tertinggi kita = 12 (semua bobot); supaya "selalu Top #1", target dinaikkan mengikuti pimpinan dan setiap automasi yang hijau langsung menambah proyeksi.

## Menjalankan

Situs statis: `index.html` di root, tanpa build step dan tanpa dependensi.

## Rig otomatis (agent di GitHub Actions)

Repo publik: https://github.com/Prawira97/makefun-kontes — workflow **rego-check** bekerja sebagai agen kecil: checkout upstream `makedotfun/spec-rego` (head `45fe1dd`), taruh `rego/<leaf>.js` menggantikan file leaf itu, lalu jalankan `tools/rego-check.mjs <upstream> <leaf>` yang menjalankan `examples/<leaf>.json` dan membandingkan hasilnya dengan jawaban rumah.

Setiap push ke `rego/` menjalankan rig ini; panel (**Matrix**) membaca run terakhir lewat API publik dan menampilkan lulus/gagal + tautan log. Status sekarang: L022-some — run 1 `rego_parse_error` (diperbaiki: `some` sudah dikonsumsi core, variabel dibaca sebagai operand), run 2 **2 dari 3 lulus**; yang tersisa `L022-some.ex2` ("ir/fixpoint key/value": `some foo` lalu `foo == input.foos[foo]` harus menghasilkan `x = 1`).

Run 5 (`dcdcd19`) **lulus 3 dari 3**: leaf menambahkan `afterStages(rewriteEquals)` yang menulis ulang setiap `==` (builtin `equal`) di modul menjadi `=` (`eq`), persis `rewriteEquals` OPA, sehingga `some foo; foo == input.foos[foo]` meng-unify `foo`. Kiriman ke desk: `01a278ca-89dc-7103-9c55-df0979efcf2d` (unit `open`, `made_from` `45fe1dd`, file `src/lang/some.js`, 2460 byte) — **ditolak `wrong_output`**: 225 case yang lulus di head gagal (L024-some-in, L025-every, L031-safety, pool) karena `==` di posisi term ikut berubah jadi `=`.

Perbaikan (`194730a`): bukan menulis ulang `==`, tetapi meniru `rewriteDynamics` OPA — ref di dalam argumen `==` (mis. `input.foos[foo]`) diangkat ke `__localhN__ = <ref>` sebelum literal, sehingga `foo` terikat lewat unify. Percobaan pertama ikut mengangkat operand `foo` (Var) itu sendiri menjadi `__localh0__ = foo`, jadi keduanya sama-sama belum terikat dan hasilnya `[]`; dibetulkan di `4197efc` agar hanya `Ref`/comprehension yang diangkat.

Rig run 10 (`4197efc`) **lulus 3 dari 3** (`ok L022-some.ex1/ex2/ex3`). Kiriman ke desk: `01a278d4-e20a-7476-bc02-8e3a7de13dd2` (file `src/lang/some.js`, 4172 byte, `made_from` `45fe1dd`) — **ditolak `wrong_output`**: 17 case yang lulus di head gagal di (L015-compare, L024-some-in) karena `with` pada literal `==` tidak disalin ke persamaan hasil angkat.

Perbaikan (`022daa8`): literal hasil angkat menyalin `with: literal.with` (seperti `rewriteDynamicsOne` OPA) dan literal `not` dilewati; rig tetap **3 dari 3**. Pengiriman ulang ditahan **429**: jatah cek akun habis sampai **2026-12-16T08:21:10Z (UTC)** — `allowance.open=false`, tumbuh lagi saat cek hari ini menua.

Yang belum otomatis: pengiriman ke desk (`POST /api/desk/units/01a24e8f…/submissions`) memakai sesi browser @prawira77, bukan API key, jadi kirimannya tetap satu langkah manual dari panel/browser setelah rig hijau.

## Catatan

Biaya masuk, hadiah, dan cek bisa berubah; selalu baca ulang `GET /api/competitions/<slug>/requirements` sebelum membangun entri.
