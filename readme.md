# Kalkulator Indonesia Pro

Kalkulator web app canggih yang dirancang khusus untuk pengguna Indonesia. Dibangun dengan HTML, CSS, dan JavaScript murni tanpa framework.

## Fitur Utama

### Fitur Indonesia
- **Format Rupiah (Rp)** — Toggle untuk menampilkan prefix "Rp" di depan angka
- **Format Angka Indonesia** — Otomatis mengubah `10000000` menjadi `10.000.000` (menggunakan titik sebagai pemisah ribuan dan koma sebagai desimal). Fitur ini aktif secara default dan bisa dimatikan.

### Kalkulasi
- **Operasi Aritmatika Dasar** — Penjumlahan, pengurangan, perkalian, pembagian
- **Akar Kuadrat (√)** — Menghitung akar kuadrat
- **Persentase (%)** — Menghitung persentase
- **Fungsi Memori** — MC (Hapus Memori), MR (Panggil Memori), M+ (Tambah ke Memori), M- (Kurang dari Memori)

### 6 Tema Warna
1. **Default** — Tema gelap modern dengan aksen ungu
2. **Ringan** — Tema terang yang bersih dan minimalis
3. **Indah** — Gradasi warna-warni yang menarik dengan efek glassmorphism
4. **Dark Mode** — Tema gelap pekat untuk penggunaan malam hari
5. **Sepia** — Mode baca yang nyaman di mata, seperti kertas tua
6. **Samudra** — Tema biru laut yang menenangkan

### Floating Window
- **Drag & Drop** — Geser kalkulator ke mana saja di browser dengan title bar
- **Resize** — Ubah ukuran kalkulator dengan drag handle di pojok kanan bawah
- **Minimize** — Kecilkan ke taskbar di bagian bawah layar
- **Maximize** — Perbesar ke layar penuh (double-click title bar)
- **Pop Out** — Buka di window terpisah dari browser

### Extra Miles
- **Riwayat Kalkulasi** — Simpan hingga 50 kalkulasi terakhir, klik untuk menggunakan kembali
- **Keyboard Support** — Gunakan keyboard untuk input (0-9, +, -, *, /, Enter, Esc, Backspace)
- **Copy to Clipboard** — Salin hasil dengan format Rupiah ke clipboard
- **Sound Feedback** — Efek suara klik yang halus (bisa dimatikan)
- **Persistent Preferences** — Semua pengaturan tersimpan di browser (tema, format, riwayat)
- **Touch Support** — Mendukung touch screen untuk drag dan operasi
- **Responsive Design** — Menyesuaikan ukuran layar perangkat apapun
- **Ripple Animation** — Efek animasi tombol yang smooth
- **Expression Preview** — Menampilkan ekspresi sebelumnya di atas display

## Cara Pakai

### Online
1. Buka https://imamwahyudime.github.io/simple-calculator/
2. Mulai menghitung!

### Offline
1. Clone atau download repository ini
2. Buka `index.html` di browser
3. Mulai menghitung!

### Keyboard Shortcuts
| Tombol | Fungsi |
|--------|--------|
| `0-9` | Input angka |
| `+` `-` `*` `/` | Operator |
| `Enter` atau `=` | Hitung hasil |
| `.` atau `,` | Desimal |
| `Backspace` | Hapus karakter terakhir |
| `Escape` | Hapus semua (AC) |
| `%` | Persentase |

## Teknologi

- HTML5
- CSS3 (Custom Properties / CSS Variables untuk tema)
- JavaScript ES6+ (Web Audio API, Clipboard API, LocalStorage)
- Google Fonts (Inter)
- Tanpa framework, tanpa dependencies external

## Contributing

Kontribusi sangat diterima! Silakan buat pull request atau buka issue.
