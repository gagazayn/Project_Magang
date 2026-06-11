<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Portal Informasi Statistik Kota Semarang - Data statistik sektoral dari berbagai Organisasi Perangkat Daerah (OPD) Kota Semarang">
    <meta name="keywords" content="statistik, semarang, data, indikator, dashboard, kota semarang">
    <title>Statistik Kota Semarang — Portal Data Sektoral</title>

    <!-- Bootstrap Icons -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    <!-- DataTables CSS -->
    <link rel="stylesheet" href="https://cdn.datatables.net/1.13.7/css/jquery.dataTables.min.css">
    <!-- SweetAlert2 CSS -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/sweetalert2@11/dist/sweetalert2.min.css">
    <!-- Leaflet CSS -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
    <!-- Custom CSS -->
    <link rel="stylesheet" href="/css/dashboard.css">
</head>
<body>

<!-- ============ NAVBAR ============ -->
<nav class="navbar" id="mainNavbar">
    <a href="/" class="navbar-brand">
        <div class="logo-icon"><img src="/images/logo.png" alt="Logo Kota Semarang"></div>
        <div>
            <h1>Statistik Kota Semarang</h1>
            <small>Portal Data Sektoral OPD</small>
        </div>
    </a>
    <div class="navbar-actions">
        <button class="btn-glass" onclick="toggleCommandPalette()" title="Command Palette (Ctrl+K)">
            <i class="bi bi-search"></i> <span class="btn-label">Cari Indikator <kbd>Ctrl+K</kbd></span>
        </button>
        <button class="btn-glass" onclick="shareURL()" title="Bagikan URL Filter">
            <i class="bi bi-share"></i> <span class="btn-label">Share</span>
        </button>
        <button class="btn-accent" onclick="exportData()" title="Export Data CSV">
            <i class="bi bi-download"></i> <span class="btn-label">Export</span>
        </button>
    </div>
</nav>

<!-- ============ STICKY FILTER BAR ============ -->
<div class="sticky-filter-wrapper" id="stickyFilterWrapper">
    <!-- STICKY FILTER BAR -->
    <div class="filter-bar" id="filterBar">
        <!-- Toggle row (visible on mobile) -->
        <div class="filter-toggle-row">
            <span class="filter-label"><i class="bi bi-funnel"></i> Filter <span class="filter-active-badge" id="filterActiveBadge">0</span></span>
            <button class="filter-toggle-btn" id="filterToggleBtn" onclick="toggleFilterBody()">
                Tampilkan <span class="toggle-arrow">&#9660;</span>
            </button>
        </div>
        <!-- Filter body: collapsible on mobile, always visible on desktop -->
        <div class="filter-body" id="filterBody">
            <select class="filter-select" id="filterKelompok" onchange="onFilterChange()">
                <option value="">Semua Kelompok</option>
            </select>
            <select class="filter-select" id="filterDinas" onchange="onFilterChange()">
                <option value="">Semua Dinas</option>
            </select>
            <select class="filter-select" id="filterTahun" onchange="onFilterChange()">
                <option value="">Semua Tahun</option>
            </select>
            <div class="filter-actions">
                <button class="btn-glass" onclick="resetFilters()" title="Reset Semua Filter">
                    <i class="bi bi-arrow-counterclockwise"></i> Reset
                </button>
                <button class="btn-glass" onclick="shareURL()" title="Copy URL Filter">
                    <i class="bi bi-link-45deg"></i> Copy Link
                </button>
            </div>
        </div>
    </div>
</div>


<!-- ============ HERO BANNER ============ -->
<section class="hero-banner">
    <img src="/images/bg.jpeg" alt="Kota Semarang">
    <div class="hero-banner-content">
        <h2>Portal Informasi Statistik Kota Semarang</h2>
        <p>Data sektoral dari berbagai Organisasi Perangkat Daerah (OPD) Kota Semarang</p>
    </div>
</section>

