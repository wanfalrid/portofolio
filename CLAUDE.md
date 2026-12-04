# CLAUDE.md: Portofolio 3D "Arunika" (najwan.dev)

Dokumen ini adalah brief utama proyek. Baca seluruhnya sebelum mulai, dan ikuti urutan fase di bagian 9.
Pemilik: Muhammad Najwan Naufal Alfarid (Naufal). Bahasa komunikasi dengan Naufal: Indonesia santai, singkat, jelas.

---

## 1. Ringkasan

Website portofolio pribadi berbentuk **pendakian gunung low-poly 3D** bernama **Gunung Arunika** (fiktif).
Pengunjung scroll, kamera menyusuri jalur pendakian dari basecamp ke puncak. Tiap pos = satu bagian portofolio.
Seorang karakter pendaki ikut berjalan mengikuti scroll. Waktu berubah dari pagi ke malam seiring naik.

- **Positioning:** Software Engineer + Machine Learning. Mobile/Android BUKAN fokus, jangan ditonjolkan.
- **Pembaca utama:** recruiter dan engineer. Isi harus terbaca dalam < 60 detik tanpa harus "main".
- **Domain:** najwan.dev (sudah dimiliki). Hosting: Vercel.
- **Bahasa situs:** Inggris dan Indonesia, ada tombol ganti (EN | ID). Default ikut `navigator.language`, fallback EN, pilihan disimpan di localStorage.

---

## 2. Struktur pendakian (storyboard)

| Pos | Ketinggian | Waktu | Isi | Objek 3D di lokasi |
|---|---|---|---|---|
| Basecamp | 1.250 mdpl | Pagi berkabut | Hero: nama, peran, ajakan "mulai mendaki" | Gapura kayu basecamp, papan nama, warung kecil |
| Pos 1 | 1.580 mdpl | Siang cerah | Skill | Carrier terbuka, gear tergelar (tiap gear = 1 kelompok skill) |
| Pos 2 | 1.890 mdpl | Golden hour | Proyek | Papan-papan kayu penunjuk jalur, 1 papan per proyek |
| Pos 3 | 2.170 mdpl | Sunset ke blue hour | Pengalaman | Shelter/bivak dengan bendera dan catatan di tiang |
| Puncak | 2.410 mdpl | Malam berbintang | Kontak + download CV | Tenda, api unggun menyala, tugu puncak |

Perilaku di tiap pos:
- Kamera melambat dan berhenti sebentar (scroll "snap lembut", bukan hijack).
- Panel konten (DOM/HTML biasa, bukan teks 3D) muncul. Desktop: di samping. HP: bottom sheet.
- Objek di pos bisa diklik/di-hover untuk highlight, tapi semua info tetap ada di panel DOM.

Elemen UI tetap:
- **Altimeter** di tepi kiri: angka mdpl berjalan sesuai scroll + titik-titik pos (klik untuk loncat).
- Tombol EN | ID, tombol suara on/off, tombol "skip ke konten" (aksesibilitas).

---

## 3. Konten

Simpan semua teks di `src/content/en.ts` dan `src/content/id.ts` (struktur key sama). Jangan hardcode teks di komponen.
Item bertanda **[TODO]** wajib dikonfirmasi Naufal sebelum publish. Jangan mengarang data.

### Basecamp (hero)
- Nama: Muhammad Najwan Naufal Alfarid (panggilan: Naufal)
- EN: "Software engineer building machine learning into real products."
- ID: "Software engineer yang membawa machine learning ke produk nyata."
- Sub EN: "Final-year Software Engineering Technology student at Politeknik Enjinering Indorama, Purwakarta."
- Sub ID: "Mahasiswa tingkat akhir Teknologi Rekayasa Perangkat Lunak di Politeknik Enjinering Indorama, Purwakarta."
- CTA: "Start the climb" / "Mulai mendaki"

### Pos 1: Skill (hanya yang terbukti dari repo)
- Machine Learning & Data: Python, scikit-learn, XGBoost, pandas, NumPy, MediaPipe
- MLOps: MLflow, DagsHub, Docker, GitHub Actions, Prometheus, Grafana
- Backend: Laravel (Sanctum, REST API), FastAPI, Flask, MySQL
- AI tooling: Whisper / Groq STT, LLM API, FFmpeg, Langflow
- Frontend: JavaScript, TypeScript, React
- Juga (kecil, tidak ditonjolkan): Flutter

