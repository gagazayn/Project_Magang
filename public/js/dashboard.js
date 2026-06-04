/**
 * STATISTIK KOTA SEMARANG - Dashboard JS
 * Features: DataTables, ApexCharts, Command Palette, 
 * Side Sheet, Shareable URL, Export, Skeleton, SweetAlert2
 */

// ============ MOBILE FILTER TOGGLE ============
function toggleFilterBody() {
    const body = document.getElementById('filterBody');
    const btn = document.getElementById('filterToggleBtn');
    if (!body || !btn) return;
    const isOpen = body.classList.toggle('open');
    btn.classList.toggle('open', isOpen);
    btn.childNodes[0].textContent = isOpen ? 'Sembunyikan ' : 'Tampilkan ';
}

function updateFilterBadge() {
    const badge = document.getElementById('filterActiveBadge');
    if (!badge) return;
    const count = [currentFilters.kelompok, currentFilters.dinas, currentFilters.tahun]
        .filter(v => v && v !== '').length;
    badge.textContent = count;
    badge.classList.toggle('visible', count > 0);
}

// On desktop, filter-body uses display:contents via CSS — no class needed.
// On mobile, ensure it's closed by default (no class = hidden).
function ensureFilterBodyDesktop() {
    const body = document.getElementById('filterBody');
    const btn = document.getElementById('filterToggleBtn');
    if (!body) return;
    if (window.innerWidth > 768) {
        body.classList.remove('open');
        if (btn) btn.classList.remove('open');
    }
}

// ============ GLOBALS ============
let dataTable = null;
let chartBar = null;
let chartLine = null;
let drawerChart = null;
let currentFilters = { kelompok: '', dinas: '', tahun: '', search_global: '' };


// ============ STICKY FILTER OFFSET ============
function updateStickyFilterOffset() {
    const navbar = document.getElementById('mainNavbar');
    if (!navbar) return;
    document.documentElement.style.setProperty('--navbar-height', `${navbar.offsetHeight}px`);
}

// ============ INIT ============
document.addEventListener('DOMContentLoaded', () => {
    updateStickyFilterOffset();
    showSkeletons();
    loadFilters();
    readFiltersFromURL();
    loadSummary();
    loadCharts();
    initDataTable();
    initCommandPalette();
    initDrawer();

    ensureFilterBodyDesktop();
    window.addEventListener('resize', () => {
        updateStickyFilterOffset();
        ensureFilterBodyDesktop();
    });

    // Close custom dropdowns when clicking outside
    document.addEventListener('click', () => {
        document.querySelectorAll('.custom-select-wrapper.open').forEach(w => w.classList.remove('open'));
    });

    // Hide skeletons after initial load
    setTimeout(hideSkeletons, 800);
});

// ============ SKELETON SCREEN ============
function showSkeletons() {
    document.querySelectorAll('.skeleton-wrap').forEach(el => el.style.display = 'block');
    document.querySelectorAll('.content-wrap').forEach(el => el.style.display = 'none');
}

function hideSkeletons() {
    document.querySelectorAll('.skeleton-wrap').forEach(el => {
        el.style.display = 'none';
    });
    document.querySelectorAll('.content-wrap').forEach(el => {
        el.style.display = '';
        el.classList.add('animate-in');
    });
}

// ============ SHAREABLE FILTER URL ============
function readFiltersFromURL() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('kelompok')) {
        currentFilters.kelompok = params.get('kelompok');
        const sel = document.getElementById('filterKelompok');
        if (sel) { sel.value = currentFilters.kelompok; syncCustomDropdown('filterKelompok'); }
    }
    if (params.get('dinas')) {
        currentFilters.dinas = params.get('dinas');
        const sel = document.getElementById('filterDinas');
        if (sel) { sel.value = currentFilters.dinas; syncCustomDropdown('filterDinas'); }
    }
    if (params.get('tahun')) {
        currentFilters.tahun = params.get('tahun');
        const sel = document.getElementById('filterTahun');
        if (sel) { sel.value = currentFilters.tahun; syncCustomDropdown('filterTahun'); }
    }
}