<!-- ============ MAIN CONTAINER ============ -->
<main class="main-container">


    <!-- SKELETON: SUMMARY CARDS -->
    <div class="skeleton-wrap">
        <div class="summary-grid">
            <div class="summary-card"><div class="skeleton skeleton-card"></div></div>
            <div class="summary-card"><div class="skeleton skeleton-card"></div></div>
            <div class="summary-card"><div class="skeleton skeleton-card"></div></div>
            <div class="summary-card"><div class="skeleton skeleton-card"></div></div>
            <div class="summary-card"><div class="skeleton skeleton-card"></div></div>
        </div>
    </div>

    <!-- CONTENT: SUMMARY CARDS -->
    <div class="content-wrap" style="display:none;">
        <div class="summary-grid">
            <div class="summary-card animate-in delay-1">
                <div class="card-icon"><i class="bi bi-clipboard-data"></i></div>
                <div class="card-value" id="summaryIndikator">—</div>
                <div class="card-label">Total Indikator</div>
            </div>
            <div class="summary-card animate-in delay-2">
                <div class="card-icon"><i class="bi bi-building"></i></div>
                <div class="card-value" id="summaryDinas">—</div>
                <div class="card-label">Dinas / OPD</div>
            </div>
            <div class="summary-card animate-in delay-3">
                <div class="card-icon"><i class="bi bi-database"></i></div>
                <div class="card-value" id="summaryData">—</div>
                <div class="card-label">Total Data Tersedia</div>
            </div>
            <div class="summary-card animate-in delay-4">
                <div class="card-icon"><i class="bi bi-calendar-range"></i></div>
                <div class="card-value" id="summaryTahun">—</div>
                <div class="card-label">Rentang Tahun</div>
            </div>
            <div class="summary-card animate-in delay-5">
                <div class="card-icon"><i class="bi bi-star-fill"></i></div>
                <div class="card-value" id="summarySkor">—</div>
                <div class="card-label">Rata-rata Skor</div>
            </div>
        </div>
    </div>

    <!-- SKELETON: MAP -->
    <div class="skeleton-wrap" id="skeletonMap">
        <div class="chart-card" style="margin-bottom: 1.5rem;">
            <div class="skeleton skeleton-text w-50" style="height:20px;margin-bottom:1rem;"></div>
            <div class="skeleton skeleton-chart" style="height:400px;"></div>
        </div>
    </div>

    <!-- CONTENT: PETA UTAMA -->
    <div class="content-wrap" style="display:none;" id="mainMapWrapper">
        <div class="chart-card animate-in delay-1-5" style="margin-bottom: 1.5rem; position: relative;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h3 style="margin: 0;"><i class="bi bi-map"></i> Peta Administrasi Kota Semarang</h3>
                <button id="btnResetMap" class="btn-glass" style="display:none; font-size: 0.8rem; padding: 0.4rem 0.8rem;" onclick="resetMainMap()"><i class="bi bi-arrow-left-circle"></i> Kembali ke Semua Kecamatan</button>
            </div>
            <div id="mainDashboardMap" style="height: 450px; border-radius: 12px; border: 1px solid var(--border-glass); position: relative; z-index: 1;"></div>
            <div class="map-legend" id="mainMapLegend" style="margin-top: 0.8rem; font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5;">
                <div style="display: flex; align-items: center; gap: 0.6rem; font-family: 'Merriweather', serif; font-size: 0.85rem;" id="legendKecamatan">
                    <span style="display: inline-block; width: 24px; height: 12px; border: 2px solid #d63031; background: rgba(214, 48, 49, 0.1); border-radius: 3px;"></span>
                    <span>Batas Kecamatan (Klik untuk memunculkan Kelurahan)</span>
                </div>
            </div>
        </div>
    </div>

    <!-- SKELETON: CHARTS -->
    <div class="skeleton-wrap">
        <div class="charts-grid">
            <div class="chart-card"><div class="skeleton skeleton-chart"></div></div>
            <div class="chart-card"><div class="skeleton skeleton-chart"></div></div>
            <div class="chart-card"><div class="skeleton skeleton-chart"></div></div>
        </div>
    </div>

    <!-- CONTENT: CHARTS -->
    <div class="content-wrap" style="display:none;">
        <div class="charts-grid">
            <div class="chart-card animate-in delay-2">
                <h3><i class="bi bi-bar-chart"></i> Distribusi Data per Kelompok</h3>
                <div id="chartBar"></div>
            </div>
            <div class="chart-card animate-in delay-2-5">
                <h3><i class="bi bi-bar-chart-steps"></i> Distribusi Skor Kelengkapan</h3>
                <div id="chartScoring"></div>
            </div>
            <div class="chart-card animate-in delay-3">
                <h3><i class="bi bi-bar-chart-fill"></i> Trend Data per Tahun</h3>
                <div id="chartLine"></div>
            </div>
        </div>
    </div>

    <!-- SKELETON: TABLE -->
    <div class="skeleton-wrap">
        <div class="table-card">
            <div class="skeleton skeleton-text w-50" style="height:20px;margin-bottom:1rem;"></div>
            <div class="skeleton skeleton-text w-100" style="height:14px;"></div>
            <div class="skeleton skeleton-text w-100" style="height:14px;"></div>
            <div class="skeleton skeleton-text w-100" style="height:14px;"></div>
            <div class="skeleton skeleton-text w-75" style="height:14px;"></div>
            <div class="skeleton skeleton-text w-100" style="height:14px;"></div>
            <div class="skeleton skeleton-text w-100" style="height:14px;"></div>
        </div>
    </div>

    <!-- CONTENT: DATA TABLE -->
    <div class="content-wrap" style="display:none;">
        <div class="table-card animate-in delay-4">
            <div class="table-header">
                <h3><i class="bi bi-table"></i> Data Statistik Sektoral</h3>
                <div style="display:flex;gap:0.5rem;">
                    <button class="btn-glass" onclick="exportData()"><i class="bi bi-file-earmark-spreadsheet"></i> Export CSV</button>
                </div>
            </div>
            <div style="overflow-x:auto;">
                <table id="dataTable" class="display" style="width:100%">
                    <thead>
                        <tr>
                            <th>No</th>
                            <th>Indikator / Elemen Data</th>
                            <th>Kelompok</th>
                            <th>Dinas</th>
                            <th>Tahun</th>
                            <th>Nilai</th>
                            <th>Skor Kelengkapan</th>
                            <th>Satuan</th>
                        </tr>
                    </thead>
                    <tbody></tbody>
                </table>
            </div>
        </div>
    </div>

