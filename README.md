# Make.fun Kontes

Panel kecil untuk kontes [make.fun](https://make.fun) dengan akun **@prawira77**: status akun, syarat entri, jalur masuk lewat kit CLI, kandidat lomba, dan checklist yang tersimpan di perangkat.

## Isi halaman

- **Status** — 948 bounty, 111 buka yang belum dimasuki, 34 tanpa biaya masuk (dengan catatan bahwa biaya harus dicek di `/requirements`).
- **Syarat entri** — tabel field wajib (`repo_url`, `commit_sha`, `bundle`, `entry_message` + `entry_signature`, `LICENSE`, `main.py`) dan cek yang menyertainya (`thinking_*`, `running_deterministic`, `handed_over_places`).
- **Jalur masuk** — tiga blok perintah kit CLI dengan tombol salin.
- **Lomba** — kandidat pertama beserta tutup, biaya masuk, hadiah 1#, dan metrik.
- **Rego desk** — kampanye spec-rego: head repo, finding yang sudah di-credit, leaf yang masih terbuka (L019 w5, L033 w3, L021 w2, L022 w2), dan rute API untuk mengirim file tanpa komputer atau PR.
- **Matrix #1** — sasaran tiap kontes (poin pimpinan + 1), proyeksi poin dari leaf yang direncanakan (tersimpan di `localStorage`), status "Aman #1"/"Belum #1", plus matrix kontes dan jalurnya.

## Matrix #1

Tab **Matrix** menjaga peringkat: target = poin pimpinan + 1 (sekarang 11), poin kita 0, dan proyeksi = jumlah bobot leaf yang dicentang (L019 5, L033 3, L021 2, L022 2 → maksimum 12). Baris status jadi **Aman #1** bila proyeksi > pimpinan, **Belum #1** dengan selisih poin bila belum. Centang rencana disimpan di `localStorage` (`makefun.matrix.v1`), jadi target dan rencana ikut berubah saat pimpinan naik atau wave baru dibuka.
- **Checklist** — 10 langkah dengan progres yang disimpan di `localStorage`.

## Menjalankan

Situs statis: `index.html` di root, tanpa build step dan tanpa dependensi.

## Catatan

Biaya masuk, hadiah, dan cek bisa berubah; selalu baca ulang `GET /api/competitions/<slug>/requirements` sebelum membangun entri.