### Pos 2: Proyek (urutan = prioritas)
1. **AutoClip**: AI yang mentranskrip stream panjang, menilai momen viral dengan LLM, lalu memotong klip otomatis pakai FFmpeg. STT hybrid (Groq API + Whisper lokal sebagai cadangan). Repo privat (`clipper`): tampilkan "Private repo, demo on request". [TODO: video demo/GIF + screenshot]
2. **Modul Proctoring berbasis Computer Vision** (skripsi): MediaPipe Face Mesh di browser untuk head pose (yaw/pitch) + Page Visibility API, event diberi bobot jadi skor proctoring, status akhir "Perlu ditinjau" untuk diputuskan pengawas (sistem tidak memvonis curang). Repo privat (`cbt-proctoring`).
   **PENTING:** proposal skripsi memakai framing "rancangan". Tampilkan sebagai "Thesis, in progress / Skripsi, sedang berjalan". Jangan klaim sudah selesai atau sudah diuji. [TODO: Naufal konfirmasi boleh tampil sebelum sidang akhir]
3. **Wine Quality MLOps**: sistem ML end-to-end: eksperimen, MLflow + DagsHub tracking, model serving Flask, Docker, CI/CD GitHub Actions, monitoring Prometheus + Grafana. Repo: github.com/wanfalrid/SMSML_M_Najwan_Naufal_A (pendukung: Workflow-CI-M_Najwan_Naufal_A, Eksperimen_SML_M_Najwan_Naufal_A)
4. **SmartEnergy Predictor**: prediksi konsumsi listrik rumah tangga (XGBoost) + estimasi tagihan + rekomendasi hemat energi, backend FastAPI. Proyek tim capstone Pijak x IBM SkillsBuild, **peran Naufal: Data Engineer** (tulis perannya dengan jujur). Repo: github.com/wanfalrid/smartenergy-predictor
5. **ResepKu**: aplikasi berbagi resep: REST API Laravel 13 + Sanctum, verifikasi Google Sign-In di sisi server via Firebase ID token, klien Flutter. Tonjolkan sisi backend/arsitektur. Repo: github.com/wanfalrid/resepku
6. (Opsional, cocok dengan tema gunung) **TrailPrep**: AI agent (Langflow) penyusun checklist gear, itinerary, dan analisis risiko pendakian. Capstone IBM SkillsBuild (Hacktiv8 x IBM). [TODO: link/demo ada?]

Format kartu proyek: judul, 1 kalimat masalah, 1 kalimat solusi, peran (jika tim), stack (chip), link (GitHub/demo/"private"). Klik membuka detail: screenshot, poin teknis menarik (2–4 bullet).

### Pos 3: Pengalaman
- Google Student Ambassador. [TODO: nama program resmi + periode]
- Divisi Litbang, Himpunan Mahasiswa TRPL PEI. [TODO: periode + 1 kontribusi]
- Capstone IBM SkillsBuild University Education (Hacktiv8 x IBM): TrailPrep
- Capstone Pijak x IBM SkillsBuild (PJK-GM096): SmartEnergy Predictor, Data Engineer
- Dicoding: Membangun Sistem Machine Learning. [TODO: sertifikat/tanggal]
- Peserta Data Analysis Competition IFEST Unpad 2026. [TODO: hasil, atau hapus]

### Puncak: Kontak
- Email: mnajwannaufal@gmail.com
- LinkedIn: linkedin.com/in/najwanopal
- GitHub: github.com/wanfalrid
- WhatsApp: tombol ke `https://wa.me/628985242120` (jangan tampilkan nomor sebagai teks polos, kurangi scraping)
- Download CV: `/public/cv/CV_Najwan_EN.pdf` dan `CV_Najwan_ID.pdf` [TODO: file dari Naufal]
- Penutup EN: "Made it to the top. Let's build something together." / ID: "Sampai di puncak. Yuk bikin sesuatu bareng."

### Aturan menulis copy
- Spesifik dan teknis. Hindari: "passionate", "cutting-edge", "seamless", "innovative", "leverage", emoji di judul, sapaan "Hi, I'm ... 👋".
- Jangan pakai em-dash sebagai pemisah.
- Angka/klaim hanya jika ada buktinya di repo.

---

## 4. Arah visual (hindari tampilan "AI generik")