</main>

<!-- ============ SIDE SHEET / DRAWER PANEL ============ -->
<div class="drawer-overlay" id="drawerOverlay"></div>
<div class="drawer-panel" id="drawerPanel">
    <div class="drawer-header">
        <h3><i class="bi bi-info-circle"></i> Detail & Metadata</h3>
        <button class="drawer-close" onclick="closeDrawer()"><i class="bi bi-x-lg"></i></button>
    </div>
    <div class="drawer-body" id="drawerBody">
        <div class="empty-state">
            <p style="color:var(--text-muted);">Pilih data dari tabel untuk melihat detail metadata.</p>
        </div>
    </div>
</div>

<!-- ============ COMMAND PALETTE ============ -->
<div class="cmd-overlay" id="cmdOverlay">
    <div class="cmd-palette">
        <div class="cmd-input-wrap">
            <i class="bi bi-search"></i>
            <input type="text" class="cmd-input" id="cmdInput" placeholder="Cari indikator statistik..." autocomplete="off">
            <kbd>ESC</kbd>
        </div>
        <div class="cmd-results" id="cmdResults">
            <div class="cmd-empty">
                <i class="bi bi-search" style="font-size:1.5rem;display:block;margin-bottom:0.5rem;"></i>
                Ketik untuk mencari indikator statistik...
            </div>
        </div>
        <div class="cmd-footer">
            <span><kbd>↑↓</kbd> Navigasi</span>
            <span><kbd>Enter</kbd> Pilih</span>
            <span><kbd>Esc</kbd> Tutup</span>
        </div>
    </div>
</div>

<!-- ============ FOOTER ============ -->
<footer class="footer">
    <p><i class="bi bi-bar-chart-line"></i> Statistik Kota Semarang &copy; {{ date('Y') }} — Portal Data Sektoral Organisasi Perangkat Daerah</p>
    <p style="margin-top:0.3rem;">Sumber Data: OPD Kota Semarang | Powered by <a href="#">Laravel</a></p>
</footer>

<!-- ============ SCRIPTS ============ -->
<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
<script src="https://cdn.datatables.net/1.13.7/js/jquery.dataTables.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/apexcharts"></script>
<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
<!-- Leaflet JS -->
<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<!-- Turf JS -->
<script src="https://cdn.jsdelivr.net/npm/@turf/turf@6.5.0/turf.min.js"></script>
<script src="/js/dashboard.js"></script>
</body>
</html>