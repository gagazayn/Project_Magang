# Statistik Semarang Kota

Platform dashboard statistik interaktif untuk menampilkan dan menganalisis data statistik Kota Semarang dengan antarmuka yang user-friendly dan API yang powerful.

## 📋 Daftar Isi

- [Fitur Utama](#-fitur-utama)
- [Teknologi](#-teknologi)
- [Persyaratan](#-persyaratan)
- [Instalasi](#-instalasi)
- [Konfigurasi](#-konfigurasi)
- [Struktur Project](#-struktur-project)
- [API Endpoints](#-api-endpoints)
- [Database](#-database)
- [Development](#-development)
- [Testing](#-testing)
- [Lisensi](#-lisensi)

## ✨ Fitur Utama

- **Dashboard Interaktif**: Visualisasi data statistik real-time dengan interface modern
- **Server-Side DataTables**: Menampilkan data besar dengan pagination dan filtering yang efisien
- **API REST**: Endpoints komprehensif untuk integrasi dengan aplikasi lain
- **Advanced Filtering**: Filter berdasarkan kelompok, dinas, tahun, dan search global
- **Chart & Visualization**: Visualisasi data dalam bentuk chart untuk analisis yang lebih baik
- **Export Data**: Export data statistik dalam format yang dibutuhkan
- **Search Functionality**: Pencarian cepat dan akurat di seluruh data
- **Metadata Management**: Manajemen metadata elemen data dengan berbagai atribut

## 🛠️ Teknologi

- **Backend**: Laravel 13.8
- **PHP**: ^8.3
- **Database**: MySQL/PostgreSQL
- **Frontend**: Blade Templates, Vanilla JS, CSS3
- **Build Tool**: Vite
- **Testing**: PHPUnit

## 📦 Persyaratan

- PHP >= 8.3
- Composer
- Node.js & npm
- MySQL/MariaDB (atau database lain yang didukung Laravel)

## 🚀 Instalasi

### 1. Clone Repository
```bash
cd statistik-semarangkota
```

### 2. Install Dependencies
```bash
composer install
npm install
```

### 3. Setup Environment
```bash
cp .env.example .env
php artisan key:generate
```

### 4. Database Setup
```bash
# Import dataset
mysql -u root statistik_semarang < dataset.sql

# Atau jalankan migrations
php artisan migrate
```

### 5. Build Assets
```bash
npm run build
# Untuk development dengan watch mode:
# npm run dev
```

### 6. Jalankan Development Server
```bash
php artisan serve
```

Akses aplikasi di: `http://localhost:8000`

### Setup Cepat
Atau gunakan script setup:
```bash
composer run setup
```

## ⚙️ Konfigurasi

### File .env
Konfigurasi database dan aplikasi di `.env`:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=statistik_semarang
DB_USERNAME=root
DB_PASSWORD=
```

### Database Config
File: [config/database.php](config/database.php)

## 📁 Struktur Project

```
statistik-semarangkota/
├── app/
│   ├── Http/
│   │   └── Controllers/
│   │       ├── Controller.php
│   │       └── StatistikController.php    # Main controller untuk API dan views
│   ├── Models/
│   │   ├── DataStatistik.php              # Model data statistik
│   │   ├── ElemenData.php                 # Model metadata elemen data
│   │   └── User.php
│   └── Providers/
├── database/
│   ├── migrations/                        # Database migrations
│   ├── seeders/
│   │   └── DatabaseSeeder.php
│   └── dataset.sql                        # Dataset awal
├── routes/
│   ├── web.php                            # Web routes
│   └── console.php
├── resources/
│   ├── views/
│   │   └── welcome.blade.php              # Dashboard view utama
│   ├── css/
│   └── js/
├── public/
│   ├── css/
│   │   └── dashboard.css
│   ├── js/
│   │   └── dashboard.js
│   └── images/
└── config/                                # Konfigurasi aplikasi
```

## 🔌 API Endpoints

### Utama
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/` | Halaman dashboard utama |

### API (prefix: `/api`)
| Method | Endpoint | Deskripsi | Query Parameters |
|--------|----------|-----------|------------------|
| GET | `/data` | Ambil data dengan server-side pagination | `kelompok`, `dinas`, `tahun`, `search_global`, `start`, `length`, `draw` |
| GET | `/summary` | Ringkasan statistik keseluruhan | - |
| GET | `/chart` | Data untuk visualisasi chart | `tahun`, `kelompok` |
| GET | `/metadata/{id}` | Detail metadata elemen data | - |
| GET | `/filters` | Opsi filter yang tersedia | - |
| GET | `/export` | Export data statistik | `format`, `kelompok`, `tahun` |
| GET | `/search` | Pencarian data | `query`, `type` |

### Contoh Request

**Get Data dengan Filter:**
```bash
curl "http://localhost:8000/api/data?kelompok=Kesehatan&dinas=Dinkes&tahun=2021"
```

**Get Summary:**
```bash
curl "http://localhost:8000/api/summary"
```

**Search Data:**
```bash
curl "http://localhost:8000/api/search?query=malaria"
```

**Export Data:**
```bash
curl "http://localhost:8000/api/export?format=csv&tahun=2021"
```

## 🗄️ Database

### Tabel Utama

#### data_2021
Tabel data statistik utama
- `id` - Primary key
- `elemen_data_id` - Foreign key ke tabel elemendata
- `tahun` - Tahun data
- `kecamatan_id` - ID kecamatan
- `laki_laki` - Data laki-laki (decimal)
- `perempuan` - Data perempuan (decimal)
- `total` - Total data (decimal)
- `timestamps` - created_at, updated_at

#### elemendata
Metadata elemen data statistik
- `id` - Primary key
- `elemen_data` - Nama elemen data
- `kelompok` - Kategori/kelompok
- `dinas` - Instansi pengelola
- `satuan` - Satuan pengukuran
- `header` - Header display
- `role` - JSON array roles yang dapat mengakses
- `referensi` - JSON array referensi
- `is_formula` - Boolean, apakah dihitung dari formula
- `is_tampil` - Boolean, tampilkan di dashboard
- `is_tampil_data` - Boolean, tampilkan data detail
- `pilah_gender` - Boolean, pisahkan gender
- `indikator_komposit` - Boolean, indikator komposit
- `dikecualikan` - Boolean, dikecualikan dari kalkulasi
- `tutup_elemendata` - Boolean, tutup elemen
- `timestamps` - created_at, updated_at

## 👨‍💻 Development

### Development Server dengan Live Reload
```bash
composer run dev
```

Ini akan menjalankan:
- PHP development server
- Queue listener
- Pail (logs viewer)
- Vite dev server dengan HMR

### Formatting & Linting
```bash
./vendor/bin/pint                    # Format code
php artisan test                     # Run tests
```

### Database Commands
```bash
php artisan migrate                  # Run migrations
php artisan migrate:rollback         # Rollback migrations
php artisan db:seed                  # Seed database
php artisan tinker                   # Interactive shell
```

## 🧪 Testing

### Run All Tests
```bash
composer run test
```

### Run Specific Tests
```bash
php artisan test tests/Feature/ExampleTest.php
php artisan test tests/Unit/
```

### Generate Test Coverage
```bash
php artisan test --coverage
```

## 📝 Models & Relationships

### DataStatistik
```php
// Relasi ke ElemenData
$dataStatistik->elemenData()  // Belongs To

// Scopes
$query->byTahun($tahun)       // Filter by tahun
$query->byKecamatan($id)      // Filter by kecamatan
```

### ElemenData
```php
// Relasi ke DataStatistik
$elemenData->dataStatistik()  // Has Many

// Scopes
$query->byKelompok($kelompok) // Filter by kelompok
$query->byDinas($dinas)       // Filter by dinas
```

## 🔐 Security

- Gunakan `.env` untuk environment-specific credentials
- Jangan commit `.env` file (sudah di .gitignore)
- Validate semua input dari user
- Gunakan Laravel's security features (CSRF, SQL injection protection)
- Regular security updates untuk dependencies

## 📄 Lisensi

Project ini dilisensikan di bawah [MIT License](LICENSE).