**Tema:** papan jalur pendakian + peta topografi. Hangat, bertekstur, membumi.
**Dilarang:** gradien ungu-biru, glassmorphism, neon glow, blob abstrak, ikon emoji, kartu putih generik bertumpuk.

### Palet scene (per waktu, diinterpolasi sesuai scroll)
| Waktu | Langit atas | Horizon/fog | Cahaya utama |
|---|---|---|---|
| Pagi (Basecamp) | #BFD8DC | #E6E0CC | #FFF1D6 |
| Siang (Pos 1) | #8FC1D4 | #E4E9DF | #FFF8E8 |
| Golden hour (Pos 2) | #E9A86A | #F6D7A1 | #FFB774 |
| Senja (Pos 3) | #3E4C6E | #D9775A | #E8875B |
| Malam (Puncak) | #0C1424 | #1E2B45 | #9FB4D9 (bulan) + #FF8A3D (api) |

Material dunia: tanah vulkanik #4A3F38, batu #6B5E54 / #8C7D6E, hutan #2E4A35 / #46663F / #7A9358, rumput #A3A86A, jalur tanah #B08A63, tenda & aksen #C4502E, penanda jalur #D9432F.

### UI
- Panel: kertas #F4EDE0, teks tinta #1F1C19, teks sekunder #6B625A, aksen #C4502E. Mode malam (puncak): latar #0F1626, teks #F4EDE0.
- Latar panel: pola garis kontur topografi tipis (SVG statis, opacity rendah).
- Label meta (ketinggian, nomor pos, koordinat fiktif) gaya mono, contoh `POS 2 · 1.890 MDPL`.
- Font (self-host via Fontsource): judul **Bricolage Grotesque**, isi **Instrument Sans**, label **JetBrains Mono**.
- Animasi UI: GSAP, durasi 0.4–0.8 dtk, easing `power2.out`. Hormati `prefers-reduced-motion`.

---

## 5. Stack

- Vite + React + TypeScript
- three.js via **@react-three/fiber** + **@react-three/drei**
- Scroll: **Lenis** (smooth scroll native) + **GSAP ScrollTrigger** menghasilkan satu nilai `progress` 0..1
- State: Zustand (progress, pos aktif, bahasa, audio)
- Audio: Howler.js
- Deteksi perangkat: `detect-gpu`
- Kompresi aset: `@gltf-transform/cli` (meshopt + quantize, tekstur WebP/KTX2)
- Deploy: Vercel + domain najwan.dev

Arsitektur inti:
- `progress` (0..1) adalah satu-satunya sumber kebenaran. Kamera, pendaki, waktu, audio, dan panel semuanya turunan dari `progress`.
- Jalur kamera dan jalur pendaki: `CatmullRomCurve3` dari titik yang diekspor dari Blender (`TrailPath`, `CameraPath`).
- Posisi pos dari empty Blender bernama `POS_0` ... `POS_4`.
- Jangan membajak scroll (no preventDefault pada wheel/touch). Scroll native harus tetap jalan di iOS.

Struktur folder (saran):
```
src/
  scene/        Canvas, Terrain, Hiker, Sky, Props, CameraRig
  ui/           Altimeter, Panels, LangToggle, AudioToggle, Loader
  content/      en.ts, id.ts, projects.ts
  store/        useStore.ts
  lib/          curves.ts, timeOfDay.ts, deviceTier.ts
public/
  models/       arunika.glb, hiker.glb
  audio/        wind, birds, crickets, campfire
  cv/
blender/        arunika.blend, export scripts
```

---

## 6. Workflow Blender (via Blender MCP)

- Kerjakan bertahap: terrain → jalur → props per pos → vegetasi → tenda & api → pendaki → export.
- **Setelah setiap perubahan berarti, ambil screenshot viewport** dan evaluasi sendiri sebelum lanjut. Tunjukkan ke Naufal di titik-titik review (lihat fase).
- Save `.blend` bertahap (`arunika_v01.blend`, `v02`, ...).
- Gaya: low-poly, flat shading, siluet jelas, skala realistis (satuan meter).
- **Satu material + satu tekstur palet** (atlas warna kecil, mis. 64×64) untuk hampir semua objek, supaya draw call sedikit. Pengecualian: emissive api unggun, bintang, jendela warung.
- Lighting: bake **AO saja** (ke vertex color atau lightmap). Cahaya utama tetap real-time tanpa bayangan, karena warnanya berubah sesuai waktu. Bayangan pendaki: blob/decal sederhana.
- Gabungkan objek statis sejenis (pohon, batu) atau pakai instancing.
- Penamaan wajib: `TrailPath`, `CameraPath`, `POS_0..POS_4`, `Hotspot_<nama>` untuk objek yang bisa diklik.
- Export: glTF binary (.glb), apply modifiers, Y-up. Lalu kompres dengan gltf-transform.
- **Pendaki:** karakter low-poly berransel, animasi jalan + idle. Boleh pakai aset CC0 (mis. Quaternius/Kenney) yang di-rig. Selalu cek lisensi.
- Semua aset/suara pihak ketiga dicatat di `CREDITS.md` (nama, sumber, lisensi). Hanya CC0 atau lisensi yang membolehkan pemakaian komersial tanpa masalah.