function updateURL() {
    const params = new URLSearchParams();
    if (currentFilters.kelompok) params.set('kelompok', currentFilters.kelompok);
    if (currentFilters.dinas) params.set('dinas', currentFilters.dinas);
    if (currentFilters.tahun) params.set('tahun', currentFilters.tahun);
    const newUrl = params.toString() ? `${window.location.pathname}?${params}` : window.location.pathname;
    window.history.replaceState({}, '', newUrl);
}

function shareURL() {
    updateURL();
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
        Swal.fire({
            icon: 'success',
            title: 'URL Disalin!',
            text: 'Link filter sudah disalin ke clipboard. Bagikan ke siapapun!',
            background: '#ffffff',
            color: '#1e1e1e',
            confirmButtonColor: '#d63031',
            timer: 2500,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
        });
    });
}

// ============ FILTERS ============
function loadFilters() {
    fetch('/api/filters')
        .then(r => r.json())
        .then(data => {
            populateSelect('filterKelompok', data.kelompok, 'Semua Kelompok');
            populateSelect('filterDinas', data.dinas, 'Semua Dinas');
            populateSelect('filterTahun', data.tahun, 'Semua Tahun');

            // Re-apply URL filters after options loaded
            setTimeout(() => {
                readFiltersFromURL();
                applyFilters(false);
            }, 100);
        });
}

function populateSelect(id, items, placeholder) {
    const sel = document.getElementById(id);
    if (!sel) return;
    // Update native select (for value tracking)
    sel.innerHTML = `<option value="">${placeholder}</option>`;
    items.forEach(item => {
        sel.innerHTML += `<option value="${item}">${item}</option>`;
    });
    const key = id.replace('filter', '').toLowerCase();
    if (currentFilters[key]) sel.value = currentFilters[key];

    // Build custom dropdown
    buildCustomDropdown(id, placeholder);
}

function buildCustomDropdown(selectId, placeholder) {
    const sel = document.getElementById(selectId);
    if (!sel) return;

    // Remove existing wrapper if any
    const existing = document.getElementById('custom-' + selectId);
    if (existing) existing.remove();

    const wrapper = document.createElement('div');
    wrapper.className = 'custom-select-wrapper';
    wrapper.id = 'custom-' + selectId;

    const trigger = document.createElement('div');
    trigger.className = 'custom-select-trigger';
    trigger.innerHTML = `<span class="trigger-text">${sel.value ? sel.options[sel.selectedIndex].text : placeholder}</span><span class="trigger-arrow">&#9660;</span>`;

    const dropdown = document.createElement('div');
    dropdown.className = 'custom-select-dropdown';

    Array.from(sel.options).forEach(opt => {
        const item = document.createElement('div');
        item.className = 'custom-select-option' + (opt.value === sel.value ? ' selected' : '');
        item.textContent = opt.text;
        item.dataset.value = opt.value;
        item.addEventListener('click', () => {
            sel.value = opt.value;
            trigger.querySelector('.trigger-text').textContent = opt.text || placeholder;
            dropdown.querySelectorAll('.custom-select-option').forEach(o => o.classList.remove('selected'));
            item.classList.add('selected');
            wrapper.classList.remove('open');
            onFilterChange();
        });
        dropdown.appendChild(item);
    });

    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.custom-select-wrapper.open').forEach(w => {
            if (w !== wrapper) w.classList.remove('open');
        });
        wrapper.classList.toggle('open');
        // Fix: open upward if dropdown would overflow viewport bottom
        if (wrapper.classList.contains('open')) {
            const rect = wrapper.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            if (spaceBelow < 240) {
                dropdown.style.top = 'auto';
                dropdown.style.bottom = 'calc(100% + 4px)';
            } else {
                dropdown.style.top = '';
                dropdown.style.bottom = '';
            }
        }
    });

    wrapper.appendChild(trigger);
    wrapper.appendChild(dropdown);
    sel.parentNode.insertBefore(wrapper, sel);
}

