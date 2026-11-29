export interface TimelineItem {
  id: string;
  dateLabel: string;
  title: string;
  description: string;
  status: 'aktif' | 'mendatang' | 'hari-h';
  detailNote: string;
}

export interface RundownItem {
  time: string;
  session: string;
  area: string;
  note: string;
}

export interface BenefitItem {
  title: string;
  description: string;
}

export interface PrizeRow {
  rank: string;
  openPutra: string;
  openPutri: string;
  u16u12: string;
}

export interface GuidebookSection {
  id: string;
  tabLabel: string;
  heading: string;
  summary: string;
  points: {
    title: string;
    detail: string;
  }[];
}

export interface PolaroidPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  yearTag: string;
  rotationClass: string;
}

export const TOURNAMENT_IMAGES: PolaroidPhoto[] = [
  {
    id: 'group',
    src: '/src/assets/images/chess_hall_group_1795931179114.jpg',
    alt: 'Para pelajar dan mahasiswa peserta Kejuaraan Catur UNNES berfoto bersama dengan piala dan sertifikat di aula turnamen',
    caption: 'Juara & Finalis Kejuaraan Catur UNNES — Auditorium Sekaran',
    yearTag: 'DOKUMENTASI UKM',
    rotationClass: '-rotate-2',
  },
  {
    id: 'match',
    src: '/src/assets/images/chess_rapid_match_1795931180719.jpg',
    alt: 'Dua mahasiswa bertanding catur rapid dengan papan standar turnamen dan jam digital',
    caption: 'Babak Penentuan Rapid 15+5 Sistem Swiss',
    yearTag: 'BABAK 6 & 7',
    rotationClass: 'rotate-2',
  },
  {
    id: 'board',
    src: '/src/assets/images/chess_board_trophy_1795931181718.jpg',
    alt: 'Papan catur kayu Staunton, jam digital catur, dan piala juara berwarna emas',
    caption: 'Piala Juara, Jam Digital & Set Staunton Standar FIDE',
    yearTag: 'PERLENGKAPAN RESMI',
    rotationClass: '-rotate-1',
  },
];

export const REGISTRATION_CLOSE_ISO = '2026-12-10T23:59:59+07:00';
export const MATCH_DAY_ISO = '2026-12-12T07:30:00+07:00';

export const BENEFITS_LEFT: BenefitItem[] = [
  {
    title: '7 Babak Sistem Swiss Standar PERCASI',
    description:
      'Pairing terkomputerisasi menggunakan Swiss-Manager dari data peserta terverifikasi yang diekspor langsung dari sistem.',
  },
  {
    title: 'Pemantauan Status Verifikasi Transparan',
    description:
      'Peserta memantau status Administrasi (Kestari), Pembayaran (Bendahara), dan Status Akhir otomatis langsung di akun pribadi.',
  },
  {
    title: 'Total Hadiah Rp 15.000.000 + Piala UNNES',
    description:
      'Uang pembinaan, trofi juara, dan medali untuk kategori Open Putra, Open Putri, U-16, dan U-12.',
  },
  {
    title: 'Perbaikan Data Mandiri Tanpa Chat Manual',
    description:
      'Jika Kestari atau Bendahara menandai Perlu Perbaikan, peserta langsung unggah ulang berkas melalui portal akunnya.',
  },
];

export const BENEFITS_RIGHT: BenefitItem[] = [
  {
    title: 'Papan Staunton & Jam Digital Disediakan',
    description:
      'Seluruh meja pertandingan di Auditorium UNNES dilengkapi set catur turnamen dan jam digital increment 15+5.',
  },
  {
    title: 'E-Sertifikat Resmi UKM Catur UNNES',
    description:
      'Sertifikat bernomor registrasi resmi untuk seluruh peserta terverifikasi serta pemenang tiap kategori.',
  },
  {
    title: 'Konsumsi Lengkap & Kit Peserta',
    description:
      'Makan siang, snack, ID Card peserta, serta buku notasi resmi selama pelaksanaan turnamen satu hari.',
  },
  {
    title: 'Validasi Anti-Duplikasi & Kuota Real-Time',
    description:
      'Sistem mencegah pendaftaran ganda pada kategori yang sama dan menampilkan sisa kursi tiap kategori secara akurat.',
  },
];

export const PRIZE_POOL: PrizeRow[] = [
  {
    rank: 'Juara 1',
    openPutra: 'Rp 3.000.000',
    openPutri: 'Rp 2.250.000',
    u16u12: 'Rp 1.500.000',
  },
  {
    rank: 'Juara 2',
    openPutra: 'Rp 2.000.000',
    openPutri: 'Rp 1.500.000',
    u16u12: 'Rp 1.000.000',
  },
  {
    rank: 'Juara 3',
    openPutra: 'Rp 1.250.000',
    openPutri: 'Rp 1.000.000',
    u16u12: 'Rp 750.000',
  },
  {
    rank: 'Harapan 1 & Best UNNES',
    openPutra: 'Rp 500.000',
    openPutri: 'Rp 400.000',
    u16u12: 'Rp 350.000',
  },
];

