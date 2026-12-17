import {
  ArticleCategory,
  ArticlePlacement,
  ArticleStatus,
  PrismaClient,
  Role,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

interface SeedArticleInput {
  slug: string;
  title: string;
  content: string;
  category: ArticleCategory;
  placement: ArticlePlacement;
  status: ArticleStatus;
  senderName: string;
  senderEmail: string;
  senderPhone?: string;
  youtubeUrl?: string;
  rejectNote?: string;
  minutesAgo: number;
}

const SAMPLE_ARTICLES: SeedArticleInput[] = [
  {
    slug: "rapat-anggaran-kini-pakai-timer-catur-telat-3-menit-kena-penalti-pantun",
    title:
      "Rapat Anggaran Kini Pakai Timer Catur, Telat 3 Menit Langsung Kena Penalti Pantun",
    content: [
      "<p>Suasana ruang rapat biasanya identik dengan tumpukan map dan jeda panjang. Namun pekan ini, sebuah meja sidang mencoba pendekatan berbeda dengan meletakkan jam catur digital di tengah ruangan.</p>",
      "<p>Setiap pembicara mendapat jatah waktu yang terukur. Jika melewati batas, bel berbunyi dan peserta wajib menutup argumen dengan satu bait pantun sebelum menyerahkan giliran.</p>",
      "<p>Hasilnya mengejutkan: agenda yang biasanya memakan waktu seharian rampung sebelum makan siang, sementara catatan keputusan tetap tersusun rapi dan transparan.</p>",
    ].join("\n"),
    category: ArticleCategory.POLITIK,
    placement: ArticlePlacement.HERO_MAIN,
    status: ArticleStatus.PUBLISHED,
    youtubeUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
    senderName: "Bima Sakti",
    senderEmail: "bima.sakti@warga.local",
    senderPhone: "081234560001",
    minutesAgo: 20,
  },
  {
    slug: "turnamen-futsal-antar-rt-pakai-aturan-gol-ganda-pantulan-tiang",
    title:
      "Turnamen Futsal Antar-RT Pakai Aturan 'Gol Ganda' Jika Tendangan Memantul Tiang",
    content: [
      "<p>Sorak-sorai warga memadati lapangan semen saat bola menghantam tiang atas lalu meluncur melewati garis gawang pada menit akhir pertandingan persahabatan akhir pekan.</p>",
      "<p>Panitia lokal menerapkan aturan khusus untuk laga ekshibisi ini: bola yang mengenai tiang terlebih dahulu sebelum masuk dihitung dua angka demi menjaga tensi permainan.</p>",
      "<p>Meski mengundang debat kocak di pinggir lapangan, semua pemain sepakat aturan ini membuat penonton bertahan hingga peluit panjang berbunyi.</p>",
    ].join("\n"),
    category: ArticleCategory.OLAHRAGA,
    placement: ArticlePlacement.HERO_SIDE,
    status: ArticleStatus.PUBLISHED,
    senderName: "Rani Kusuma",
    senderEmail: "rani.kusuma@warga.local",
    minutesAgo: 45,
  },
  {
    slug: "aplikasi-catatan-harian-menolak-simpan-keluhan-sebelum-minum-air",
    title:
      "Aplikasi Catatan Harian Ini Menolak Menyimpan Keluhan Sebelum Kamu Minum Segelas Air",
    content: [
      "<p>Banyak keluhan tengah malam muncul saat tubuh sebenarnya hanya lelah atau dehidrasi. Berangkat dari ide itu, developer indie menambahkan layar jeda beranimasi gelas air sebelum kolom teks terbuka.</p>",
      "<p>Pengguna diminta menekan tombol 'Sudah Minum' selama lima detik sebelum menulis curhatan panjang. Banyak pengguna mengaku suasana hati membaik bahkan sebelum mengetik satu kalimat pun.</p>",
      "<p>Tim pembuatnya menegaskan fitur ini bisa dimatikan kapan saja, tetapi justru menjadi bagian paling disukai komunitas pengguna.</p>",
    ].join("\n"),
    category: ArticleCategory.TEKNOLOGI,
    placement: ArticlePlacement.HERO_SIDE,
    status: ArticleStatus.PUBLISHED,
    youtubeUrl: "https://www.youtube.com/watch?v=LXb3EKWsInQ",
    senderName: "Dito Pratama",
    senderEmail: "dito.pratama@warga.local",
    minutesAgo: 75,
  },
  {
    slug: "pasar-malam-gelar-lomba-melipat-kemeja-terapi-cepat-dan-rapi",
    title:
      "Pasar Malam Gelar Lomba Melipat Kemeja Terapi: Cepat, Rapi, dan Bebas Kusut",
    content: [
      "<p>Di sudut alun-alun yang penuh lampu warna-warni, puluhan peserta berjejer di depan meja kayu dengan setumpuk kemeja katun dalam ajang adu cepat melipat pakaian.</p>",
      "<p>Juri menilai kecepatan sekaligus kerapian lipatan agar muat di koper kabin. Penonton ikut memberi aba-aba layaknya komentator balap sehingga suasana meriah lintas generasi.</p>",
      "<p>Pemenang utama membawa pulang setrika uap portabel dan sertifikat bertuliskan 'Penguasa Lemari'.</p>",
    ].join("\n"),
    category: ArticleCategory.BUDAYA,
    placement: ArticlePlacement.FEED,
    status: ArticleStatus.PUBLISHED,
    senderName: "Sari Wulandari",
    senderEmail: "sari.wulandari@warga.local",
    minutesAgo: 120,
  },
  {
    slug: "peneliti-amati-semut-menata-ranting-seperti-peta-jalur-sepeda-pagi",
    title:
      "Peneliti Amati Semut Menata Ranting Seperti Peta Jalur Sepeda Pagi",
    content: [
      "<p>Dalam eksperimen jalur mini di laboratorium, koloni semut menunjukkan kemampuan memilih rute alternatif secara cepat saat jalur utama terhalang genangan kecil.</p>",
      "<p>Pola pergerakan mereka menyerupai jaringan jalur sepeda yang menghubungkan titik sumber makanan dengan sarang secara bertahap dan minim kemacetan.</p>",
      "<p>Temuan ini menjadi inspirasi menarik bagi perancangan rute logistik skala kecil yang adaptif terhadap hambatan mendadak.</p>",
    ].join("\n"),
    category: ArticleCategory.SAINS,
    placement: ArticlePlacement.FEED,
    status: ArticleStatus.PUBLISHED,
    youtubeUrl: "https://www.youtube.com/watch?v=YE7VzlLtp-4",
    senderName: "Dr. Arga Wijaya",
    senderEmail: "arga.wijaya@warga.local",
    minutesAgo: 180,
  },
  {
    slug: "warga-kampung-bikin-perpustakaan-pos-ronda-buka-24-jam",
    title:
      "Warga Kampung Sulap Pos Ronda Jadi Perpustakaan Mini 24 Jam Lengkap dengan Kopi Sachet",
    content: [
      "<p>Pos ronda yang sebelumnya hanya ramai pada akhir pekan kini berubah menjadi ruang baca hangat berkat rak buku kayu hasil swadaya pemuda kampung.</p>",
      "<p>Lebih dari 350 buku fiksi, komik klasik, hingga panduan bercocok tanam tersedia gratis bagi warga dengan sistem pinjam berbasis kepercayaan.</p>",
      "<p>Pengurus RT menyebut angka kunjungan anak-anak sepulang sekolah meningkat drastis sejak pojok baca ini dibuka.</p>",
    ].join("\n"),
    category: ArticleCategory.UMUM,
    placement: ArticlePlacement.FEED,
    status: ArticleStatus.PUBLISHED,
    senderName: "Hendra Gunawan",
    senderEmail: "hendra.gunawan@warga.local",
    minutesAgo: 240,
  },
  {
    slug: "debat-terbuka-mahasiswa-pakai-papan-emoji-argumen-bagus-dapat-stiker",
    title:
      "Debat Terbuka Mahasiswa Pakai Papan Emoji, Argumen Bagus Dapat Stiker Kucing",
    content: [
      "<p>Alih-alih tepuk tangan serentak atau interupsi, peserta diskusi kampus memegang papan kecil bergambar ekspresi yang berbeda untuk merespons argumen pembicara.</p>",
      "<p>Moderator menilai ketajaman data dan kejelasan solusi, sementara audiens bebas mengangkat papan yang sesuai dengan sudut pandang mereka.</p>",
      "<p>Diskusi berjalan tertib dan tetap hidup karena humor ringan mencairkan topik kebijakan yang sering terasa berat.</p>",
    ].join("\n"),
    category: ArticleCategory.POLITIK,
    placement: ArticlePlacement.FEED,
    status: ArticleStatus.PENDING,
    senderName: "Nadia Putri",
    senderEmail: "nadia.putri@warga.local",
    senderPhone: "081299887766",
    minutesAgo: 12,
  },
  {
    slug: "komunitas-iot-buat-sensor-jemuran-otomatis-kirim-notif-whatsapp",
    title:
      "Komunitas IoT Lokal Buat Sensor Jemuran Otomatis yang Kirim Notifikasi Saat Mendung",
    content: [
      "<p>Sekelompok penghobi elektronika merakit sensor kelembapan dan cahaya berbasis mikrokontroler murah untuk menyelamatkan jemuran warga saat hujan mendadak.</p>",
      "<p>Begitu intensitas cahaya turun drastis dan kelembapan naik, perangkat langsung mengirim peringatan ke grup keluarga sekaligus menarik kanopi lipat secara otomatis.</p>",
      "<p>Rancangan skema dan kode sumbernya dibagikan terbuka agar bisa ditiru oleh warga lain dengan biaya terjangkau.</p>",
    ].join("\n"),
    category: ArticleCategory.TEKNOLOGI,
    placement: ArticlePlacement.FEED,
    status: ArticleStatus.PENDING,
    senderName: "Raka Mahendra",
    senderEmail: "raka.mahendra@warga.local",
    minutesAgo: 5,
  },
  {
    slug: "promo-diskon-toko-elektronik-tanpa-sumber-verifikasi",
    title:
      "Kabar Diskon Besar Toko Elektronik Akhir Pekan Ini Tanpa Konfirmasi Resmi",
    content: [
      "<p>Beredar pesan berantai mengenai diskon besar-besaran perangkat elektronik di pusat perbelanjaan tanpa mencantumkan penyelenggara maupun jadwal resmi.</p>",
      "<p>Kiriman ini belum menyertakan bukti verifikasi maupun narasumber yang dapat dihubungi oleh tim redaksi.</p>",
    ].join("\n"),
    category: ArticleCategory.UMUM,
    placement: ArticlePlacement.FEED,
    status: ArticleStatus.REJECTED,
    senderName: "Anonim Warga",
    senderEmail: "anonim@warga.local",
    rejectNote:
      "Belum menyertakan sumber terverifikasi dan bersifat promosi tanpa konfirmasi resmi.",
    minutesAgo: 300,
  },
];

async function main() {
  const email = (
    process.env.SEED_SUPER_ADMIN_EMAIL || "superadmin@newsportal.local"
  )
    .trim()
    .toLowerCase();
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD || "ChangeMe123!@#";
  const name = process.env.SEED_SUPER_ADMIN_NAME || "Super Admin";

  if (password.length < 8) {
    throw new Error("SEED_SUPER_ADMIN_PASSWORD must be at least 8 characters.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.admin.upsert({
    where: { email },
    update: {
      name,
      role: Role.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      email,
      passwordHash,
      name,
      role: Role.SUPER_ADMIN,
      isActive: true,
    },
  });

  console.log(`Seeded SUPER_ADMIN: ${admin.email} (id: ${admin.id})`);

  const now = Date.now();
  let createdOrExistingCount = 0;

  for (const item of SAMPLE_ARTICLES) {
    const timestamp = new Date(now - item.minutesAgo * 60 * 1000);
    const isPublished = item.status === ArticleStatus.PUBLISHED;
    const isReviewed = item.status !== ArticleStatus.PENDING;

    await prisma.article.upsert({
      where: { slug: item.slug },
      update: item.youtubeUrl ? { youtubeUrl: item.youtubeUrl } : {},
      create: {
        slug: item.slug,
        title: item.title,
        content: item.content,
        youtubeUrl: item.youtubeUrl ?? null,
        category: item.category,
        placement: item.placement,
        status: item.status,
        senderName: item.senderName,
        senderEmail: item.senderEmail,
        senderPhone: item.senderPhone ?? null,
        rejectNote: item.rejectNote ?? null,
        publishedAt: isPublished ? timestamp : null,
        reviewedById: isReviewed ? admin.id : null,
        createdAt: timestamp,
      },
    });
    createdOrExistingCount++;
  }

  console.log(
    `Seeded ${createdOrExistingCount} sample articles (6 PUBLISHED, 2 PENDING, 1 REJECTED).`
  );
}

main()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
