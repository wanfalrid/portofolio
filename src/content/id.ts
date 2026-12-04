import type { Content } from './types'

export const id: Content = {
  meta: {
    title: 'Najwan Naufal · Software Engineer, Machine Learning',
    description:
      'Portofolio Muhammad Najwan Naufal Alfarid, software engineer yang membawa machine learning ke produk nyata.',
  },
  ui: {
    skip: 'Langsung ke konten',
    language: 'Bahasa',
    soundOn: 'Suara nyala',
    soundOff: 'Suara mati',
    altimeter: 'Altimeter, loncat ke pos',
    unit: 'MDPL',
    jumpTo: 'Loncat ke',
    stack: 'Stack',
    role: 'Peran',
    details: 'Detail',
    hideDetails: 'Tutup detail',
    screenshotPending: 'Screenshot menyusul',
    scrollHint: 'Scroll untuk mendaki',
    openInNewTab: 'buka di tab baru',
    loading: 'Memuat gunung',
  },
  talk: {
    stops: [
      'Halo, aku Naufal. Siap? Scroll, kita mulai naik.',
      'Ini perlengkapanku: satu barang untuk tiap kelompok skill. Coba klik.',
      'Tiap papan itu satu proyek. Klik salah satu untuk membukanya.',
      'Istirahat sebentar di shelter. Ini jejak pengalamanku.',
      'Sampai juga. Kalau mau ngobrol, kontaknya ada di sini.',
    ],
    travel: 'Masih nanjak. Scroll terus.',
    companionHint: 'Instagram',
  },
  stations: [
    { name: 'Basecamp', time: 'Pagi berkabut' },
    { name: 'Pos 1', time: 'Siang cerah' },
    { name: 'Pos 2', time: 'Golden hour' },
    { name: 'Pos 3', time: 'Senja' },
    { name: 'Puncak', time: 'Malam berbintang' },
  ],
  hero: {
    headline: 'Software engineer yang membawa machine learning ke produk nyata.',
    sub: 'Mahasiswa tingkat akhir Teknologi Rekayasa Perangkat Lunak di Politeknik Enjinering Indorama, Purwakarta.',
    cta: 'Mulai mendaki',
  },
  skills: {
    title: 'Skill',
    intro: 'Hanya yang terbukti di repositori saya.',
    groups: [
      {
        name: 'Machine Learning & Data',
        items: ['Python', 'scikit-learn', 'XGBoost', 'pandas', 'NumPy', 'MediaPipe'],
      },
      {
        name: 'MLOps',
        items: ['MLflow', 'DagsHub', 'Docker', 'GitHub Actions', 'Prometheus', 'Grafana'],
      },
      {
        name: 'Backend',
        items: ['Laravel (Sanctum, REST API)', 'FastAPI', 'Flask', 'MySQL'],
      },
      {
        name: 'AI tooling',
        items: ['Whisper / Groq STT', 'LLM API', 'FFmpeg', 'Langflow'],
      },
      {
        name: 'Frontend',
        items: ['JavaScript', 'TypeScript', 'React'],
      },
    ],
    alsoLabel: 'Juga',
    also: ['Flutter'],
  },
  projects: {
    title: 'Proyek',
    intro: 'Diurutkan dari yang paling ingin saya tunjukkan.',
    items: {
      autoclip: {
        title: 'AutoClip',
        problem:
          'Mencari momen yang layak diklip dari stream panjang berarti menonton ulang rekaman berjam-jam.',
        solution:
          'Mentranskrip stream, menilai potensi viral tiap momen dengan LLM, lalu memotong klip otomatis pakai FFmpeg.',
        points: [
          'STT hybrid: Groq API sebagai jalur utama, Whisper lokal sebagai cadangan.',
          'LLM menilai momen di transkrip berdasarkan potensi viral.',
          'FFmpeg memotong momen terpilih jadi klip, tanpa edit manual.',
        ],
        linkNote: 'Repo privat, demo bisa diminta',
      },
      proctoring: {
        title: 'Modul Proctoring berbasis Computer Vision',
        status: 'Skripsi, sedang berjalan',
        problem:
          'Ujian online butuh cara menandai perilaku mencurigakan tanpa sistem memvonis peserta curang.',
        solution:
          'Rancangan modul yang menjalankan MediaPipe Face Mesh di browser untuk membaca head pose, digabung dengan event Page Visibility, lalu tiap event diberi bobot menjadi skor proctoring.',
        points: [
          'Head pose (yaw dan pitch) dari MediaPipe Face Mesh, dihitung di browser.',
          'Page Visibility API mendeteksi saat halaman ujian tidak terlihat.',
          'Status akhirnya "Perlu ditinjau". Pengawas yang memutuskan; sistem tidak memvonis curang.',
        ],
        linkNote: 'Repo privat',
      },
      wine: {
        title: 'Wine Quality MLOps',
        problem:
          'Model di notebook belum jadi sistem: masih perlu tracking, serving, deployment, dan monitoring.',
        solution:
          'Sistem ML end-to-end: eksperimen dicatat di MLflow dan DagsHub, API serving Flask di Docker, CI/CD di GitHub Actions, monitoring dengan Prometheus dan Grafana.',
        points: [
          'Tracking eksperimen dengan MLflow, di-host di DagsHub.',
          'Model disajikan lewat Flask dan dikemas dengan Docker.',
          'Workflow CI/CD di GitHub Actions, di repo tersendiri.',
          'Metrik Prometheus dan dashboard Grafana untuk monitoring.',
        ],
      },
      smartenergy: {
        title: 'SmartEnergy Predictor',
        problem:
          'Pemakaian listrik rumah tangga sulit direncanakan kalau yang terlihat hanya total di tagihan.',
        solution:
          'Memprediksi konsumsi listrik rumah tangga dengan XGBoost, mengestimasi tagihan, dan memberi rekomendasi hemat energi, dengan backend FastAPI.',
        role: 'Data Engineer, capstone tim (Pijak x IBM SkillsBuild)',
        points: [
          'Model prediksi konsumsi dengan XGBoost.',
          'Estimasi tagihan dan rekomendasi hemat energi dari hasil prediksi.',
          'API backend dengan FastAPI.',
        ],
      },
      resepku: {
        title: 'ResepKu',
        problem:
          'Aplikasi berbagi resep harus tahu siapa yang benar-benar login, dan login yang hanya terjadi di klien tidak bisa membuktikannya.',
        solution:
          'REST API Laravel 13 dengan Sanctum yang memverifikasi Google Sign-In di sisi server lewat Firebase ID token, dipakai oleh klien Flutter.',
        points: [
          'REST API di Laravel 13 dengan autentikasi Sanctum.',
          'Google Sign-In diverifikasi di server dari Firebase ID token, bukan sekadar percaya pada klien.',
          'Klien Flutter mengonsumsi API tersebut.',
        ],
      },
      trailprep: {
        title: 'TrailPrep',
        problem: 'Persiapan mendaki berarti mengurus daftar gear, jadwal, dan cek risiko sekaligus.',
        solution:
          'AI agent di Langflow yang menyusun checklist gear, itinerary, dan analisis risiko pendakian.',
        role: 'Capstone tim, IBM SkillsBuild (Hacktiv8 x IBM)',
        points: [
          'Alur agent dibangun di Langflow.',
          'Menghasilkan checklist gear, itinerary, dan analisis risiko.',
        ],
      },
    },
  },
  experience: {
    title: 'Pengalaman',
    items: [
      { title: 'Google Student Ambassador', todo: 'Nama program resmi + periode' },
      {
        title: 'Divisi Litbang',
        org: 'Himpunan Mahasiswa TRPL, Politeknik Enjinering Indorama',
        todo: 'Periode + 1 kontribusi',
      },
      {
        title: 'Capstone: TrailPrep',
        org: 'IBM SkillsBuild University Education (Hacktiv8 x IBM)',
      },
      {
        title: 'Capstone: SmartEnergy Predictor, Data Engineer',
        org: 'Pijak x IBM SkillsBuild (PJK-GM096)',
      },
      {
        title: 'Membangun Sistem Machine Learning',
        org: 'Dicoding',
        todo: 'Sertifikat + tanggal',
      },
      {
        title: 'Peserta Data Analysis Competition',
        org: 'IFEST Unpad 2026',
        todo: 'Hasil, atau hapus',
      },
    ],
  },
  contact: {
    title: 'Kontak',
    closing: 'Sampai di puncak. Yuk bikin sesuatu bareng.',
    cvTitle: 'Unduh CV',
    cvEn: 'CV, English',
    cvId: 'CV, Bahasa Indonesia',
    whatsapp: 'Chat lewat WhatsApp',
  },
}