export const TIMELINE_ITEMS: TimelineItem[] = [
  {
    id: 'reg-open',
    dateLabel: '22 Nov – 10 Des 2026',
    title: 'Registrasi Akun & Pendaftaran Online',
    description:
      'Peserta membuat akun, memilih kategori (Open Putra/Putri, U-16, U-12), dan mengunggah KTM serta bukti transfer.',
    status: 'aktif',
    detailNote:
      'Satu akun hanya boleh mendaftar sekali pada kategori yang sama. Setiap pendaftaran otomatis memesan 1 kursi kuota.',
  },
  {
    id: 'verif-process',
    dateLabel: 'Maks. 1x24 Jam Setelah Daftar',
    title: 'Verifikasi Kestari & Bendahara',
    description:
      'Kestari memeriksa identitas & dokumen; Bendahara mencocokkan bukti transfer dengan mutasi rekening.',
    status: 'mendatang',
    detailNote:
      'Status akhir otomatis menjadi Terverifikasi jika Administrasi dan Pembayaran sama-sama Disetujui. Jika Perlu Perbaikan, perbaiki langsung di akun Anda.',
  },
  {
    id: 'tm',
    dateLabel: 'Jumat, 11 Des 2026 · 19.00 WIB',
    title: 'Technical Meeting & Ekspor Swiss-Manager',
    description:
      'Tim Pertandingan mengekspor daftar final peserta Terverifikasi ke format CSV untuk penyusunan pairing Babak 1.',
    status: 'mendatang',
    detailNote:
      'Hanya peserta berstatus akhir Terverifikasi yang masuk dalam ekspor CSV final Tim Pertandingan.',
  },
  {
    id: 'match-day',
    dateLabel: 'Sabtu, 12 Des 2026 · 07.30–16.30 WIB',
    title: 'Hari-H Kejuaraan Catur UNNES 2026',
    description:
      '7 Babak Rapid 15+5 di Auditorium Prof. Wuryanto UNNES Sekaran, Semarang.',
    status: 'hari-h',
    detailNote:
      'Bawa Bukti Daftar (E-Ticket) dan KTM / Kartu Pelajar asli saat daftar ulang mulai pukul 07.30 WIB.',
  },
];

export const RUNDOWN_ITEMS: RundownItem[] = [
  {
    time: '07.30 – 08.30',
    session: 'Daftar Ulang & Validasi Kode Registrasi',
    area: 'Lobi Auditorium UNNES',
    note: 'Tunjukkan Bukti Daftar berstatus Terverifikasi serta KTM / Kartu Pelajar asli.',
  },
  {
    time: '08.30 – 09.00',
    session: 'Pembukaan UKM Catur UNNES',
    area: 'Aula Utama',
    note: 'Sambutan Ketua Pelaksana, pengarahan Wasit Nasional, dan pengecekan meja Babak 1.',
  },
  {
    time: '09.00 – 12.00',
    session: 'Babak 1, 2, 3 & 4 (Rapid 15+5)',
    area: 'Arena Pertandingan',
    note: 'Pairing Swiss-Manager diumumkan setiap jeda antar babak pada layar aula.',
  },
  {
    time: '12.00 – 13.00',
    session: 'ISHOMA & Makan Siang',
    area: 'Area Konsumsi & Masjid Ulul Albab',
    note: 'Kupon konsumsi ditukarkan di meja Kestari; papan analisis dibuka bebas.',
  },
  {
    time: '13.00 – 15.30',
    session: 'Babak 5, 6 & 7 (Penentuan Juara)',
    area: 'Arena Pertandingan',
    note: 'Penentuan klasemen akhir menggunakan Tie-Break Direct Encounter, Buchholz, dan Sonneborn-Berger.',
  },
  {
    time: '15.45 – 16.30',
    session: 'Penyerahan Piala & Penutupan',
    area: 'Panggung Utama',
    note: 'Pemberian piala, medali, hadiah uang pembinaan, dan dokumentasi juara.',
  },
];