function syncCustomDropdown(selectId) {
    const sel = document.getElementById(selectId);
    const wrapper = document.getElementById('custom-' + selectId);
    if (!sel || !wrapper) return;
    const placeholder = sel.options[0]?.text || '';
    const trigger = wrapper.querySelector('.trigger-text');
    if (trigger) trigger.textContent = sel.value ? sel.options[sel.selectedIndex].text : placeholder;
    wrapper.querySelectorAll('.custom-select-option').forEach(opt => {
        opt.classList.toggle('selected', opt.dataset.value === sel.value);
    });
}

function onFilterChange() {
    currentFilters.kelompok = document.getElementById('filterKelompok')?.value || '';
    currentFilters.dinas = document.getElementById('filterDinas')?.value || '';
    currentFilters.tahun = document.getElementById('filterTahun')?.value || '';
    updateFilterBadge();
    applyFilters(true);
}

function applyFilters(updateUrl = true) {
    if (updateUrl) updateURL();
    loadSummary();
    loadCharts();
    if (dataTable) dataTable.ajax.reload();
}

function resetFilters() {
    currentFilters = { kelompok: '', dinas: '', tahun: '', search_global: '' };
    ['filterKelompok', 'filterDinas', 'filterTahun'].forEach(id => {
        const sel = document.getElementById(id);
        if (sel) sel.value = '';
        syncCustomDropdown(id);
    });
    updateFilterBadge();
    applyFilters(true);
    Swal.fire({
        icon: 'info',
        title: 'Filter Direset',
        text: 'Semua filter telah dikembalikan ke default.',
        background: '#ffffff',
        color: '#1e1e1e',
        confirmButtonColor: '#d63031',
        timer: 1800,
        showConfirmButton: false,
        toast: true,
        position: 'top-end'
    });
}

// ============ SUMMARY CARDS ============
function loadSummary() {
    const params = new URLSearchParams(currentFilters).toString();
    fetch(`/api/summary?${params}`)
        .then(r => r.json())
        .then(data => {
            animateCounter('summaryIndikator', data.total_indikator);
            animateCounter('summaryDinas', data.total_dinas);
            animateCounter('summaryData', data.total_data);
            document.getElementById('summaryTahun').textContent =
                data.tahun_min && data.tahun_max
                    ? `${data.tahun_min} - ${data.tahun_max}`
                    : '-';
        })
        .catch(() => {
            document.getElementById('summaryIndikator').textContent = '-';
            document.getElementById('summaryDinas').textContent = '-';
            document.getElementById('summaryData').textContent = '-';
            document.getElementById('summaryTahun').textContent = '-';
        });
}

