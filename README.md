# Denah Kelas 1 TIA

Situs denah tempat duduk dengan tampilan meja timbul, animasi perpindahan nama, rolling bulanan, dan riwayat. Susunan awal mengikuti foto denah. Nama Saskia telah diperbaiki.

## Menjalankan

Gunakan Node.js 24 atau lebih baru.

~~~sh
npm install
npm run dev
~~~

Buka http://localhost:3000. Untuk menjalankan hasil produksi, gunakan:

~~~sh
npm run build
npm start
~~~

Port dapat diubah melalui variabel `PORT`. Data tersimpan di `data/class.sqlite` dan digunakan bersama oleh pengunjung yang memakai server yang sama. Lokasi data dapat diubah melalui `CLASS_DATA_DIR`.

Untuk menjalankan dengan Docker, gunakan `docker compose up --build`. Data disimpan dalam volume Docker.

## Pengaturan

Buka `/admin` pada alamat situs. Halaman ini tidak ditampilkan di navigasi. Alamat tersembunyi tidak membatasi akses ke pengaturan. Untuk penggunaan publik yang membutuhkan akses khusus pengelola, diperlukan pengaturan akses tersendiri pada penerapan situs.

Pilih Campur atau Pisah, lalu simpan. Mode Campur memasangkan siswa dan siswi sebanyak mungkin. Dari 12 siswa dan 11 siswi, satu siswa mendapat meja sendiri. Mode Pisah menghasilkan enam pasangan siswa, lima pasangan siswi, dan satu siswi di meja sendiri. Setiap rolling memindahkan semua siswa ke meja yang berbeda.

Batas bulanan aktif secara bawaan. Rolling pertama dapat dilakukan langsung. Setelah rolling pada 4 Januari, rolling berikutnya tersedia mulai 4 Februari menurut tanggal Asia/Jakarta. Jika tanggal tersebut tidak ada pada bulan berikutnya, tanggal terakhir bulan itu digunakan. Admin dapat menonaktifkan batas ini.

## Teknologi

Antarmuka menggunakan HTML, CSS, JavaScript, TypeScript, dan React. Server menggunakan Node.js, Express, dan SQLite. Vite digunakan untuk pengembangan dan kompilasi antarmuka. Dependensi tercatat di `package.json` dan `package-lock.json`.

## Pengujian

~~~sh
npm test
npm run build
~~~

Pengujian mencakup perpindahan meja, kelengkapan nama, aturan pasangan, serta tanggal akhir bulan.

## Deploy ke Vercel

Impor repositori ke Vercel dengan preset Vite. Konfigurasi build dan rute tersedia di `vercel.json`. API berada di `api/[...path].ts`.

Untuk data rolling dan pengaturan yang sama bagi seluruh kelas, sediakan database PostgreSQL dan tambahkan `DATABASE_URL` pada Environment Variables proyek Vercel. Gunakan URL koneksi PostgreSQL dari penyedia database, lalu lakukan redeploy. Tabel dibuat otomatis saat API pertama kali digunakan.

Untuk Vercel, `DATABASE_URL` wajib diisi agar semua perangkat menggunakan data yang sama. Tanpa database bersama, API menampilkan pesan konfigurasi dan rolling tidak tersedia. Data lama di penyimpanan browser tidak otomatis dipindahkan ke PostgreSQL.

Pengaturan admin tersimpan saat pilihan diubah. Halaman yang terbuka mengambil pembaruan otomatis setiap dua detik ketika tab aktif. Rolling menggunakan pengaturan terbaru di server saat permintaan diproses.