export const GUIDEBOOK_SECTIONS: GuidebookSection[] = [
  {
    id: 'alur-daftar',
    tabLabel: 'Alur Daftar',
    heading: 'Alur Pendaftaran & Verifikasi Catur UNNES',
    summary:
      'Seluruh proses pendaftaran, pemeriksaan berkas, dan pemantauan status terpusat di web tanpa konfirmasi chat manual.',
    points: [
      {
        title: 'Registrasi Akun & Formulir 4 Langkah',
        detail:
          'Buat akun Peserta (email unik, WhatsApp, kata sandi min. 8 karakter), lalu lengkapi 4 langkah: Pilih Lomba & Kategori, Data Peserta (termasuk gelar/rating FIDE/PERCASI opsional berpasangan), Unggah Dokumen Identitas & Bukti Transfer, lalu Kirim.',
      },
      {
        title: 'Verifikasi Terpisah Kestari & Bendahara',
        detail:
          'Kestari memeriksa identitas dan dokumen (status administrasi), sedangkan Bendahara memeriksa bukti transfer terhadap mutasi rekening (status pembayaran). Tidak ada pemegang tunggal keputusan verifikasi.',
      },
      {
        title: 'Perhitungan Status Akhir Otomatis',
        detail:
          'Jika salah satu komponen Perlu Perbaikan -> status akhir Perlu Perbaikan. Jika keduanya Disetujui -> Terverifikasi. Selain itu -> Menunggu Verifikasi.',
      },
      {
        title: 'Perbaikan Mandiri via Akun',
        detail:
          'Apabila diminta perbaikan, cukup perbarui bagian terkait pada halaman Status Pendaftaran. Komponen lain yang sudah Disetujui tidak perlu diverifikasi ulang.',
      },
    ],
  },
  {
    id: 'format',
    tabLabel: 'Format & Swiss',
    heading: 'Format Pertandingan & Sistem Swiss',
    summary:
      'Kejuaraan Catur UNNES 2026 mempertandingkan 4 kategori resmi (Open Putra, Open Putri, U-16, dan U-12).',
    points: [
      {
        title: 'Sistem Swiss 7 Babak',
        detail:
          'Seluruh peserta bertanding penuh 7 babak tanpa gugur dengan perangkat Swiss-Manager menggunakan data CSV peserta terverifikasi.',
      },
      {
        title: 'Kontrol Waktu Rapid 15 Menit + 5 Detik',
        detail:
          'Setiap pemain menerima waktu pikir 15 menit ditambah increment 5 detik per langkah.',
      },
      {
        title: 'Konsistensi Rating FIDE / PERCASI',
        detail:
          'Apabila peserta mencantumkan rating catur saat mendaftar, wajib menyertakan sumber rating (FIDE atau PERCASI). Jika belum memiliki rating, kosongkan keduanya.',
      },
    ],
  },
  {
    id: 'peraturan',
    tabLabel: 'Peraturan',
    heading: 'Peraturan Pertandingan (FIDE / PERCASI)',
    summary: 'Keputusan wasit di arena bersifat final mengikuti aturan catur cepat FIDE terbaru.',
    points: [
      {
        title: 'Sentuh Jalan (Touch-Move)',
        detail:
          'Buah yang sengaja disentuh wajib dijalankan selama langkah legal tersedia. Ucapkan "J\'adoube" sebelum merapikan posisi buah.',
      },
      {
        title: 'Langkah Ilegal (Illegal Move)',
        detail:
          'Langkah ilegal pertama mendapat peringatan + tambahan 1 menit untuk lawan; langkah ilegal kedua pada partai yang sama langsung dinyatakan kalah.',
      },
      {
        title: 'Larangan Perangkat Elektronik & Batas WO',
        detail:
          'Ponsel/smartwatch wajib dimatikan total di dalam tas. Keterlambatan lebih dari 10 menit dari jam babak dinyatakan kalah WO.',
      },
    ],
  },
  {
    id: 'hadiah',
    tabLabel: 'Rincian Hadiah',
    heading: 'Rincian Total Hadiah Rp 15.000.000',
    summary: 'Hadiah uang pembinaan, piala, dan sertifikat diberikan langsung saat penutupan.',
    points: [
      {
        title: 'Kategori Open Putra & Open Putri',
        detail:
          'Terbuka untuk mahasiswa & pelajar nasional dengan biaya pendaftaran Rp 75.000 (kuota 64 Open Putra, 32 Open Putri).',
      },
      {
        title: 'Kategori Kelompok Umur U-16 & U-12',
        detail:
          'Khusus pelajar sesuai batas usia dengan biaya pendaftaran Rp 50.000 (kuota masing-masing 32 peserta).',
      },
    ],
  },
  {
    id: 'faq',
    tabLabel: 'FAQ',
    heading: 'Pertanyaan yang Sering Diajukan',
    summary: 'Panduan singkat seputar akun peserta, kuota, dan dokumen.',
    points: [
      {
        title: 'Bisakah saya mendaftar dua kali pada kategori yang sama?',
        detail:
          'Tidak bisa. Sistem otomatis menolak pendaftaran ganda untuk kombinasi akun dan kategori yang sama (aturan anti-duplikasi UC-05).',
      },
      {
        title: 'Apakah saya perlu mengirim bukti transfer ke WhatsApp panitia?',
        detail:
          'Tidak perlu. Bukti transfer diunggah langsung pada Langkah 3 formulir dan diverifikasi Bendahara secara terpusat di sistem.',
      },
      {
        title: 'Apakah berkas KTM dan bukti transfer aman?',
        detail:
          'Ya, berkas disimpan di penyimpanan privat server dan hanya bisa diakses oleh pemilik akun, Kestari, serta Bendahara yang berwenang.',
      },
    ],
  },
];

export const CONTACT_PERSONS = [
  { name: 'Kestari UNNES', role: 'Administrasi & Dokumen', phone: '0812-2700-1101' },
  { name: 'Bendahara UNNES', role: 'Konfirmasi Mutasi', phone: '0812-2700-1102' },
];

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}