function animateCounter(id, target) {
    const el = document.getElementById(id);
    if (!el || isNaN(target)) { if(el) el.textContent = target || '-'; return; }
    const duration = 800;
    const start = parseInt(el.textContent.replace(/\D/g,'')) || 0;
    const diff = target - start;
    const startTime = performance.now();

    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(start + diff * ease).toLocaleString('id-ID');
        if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

// ============ CHARTS ============
function loadCharts() {
    const params = new URLSearchParams(currentFilters).toString();
    fetch(`/api/chart?${params}`)
        .then(r => r.json())
        .then(data => {
            renderBarChart(data.per_kelompok);
            renderLineChart(data.per_tahun);
        });
}

function renderBarChart(data) {
    const categories = data.map(d => {
        const name = d.kelompok || 'Lainnya';
        return name.length > 20 ? name.substring(0, 20) + '…' : name;
    });
    const values = data.map(d => d.total);
    const colors = ['#d63031','#e74c3c','#c0392b','#ff6b6b','#ff4757','#e84118','#eb3b5a','#fc5c65','#e15f41','#e66767','#ff7675','#b33939'];

    const options = {
        series: [{ name: 'Jumlah Data', data: values }],
        chart: { type: 'bar', height: 300, background: 'transparent', toolbar: { show: false }, fontFamily: 'Merriweather' },
        plotOptions: { bar: { borderRadius: 6, horizontal: true, barHeight: '65%', distributed: true } },
        colors: colors,
        dataLabels: { enabled: true, style: { fontSize: '11px', fontWeight: 600 }, formatter: v => v.toLocaleString('id-ID') },
        xaxis: { categories, labels: { style: { colors: '#555', fontSize: '11px' } } },
        yaxis: { labels: { style: { colors: '#555', fontSize: '11px' } } },
        grid: { borderColor: 'rgba(255,255,255,0.04)', strokeDashArray: 3 },
        tooltip: { theme: 'dark', style: { fontSize: '12px' } },
        legend: { show: false }
    };

    if (chartBar) chartBar.destroy();
    chartBar = new ApexCharts(document.getElementById('chartBar'), options);
    chartBar.render();
}

function renderLineChart(data) {
    const categories = data.map(d => d.tahun?.toString());
    const seriesData = data.map(d => d.total_data);
    const seriesIndikator = data.map(d => d.total_indikator);

    const options = {
        series: [
            { name: 'Total Data', data: seriesData },
            { name: 'Indikator Aktif', data: seriesIndikator }
        ],
        chart: { type: 'area', height: 300, background: 'transparent', toolbar: { show: false }, fontFamily: 'Merriweather' },
        colors: ['#d63031', '#ff6b6b'],
        fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05, stops: [0, 90, 100] } },
        stroke: { curve: 'smooth', width: 2.5 },
        xaxis: { categories, labels: { style: { colors: '#555', fontSize: '11px' } } },
        yaxis: { labels: { style: { colors: '#555', fontSize: '11px' }, formatter: v => v?.toLocaleString('id-ID') } },
        grid: { borderColor: 'rgba(255,255,255,0.04)', strokeDashArray: 3 },
        tooltip: { theme: 'dark', style: { fontSize: '12px' }, y: { formatter: v => v?.toLocaleString('id-ID') } },
        legend: { labels: { colors: '#555' }, fontSize: '12px' },
        markers: { size: 3, hover: { size: 6 } }
    };

    if (chartLine) chartLine.destroy();
    chartLine = new ApexCharts(document.getElementById('chartLine'), options);
    chartLine.render();
}

// ============ DATATABLE ============
function initDataTable() {
    dataTable = $('#dataTable').DataTable({
        processing: true,
        serverSide: true,
        ajax: {
            url: '/api/data',
            data: function(d) {
                d.kelompok = currentFilters.kelompok;
                d.dinas = currentFilters.dinas;
                d.tahun = currentFilters.tahun;
                d.search_global = currentFilters.search_global;
            }
        },
        columns: [
            { data: null, render: (d, t, r, m) => m.row + m.settings._iDisplayStart + 1, orderable: false, className: 'text-center', width: '40px' },
            { data: 'elemen_data', render: d => `<span style="font-weight:500">${d && d.length > 60 ? d.substring(0,60)+'…' : (d || '-')}</span>` },
            { data: 'kelompok', render: d => `<span class="badge-kelompok">${d || '-'}</span>` },
            { data: 'dinas', render: d => d && d.length > 30 ? d.substring(0,30)+'…' : (d || '-') },
            { data: 'tahun', className: 'text-center' },
            { data: 'total', render: d => d != null ? parseFloat(d).toLocaleString('id-ID') : '-', className: 'text-end fw-600' },
            { data: 'satuan', render: d => d ? `<span class="badge-satuan">${d}</span>` : '-' }
        ],
        pageLength: 15,
        lengthMenu: [10, 15, 25, 50],
        language: {
            processing: '<div class="skeleton" style="height:40px;width:200px;margin:0 auto;border-radius:8px;"></div>',
            emptyTable: renderEmptyState(),
            zeroRecords: renderEmptyState(),
            info: 'Menampilkan _START_ - _END_ dari _TOTAL_ data',
            infoEmpty: 'Tidak ada data',
            infoFiltered: '(difilter dari _MAX_ total data)',
            lengthMenu: 'Tampilkan _MENU_ data',
            search: '',
            paginate: { first: '«', last: '»', next: '›', previous: '‹' }
        },
        dom: '<"dataTables_top"lf>rt<"dataTables_bottom"ip>',
        order: [[4, 'desc']],
        initComplete: function() {
            // Inject search icon + placeholder into DataTables search input
            const filterInput = document.querySelector('.dataTables_filter input');
            if (filterInput) {
                filterInput.placeholder = 'Cari indikator, dinas, kelompok...';
                // Wrap input in relative container and inject icon
                const wrapper = document.createElement('div');
                wrapper.className = 'dt-search-wrapper';
                filterInput.parentNode.insertBefore(wrapper, filterInput);
                wrapper.appendChild(filterInput);
                const icon = document.createElement('i');
                icon.className = 'bi bi-search dt-search-icon';
                wrapper.insertBefore(icon, filterInput);
            }
        },
        drawCallback: function() {
            // Add click handler to rows
            $('#dataTable tbody tr').off('click').on('click', function() {
                const data = dataTable.row(this).data();
                if (data) openDrawer(data.elemen_data_id);
            });
        }
    });
}

