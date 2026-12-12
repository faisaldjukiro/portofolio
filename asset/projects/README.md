# Screenshot proyek

Setiap proyek memiliki folder sendiri. Simpan satu atau beberapa gambar langsung di folder proyek yang sesuai, dengan **nama file bebas**. Contoh: `asset/projects/showroom-mobil/1.png`, `asset/projects/showroom-mobil/halaman utama.jpg`, dan `asset/projects/showroom-mobil/dashboard.webp`.

Halaman detail otomatis menampilkan semua gambar PNG, JPG/JPEG, WebP, GIF, dan AVIF dari folder proyek, diurutkan menurut nama file. Kartu proyek di halaman utama memakai gambar pertama sebagai pratinjau. Jika belum ada gambar, ilustrasi `preview.svg` tampil otomatis. Setelah menambahkan gambar, commit dan push file tersebut ke repository GitHub Pages. Tidak perlu database, mengganti nama gambar, atau mengedit kode.

Saat website online, GitHub Pages membentuk `project-images.json` dari isi folder proyek. Untuk melihat gambar baru secara otomatis di komputer sendiri, jalankan `python3 tools/preview.py` dari folder utama portofolio, lalu buka alamat yang ditampilkan di terminal. Browser tidak bisa membaca isi folder secara otomatis jika `index.html` dibuka langsung melalui `file://`. Mode `file://` memakai daftar cadangan di `js/project-images.js`; daftar itu tidak bertambah otomatis saat Anda menyalin gambar baru.

Pada halaman detail, gunakan tombol panah untuk berpindah gambar. Klik gambar untuk memperbesarnya, lalu gunakan tombol panah atau tombol arah pada keyboard. Tombol `Esc` menutup tampilan besar.

Judul, deskripsi, teknologi, dan urutan kartu proyek dikelola di `js/projects-data.js`. Halaman utama dan halaman detail membaca file yang sama. Untuk menampilkan tombol di halaman detail, tambahkan `githubUrl: "https://github.com/nama-akun/nama-repo"` dan/atau `projectUrl: "https://alamat-project.com"` pada data proyek. Jika salah satu tidak diisi, tombolnya tidak ditampilkan. Kedua tombol membuka tautan di tab baru.

| Proyek | Folder |
| --- | --- |
| Portal Berita | `portal-berita/` |
| Sistem Informasi Wisata | `sistem-informasi-wisata/` |
| KLINIK BPK | `klinik-bpk/` |
| Arsip Digital | `arsip-digital/` |
| Pelacakan Rute Bus BRT | `pelacakan-rute-bus-brt/` |
| Sistem Deteksi Kerusakan Mesin Cuci | `deteksi-kerusakan-mesin-cuci/` |
| Pemesanan Kue Tart | `pemesanan-kue-tart/` |
| Call Antrian | `call-antrian/` |
| Sistem Informasi Ambulance | `sistem-informasi-ambulance/` |
| SIMRS KHANZA | `simrs-khanza/` |
| Jasa Pelayanan Rumah Sakit | `jasa-pelayanan-rumah-sakit/` |
| Bridging iDRG Kemenkes | `bridging-idrg-kemenkes/` |
| Sistem Perhitungan Jasa Remon | `perhitungan-jasa-remon/` |
| Sistem Penilaian E-Kinerja | `penilaian-e-kinerja/` |
| RSAS MOBILE | `rsas-mobile/` |
| Portal RSUD Aloei Saboe | `portal-rsud-aloei-saboe/` |
| Cloud RSAS Storage API | `cloud-rsas-storage-api/` |
| SIRAPI | `sirapi/` |
| FDC Gateway | `fdc-gateway/` |
| Showroom Mobil | `showroom-mobil/` |
| Absensi Siswa | `absensi-siswa/` |
| FDTemplate - Template Admin | `template-admin/` |