---

## 7. Aturan mobile & performa (wajib)

Budget:
- Total `.glb` setelah kompresi ≤ 4 MB (target 2–3 MB). Audio di-load setelah interaksi pertama.
- Draw call ≤ 80 di HP.
- Pixel ratio: HP maks 1.5, desktop maks 2.
- Target: 60 fps desktop mid-range, ≥ 30 fps Android kelas bawah.
- Tanpa bayangan real-time, tanpa post-processing berat di HP (bloom hanya desktop, jika perlu).

Layout:
- Portrait: kamera lebih mundur / FOV disesuaikan agar gunung tetap muat; panel jadi bottom sheet maks 45% tinggi layar.
- Ukuran teks minimal 16px untuk isi di HP.

Fallback:
- `detect-gpu` tier 0–1, WebGL tidak ada, atau `prefers-reduced-motion` → **versi ringan**: ilustrasi statis gunung + konten DOM biasa, urutan sama.
- Loader menampilkan progres nyata, dan konten DOM tetap bisa dibaca walau 3D belum selesai dimuat.

Uji:
- Chrome DevTools throttling (CPU 4x, Fast 3G) dan **HP Android asli**.
- Lighthouse mobile: Performance ≥ 70, Accessibility ≥ 90.

---

## 8. Aksesibilitas, SEO, dan lainnya

- Semua konten ada di DOM (bisa dibaca screen reader & mesin pencari), bukan teks di canvas.
- Tombol "skip ke konten", navigasi keyboard untuk altimeter/panel, kontras teks cukup.
- `<html lang>` berganti sesuai bahasa. Meta title/description dua bahasa, Open Graph image (render scene puncak), favicon (ikon gunung/tenda sederhana).
- Audio default **mati**, dinyalakan lewat tombol. Suara: angin + burung (pagi–siang), jangkrik (senja–malam), api unggun (puncak), crossfade sesuai `progress`.
- Vercel Analytics (opsional, ringan).

---

## 9. Urutan pengerjaan

Target: secepat mungkin. Kerjakan berurutan; tiap fase harus bisa dijalankan.

**Fase 1: Kerangka jalan dulu (tanpa Blender)**
Setup proyek, terrain placeholder prosedural, jalur kurva, kamera ikut scroll, altimeter, panel DOM semua pos, i18n EN/ID, konten dari bagian 3. → Review Naufal: alur & isi.

**Fase 2: Scene Blender**
Bangun Gunung Arunika + props tiap pos + vegetasi + tenda & api via Blender MCP. Export, kompres, ganti placeholder. → Review Naufal: screenshot tiap pos.

**Fase 3: Hidup**
Pendaki berjalan mengikuti `progress`, transisi waktu (langit, fog, cahaya, bintang), api unggun animasi, hotspot klik, audio.

**Fase 4: Mobile & performa**
Layout portrait, bottom sheet, fallback ringan, optimasi sampai budget bagian 7 tercapai. Uji di HP asli.

**Fase 5: Rilis**
SEO/OG, CV PDF, cek semua [TODO] terisi, `CREDITS.md`, deploy Vercel, sambungkan najwan.dev, cek HTTPS.

**Definition of done**
- [ ] Semua [TODO] dikonfirmasi atau dihapus
- [ ] EN dan ID lengkap, tidak ada teks tercampur
- [ ] Budget performa tercapai, lolos uji HP Android asli
- [ ] Fallback ringan berfungsi
- [ ] Semua link (GitHub, LinkedIn, WA, email, CV) diklik dan benar
- [ ] najwan.dev live via HTTPS