function renderEmptyState() {
    return `<div class="empty-state">
        <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="100" cy="100" r="80" stroke="#1e293b" stroke-width="2" fill="rgba(59,130,246,0.03)"/>
            <path d="M70 90 Q100 60 130 90" stroke="#3b82f6" stroke-width="2.5" fill="none" stroke-linecap="round"/>
            <circle cx="80" cy="80" r="4" fill="#3b82f6" opacity="0.6"/>
            <circle cx="120" cy="80" r="4" fill="#06b6d4" opacity="0.6"/>
            <path d="M75 115 Q100 130 125 115" stroke="#64748b" stroke-width="2" fill="none" stroke-linecap="round"/>
            <rect x="60" y="140" width="80" height="6" rx="3" fill="#1e293b"/>
            <rect x="70" y="152" width="60" height="4" rx="2" fill="#1e293b"/>
        </svg>
        <h4>Data Tidak Ditemukan</h4>
        <p>Tidak ada data statistik yang cocok dengan filter yang dipilih. Coba ubah atau reset filter Anda.</p>
        <button class="btn-glass" onclick="resetFilters()"><i class="bi bi-arrow-counterclockwise"></i> Reset Filter</button>
    </div>`;
}

// ============ SIDE SHEET / DRAWER ============
function initDrawer() {
    document.getElementById('drawerOverlay')?.addEventListener('click', closeDrawer);
}

function openDrawer(elemenId) {
    document.getElementById('drawerOverlay')?.classList.add('active');
    document.getElementById('drawerPanel')?.classList.add('active');
    document.body.style.overflow = 'hidden';

    const body = document.getElementById('drawerBody');
    body.innerHTML = `
        <div class="skeleton skeleton-text w-75" style="height:20px;margin-bottom:1rem;"></div>
        <div class="skeleton skeleton-text w-100" style="height:14px;"></div>
        <div class="skeleton skeleton-text w-100" style="height:14px;"></div>
        <div class="skeleton skeleton-text w-50" style="height:14px;margin-bottom:1.5rem;"></div>
        <div class="skeleton skeleton-chart" style="margin-top:1rem;"></div>
    `;

    fetch(`/api/metadata/${elemenId}`)
        .then(r => r.json())
        .then(data => renderDrawerContent(data))
        .catch(() => {
            body.innerHTML = '<div class="empty-state"><h4>Gagal Memuat</h4><p>Metadata tidak dapat dimuat.</p></div>';
        });
}

function closeDrawer() {
    document.getElementById('drawerOverlay')?.classList.remove('active');
    document.getElementById('drawerPanel')?.classList.remove('active');
    document.body.style.overflow = '';
}

function renderDrawerContent(data) {
    const el = data.elemen;
    const history = data.data_history || [];
    const body = document.getElementById('drawerBody');

    body.innerHTML = `
        <div class="drawer-section">
            <div class="drawer-section-title"><i class="bi bi-info-circle"></i> Informasi Indikator</div>
            <div class="drawer-field"><div class="field-label">Nama Indikator</div><div class="field-value" style="font-weight:600;color:#3b82f6;">${el.elemen_data || '-'}</div></div>
            <div class="drawer-field"><div class="field-label">Kelompok</div><div class="field-value"><span class="badge-kelompok">${el.kelompok || '-'}</span></div></div>
            <div class="drawer-field"><div class="field-label">Urusan</div><div class="field-value">${el.urusan || '-'}</div></div>
            <div class="drawer-field"><div class="field-label">Dinas</div><div class="field-value">${el.dinas || '-'}</div></div>
            <div class="drawer-field"><div class="field-label">Header/Kategori</div><div class="field-value">${el.header || '-'}</div></div>
            <div class="drawer-field"><div class="field-label">Satuan</div><div class="field-value"><span class="badge-satuan">${el.satuan || '-'}</span></div></div>
        </div>
        <div class="drawer-section">
            <div class="drawer-section-title"><i class="bi bi-book"></i> Metadata & Sumber Data</div>
            <div class="drawer-field"><div class="field-label">Definisi</div><div class="field-value">${el.definisi || '<em style="color:#64748b">Tidak tersedia</em>'}</div></div>
            <div class="drawer-field"><div class="field-label">Konsep</div><div class="field-value">${el.konsep || '<em style="color:#64748b">Tidak tersedia</em>'}</div></div>
            <div class="drawer-field"><div class="field-label">Interpretasi</div><div class="field-value">${el.interpretasi || '<em style="color:#64748b">Tidak tersedia</em>'}</div></div>
            <div class="drawer-field"><div class="field-label">Periodesasi Data</div><div class="field-value">${el.periodesasi_data || '-'}</div></div>
            <div class="drawer-field"><div class="field-label">Referensi Waktu</div><div class="field-value">${el.referensi_waktu || '-'}</div></div>
            <div class="drawer-field"><div class="field-label">Tipe Data</div><div class="field-value">${el.tipe_data || '-'}</div></div>
            <div class="drawer-field"><div class="field-label">Metode Pengumpulan</div><div class="field-value">${el.metode_pengumpulan || '<em style="color:#64748b">Tidak tersedia</em>'}</div></div>
            <div class="drawer-field"><div class="field-label">Referensi Pemilihan</div><div class="field-value">${el.referensi_pemilihan || '<em style="color:#64748b">Tidak tersedia</em>'}</div></div>
        </div>
        ${history.length > 0 ? `
        <div class="drawer-section">
            <div class="drawer-section-title"><i class="bi bi-graph-up"></i> Trend Data</div>
            <div class="drawer-chart-area"><div id="drawerChartArea"></div></div>
        </div>` : ''}
    `;

    if (history.length > 0) renderDrawerChart(history);
}

function renderDrawerChart(history) {
    const years = history.map(h => h.tahun?.toString());
    const totals = history.map(h => parseFloat(h.total) || 0);
    const males = history.map(h => parseFloat(h.laki_laki) || 0);
    const females = history.map(h => parseFloat(h.perempuan) || 0);

    const hasGender = males.some(v => v > 0) || females.some(v => v > 0);
    const series = [{ name: 'Total', data: totals }];
    if (hasGender) {
        series.push({ name: 'Laki-Laki', data: males });
        series.push({ name: 'Perempuan', data: females });
    }

    const options = {
        series,
        chart: { type: 'line', height: 220, background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter' },
        colors: ['#d63031', '#ff6b6b', '#e74c3c'],
        stroke: { curve: 'smooth', width: 2.5 },
        xaxis: { categories: years, labels: { style: { colors: '#555', fontSize: '10px' } } },
        yaxis: { labels: { style: { colors: '#555', fontSize: '10px' }, formatter: v => v?.toLocaleString('id-ID') } },
        grid: { borderColor: 'rgba(255,255,255,0.04)' },
        tooltip: { theme: 'dark' },
        legend: { labels: { colors: '#555' }, fontSize: '11px' },
        markers: { size: 3 }
    };

    if (drawerChart) drawerChart.destroy();
    drawerChart = new ApexCharts(document.getElementById('drawerChartArea'), options);
    drawerChart.render();
}

// ============ COMMAND PALETTE ============
function initCommandPalette() {
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            toggleCommandPalette();
        }
        if (e.key === 'Escape') {
            closeCommandPalette();
            closeDrawer();
        }
    });

    document.getElementById('cmdOverlay')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeCommandPalette();
    });

    const input = document.getElementById('cmdInput');
    let debounce;
    input?.addEventListener('input', () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => searchCommand(input.value), 300);
    });
}

function toggleCommandPalette() {
    const overlay = document.getElementById('cmdOverlay');
    overlay.classList.toggle('active');
    if (overlay.classList.contains('active')) {
        document.getElementById('cmdInput').value = '';
        document.getElementById('cmdInput').focus();
        document.getElementById('cmdResults').innerHTML = '<div class="cmd-empty"><i class="bi bi-search" style="font-size:1.5rem;display:block;margin-bottom:0.5rem;"></i>Ketik untuk mencari indikator statistik...</div>';
    }
}

function closeCommandPalette() {
    document.getElementById('cmdOverlay')?.classList.remove('active');
}

function searchCommand(query) {
    const results = document.getElementById('cmdResults');
    if (!query || query.length < 2) {
        results.innerHTML = '<div class="cmd-empty"><i class="bi bi-search" style="font-size:1.5rem;display:block;margin-bottom:0.5rem;"></i>Ketik minimal 2 karakter untuk mencari...</div>';
        return;
    }

    results.innerHTML = '<div class="cmd-empty"><div class="skeleton skeleton-text w-75" style="margin:0 auto;"></div></div>';

    fetch(`/api/search?q=${encodeURIComponent(query)}`)
        .then(r => r.json())
        .then(data => {
            if (!data.length) {
                results.innerHTML = '<div class="cmd-empty"><i class="bi bi-emoji-frown" style="font-size:1.5rem;display:block;margin-bottom:0.5rem;"></i>Tidak ada indikator yang cocok</div>';
                return;
            }
            results.innerHTML = data.map(item => `
                <div class="cmd-result-item" onclick="onCommandSelect(${item.id})">
                    <span class="result-title">${highlightText(item.elemen_data, query)}</span>
                    <span class="result-meta"><i class="bi bi-tag"></i> ${item.kelompok || '-'} · <i class="bi bi-building"></i> ${item.dinas || '-'} ${item.satuan ? '· ' + item.satuan : ''}</span>
                </div>
            `).join('');
        });
}

function highlightText(text, query) {
    if (!text || !query) return text || '';
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(regex, '<mark style="background:rgba(59,130,246,0.3);color:#93c5fd;border-radius:2px;padding:0 2px;">$1</mark>');
}

function onCommandSelect(id) {
    closeCommandPalette();
    openDrawer(id);
}

// ============ EXPORT ============
function exportData() {
    Swal.fire({
        title: 'Export Data Statistik',
        html: `<p style="color:#94a3b8;font-size:0.85rem;">Data akan diexport sesuai filter yang aktif saat ini dalam format CSV.</p>`,
        icon: 'question',
        background: '#ffffff',
        color: '#1e1e1e',
        showCancelButton: true,
        confirmButtonColor: '#d63031',
        cancelButtonColor: '#888888',
        confirmButtonText: '<i class="bi bi-download"></i> Export CSV',
        cancelButtonText: 'Batal'
    }).then((result) => {
        if (result.isConfirmed) {
            const params = new URLSearchParams(currentFilters).toString();
            const link = document.createElement('a');
            link.href = `/api/export?${params}`;
            link.click();

            Swal.fire({
                icon: 'success',
                title: 'Download Dimulai!',
                text: 'File CSV sedang diunduh...',
                background: '#111638',
                color: '#f1f5f9',
                confirmButtonColor: '#3b82f6',
                timer: 2000,
                showConfirmButton: false,
                toast: true,
                position: 'top-end'
            });
        }
    });
}

// ============ KEYBOARD ESC for Drawer ============
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeDrawer();
    }
});