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
let leafletMap = null;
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
    initMainMap();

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
            animateCounter('summarySkor', data.rata_rata_skor, '%');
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
            document.getElementById('summarySkor').textContent = '-';
        });
}

function animateCounter(id, target, suffix = '') {
    const el = document.getElementById(id);
    if (!el || isNaN(target)) { if(el) el.textContent = target || '-'; return; }
    const duration = 800;
    const start = parseFloat(el.textContent.replace(/[^\d.]/g,'')) || 0;
    const diff = target - start;
    const startTime = performance.now();

    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        const currentVal = start + diff * ease;
        const formatted = (target % 1 === 0) 
            ? Math.round(currentVal).toLocaleString('id-ID')
            : currentVal.toFixed(1).replace('.', ',');
        el.textContent = formatted + suffix;
        if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

// ============ CHARTS ============
let chartScoring = null;

function loadCharts() {
    const params = new URLSearchParams(currentFilters).toString();
    fetch(`/api/chart?${params}`)
        .then(r => r.json())
        .then(data => {
            renderBarChart(data.per_kelompok);
            renderLineChart(data.per_tahun);
        });

    fetch(`/api/scoring-summary?${params}`)
        .then(r => r.json())
        .then(data => {
            renderScoringChart(data.distribution);
        });
}

function renderScoringChart(distribution) {
    if (!distribution) return;

    const categories = ['Sangat Baik (>= 75)', 'Baik (>= 50)', 'Cukup (>= 25)', 'Kurang (< 25)'];
    const values = [
        distribution.excellent || 0,
        distribution.good || 0,
        distribution.fair || 0,
        distribution.poor || 0
    ];
    const colors = ['#2ed573', '#1e90ff', '#ffa502', '#ff4757'];

    const options = {
        series: [{
            name: 'Jumlah Indikator',
            data: values
        }],
        chart: {
            type: 'bar',
            height: 280,
            background: 'transparent',
            toolbar: { show: false },
            fontFamily: 'Merriweather'
        },
        colors: colors,
        plotOptions: {
            bar: {
                borderRadius: 6,
                horizontal: true,
                barHeight: '55%',
                distributed: true
            }
        },
        dataLabels: {
            enabled: true,
            style: { fontSize: '11px', fontWeight: 600 },
            formatter: v => v.toLocaleString('id-ID')
        },
        xaxis: {
            categories: categories,
            labels: { style: { colors: '#555', fontSize: '11px' } }
        },
        yaxis: {
            labels: { style: { colors: '#555', fontSize: '11px' } }
        },
        grid: {
            borderColor: 'rgba(255,255,255,0.04)',
            strokeDashArray: 3
        },
        tooltip: {
            theme: 'dark',
            style: { fontSize: '12px' },
            y: {
                formatter: v => `${v} Indikator`
            }
        },
        legend: { show: false }
    };

    if (chartScoring) chartScoring.destroy();
    chartScoring = new ApexCharts(document.getElementById('chartScoring'), options);
    chartScoring.render();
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
    const categories = data.map(d => String(d.tahun || ''));
    const seriesData = data.map(d => Number(d.total_data) || 0);
    const seriesIndikator = data.map(d => Number(d.total_indikator) || 0);

    const options = {
        series: [
            { name: 'Total Data', data: seriesData },
            { name: 'Indikator Aktif', data: seriesIndikator }
        ],
        chart: { type: 'bar', height: 300, background: 'transparent', toolbar: { show: false }, fontFamily: 'Merriweather' },
        colors: ['#d63031', '#ff6b6b'],
        plotOptions: { bar: { borderRadius: 4, columnWidth: '60%' } },
        dataLabels: { enabled: false },
        xaxis: { categories: categories, type: 'category', labels: { style: { colors: '#555', fontSize: '11px' }, rotate: -45, rotateAlways: categories.length > 15 } },
        yaxis: { labels: { style: { colors: '#555', fontSize: '11px' }, formatter: v => v != null ? Number(v).toLocaleString('id-ID') : '' } },
        grid: { borderColor: 'rgba(255,255,255,0.04)', strokeDashArray: 3 },
        tooltip: { theme: 'dark', style: { fontSize: '12px' }, y: { formatter: v => v != null ? Number(v).toLocaleString('id-ID') : '' } },
        legend: { labels: { colors: '#555' }, fontSize: '12px' }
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
            { 
                data: 'score', 
                className: 'text-center', 
                width: '130px',
                orderable: false,
                render: d => {
                    const score = d != null ? parseFloat(d) : 0;
                    let colorClass = 'score-poor';
                    if (score >= 75) colorClass = 'score-excellent';
                    else if (score >= 50) colorClass = 'score-good';
                    else if (score >= 25) colorClass = 'score-fair';
                    
                    return `
                        <div class="table-score-wrapper">
                            <div class="progress-bar-bg">
                                <div class="progress-bar-fill ${colorClass}" style="width: ${score}%"></div>
                            </div>
                            <span class="score-text fw-600">${score}%</span>
                        </div>
                    `;
                } 
            },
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
    const scoring = data.scoring || {};
    const body = document.getElementById('drawerBody');

    // Generate Metadata Checklist HTML
    const metaDetails = scoring.metadata?.details || [];
    const metaScore = scoring.metadata_score || 0;
    const metaFilled = scoring.metadata?.filled || 0;
    const metaTotal = scoring.metadata?.total || 0;
    
    let metaChecklistHTML = '';
    metaDetails.forEach(item => {
        const icon = item.filled 
            ? '<i class="bi bi-check-circle-fill text-success"></i>' 
            : '<i class="bi bi-exclamation-circle text-danger"></i>';
        const classFilled = item.filled ? 'filled' : 'empty';
        metaChecklistHTML += `
            <div class="checklist-item ${classFilled}">
                <span class="checklist-icon">${icon}</span>
                <span class="checklist-label">${item.label}</span>
            </div>
        `;
    });

    // Generate Data 2021 Checklist HTML
    const dataDetails = scoring.data?.details || [];
    const dataScore = scoring.data_score || 0;
    const dataFilled = scoring.data?.filled || 0;
    const dataTotal = scoring.data?.total || 0;
    const hasData = scoring.data?.has_data;

    let dataChecklistHTML = '';
    if (!hasData) {
        dataChecklistHTML = `
            <div class="empty-state-small">
                <i class="bi bi-database-exclamation text-danger" style="font-size:1.8rem;display:block;margin-bottom:0.4rem;"></i>
                <p style="font-size:0.75rem;color:var(--text-muted);">Tidak ada data tahun 2021 untuk elemen data ini.</p>
            </div>
        `;
    } else {
        dataDetails.forEach(item => {
            const icon = item.filled 
                ? '<i class="bi bi-check-circle-fill text-success"></i>' 
                : '<i class="bi bi-exclamation-circle text-danger"></i>';
            const classFilled = item.filled ? 'filled' : 'empty';
            const fillText = `${item.filled_count}/${item.total_records} baris`;
            dataChecklistHTML += `
                <div class="checklist-item ${classFilled}">
                    <span class="checklist-icon">${icon}</span>
                    <span class="checklist-label">${item.label} <span class="checklist-count">(${fillText})</span></span>
                </div>
            `;
        });
    }

    const totalScore = scoring.total_score || 0;
    let scoreColorClass = 'badge-poor';
    if (totalScore >= 75) scoreColorClass = 'badge-excellent';
    else if (totalScore >= 50) scoreColorClass = 'badge-good';
    else if (totalScore >= 25) scoreColorClass = 'badge-fair';

    body.innerHTML = `
        <!-- UNIFIED SCORECARD -->
        <div class="scorecard-wrapper">
            <div class="scorecard-header">
                <div class="score-ring-container">
                    <div class="score-ring-val ${scoreColorClass}">${totalScore}%</div>
                    <div class="score-ring-label">Skor Kelengkapan</div>
                </div>
                <div class="score-breakdown">
                    <div class="breakdown-item">
                        <div class="breakdown-label">Metadata (50%)</div>
                        <div class="breakdown-val">${metaScore}%</div>
                        <div class="breakdown-bar-bg"><div class="breakdown-bar-fill bg-info" style="width: ${metaScore}%"></div></div>
                    </div>
                    <div class="breakdown-item">
                        <div class="breakdown-label">Data 2021 (50%)</div>
                        <div class="breakdown-val">${dataScore}%</div>
                        <div class="breakdown-bar-bg"><div class="breakdown-bar-fill bg-success" style="width: ${dataScore}%"></div></div>
                    </div>
                </div>
            </div>
        </div>

        <!-- DETAILS TAB / ACCORDIONS -->
        <div class="drawer-tabs">
            <button class="tab-btn active" onclick="switchDrawerTab('info')"><i class="bi bi-info-circle"></i> Info</button>
            <button class="tab-btn" onclick="switchDrawerTab('checklist')"><i class="bi bi-clipboard-check"></i> Checklist (${metaFilled + (hasData ? dataFilled : 0)}/${metaTotal + (hasData ? dataTotal : 0)})</button>
            ${history.length > 0 ? `<button class="tab-btn" onclick="switchDrawerTab('trend')"><i class="bi bi-graph-up"></i> Trend</button>` : ''}
        </div>

        <!-- TAB CONTENT: INFO -->
        <div class="tab-content active" id="tab-info">
            <div class="drawer-section">
                <div class="drawer-section-title"><i class="bi bi-info-circle"></i> Informasi Indikator</div>
                <div class="drawer-field"><div class="field-label">Nama Indikator</div><div class="field-value" style="font-weight:600;color:#d63031;">${el.elemen_data || '-'}</div></div>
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
        </div>

        <!-- TAB CONTENT: CHECKLIST -->
        <div class="tab-content" id="tab-checklist">
            <div class="drawer-section">
                <div class="drawer-section-title-flex" onclick="toggleChecklistSection('meta-checklist-section')">
                    <span><i class="bi bi-book"></i> Mandatori Metadata (${metaFilled}/${metaTotal})</span>
                    <i class="bi bi-chevron-down section-arrow" id="arrow-meta"></i>
                </div>
                <div class="checklist-grid" id="meta-checklist-section">
                    ${metaChecklistHTML}
                </div>
            </div>
            <div class="drawer-section" style="margin-top:1.5rem;">
                <div class="drawer-section-title-flex" onclick="toggleChecklistSection('data-checklist-section')">
                    <span><i class="bi bi-database"></i> Mandatori Data 2021 (${dataFilled}/${dataTotal})</span>
                    <i class="bi bi-chevron-down section-arrow" id="arrow-data"></i>
                </div>
                <div class="checklist-grid" id="data-checklist-section">
                    ${dataChecklistHTML}
                </div>
            </div>
        </div>

        <!-- TAB CONTENT: TREND -->
        <div class="tab-content" id="tab-trend">
            <div class="drawer-section">
                <div class="drawer-section-title"><i class="bi bi-graph-up"></i> Trend Data</div>
                <div class="drawer-chart-area"><div id="drawerChartArea"></div></div>
            </div>
        </div>
    `;

    body.dataset.history = JSON.stringify(history);
    body.dataset.element = JSON.stringify(el);
}

// Tab switcher for side sheet drawer
window.switchDrawerTab = function(tabId) {
    document.querySelectorAll('.drawer-panel .tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('onclick').includes(tabId)) btn.classList.add('active');
    });

    document.querySelectorAll('.drawer-panel .tab-content').forEach(content => {
        content.classList.remove('active');
    });

    const activeContent = document.getElementById(`tab-${tabId}`);
    if (activeContent) activeContent.classList.add('active');

    if (tabId === 'trend') {
        const body = document.getElementById('drawerBody');
        const historyJson = body.dataset.history;
        if (historyJson) {
            const history = JSON.parse(historyJson);
            setTimeout(() => renderDrawerChart(history), 100);
        }
    }
}

// Toggle checklist sub-sections
window.toggleChecklistSection = function(sectionId) {
    const el = document.getElementById(sectionId);
    const arrow = document.getElementById(sectionId === 'meta-checklist-section' ? 'arrow-meta' : 'arrow-data');
    if (!el) return;
    const isHidden = el.style.display === 'none';
    el.style.display = isHidden ? 'grid' : 'none';
    if (arrow) {
        arrow.style.transform = isHidden ? 'rotate(-90deg)' : 'rotate(0deg)';
    }
}

function renderDrawerChart(history) {
    const years = history.map(h => String(h.tahun || ''));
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
        chart: { type: 'bar', height: 220, background: 'transparent', toolbar: { show: false }, fontFamily: 'Inter' },
        colors: ['#d63031', '#ff6b6b', '#e74c3c'],
        plotOptions: { bar: { borderRadius: 3, columnWidth: '55%' } },
        dataLabels: { enabled: false },
        xaxis: { categories: years, type: 'category', labels: { style: { colors: '#555', fontSize: '10px' }, rotate: -45, rotateAlways: years.length > 10 } },
        yaxis: { labels: { style: { colors: '#555', fontSize: '10px' }, formatter: v => v != null ? Number(v).toLocaleString('id-ID') : '' } },
        grid: { borderColor: 'rgba(255,255,255,0.04)' },
        tooltip: { theme: 'dark', y: { formatter: v => v != null ? Number(v).toLocaleString('id-ID') : '' } },
        legend: { labels: { colors: '#555' }, fontSize: '11px' }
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

// ============ MAIN MAP INITIALIZATION & DRILLDOWN ============
let mainMap = null;
let kecamatanLayer = null;
let kelurahanLayer = null;
let geoKecamatanData = null;
let geoKelurahanData = null;

function initMainMap() {
    const mapContainer = document.getElementById('mainDashboardMap');
    if (!mapContainer) return;

    if (mainMap) {
        mainMap.remove();
        mainMap = null;
    }

    mainMap = L.map('mainDashboardMap', {
        center: [-7.0051, 110.4381],
        zoom: 11,
        minZoom: 10,
        maxZoom: 16
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(mainMap);

    // Load both GeoJSONs
    Promise.all([
        fetch('/geojson/semarang_kecamatan.geojson').then(r => r.json()),
        fetch('/geojson/semarang_kelurahan.geojson').then(r => r.json())
    ]).then(([kecData, kelData]) => {
        geoKecamatanData = kecData;
        geoKelurahanData = kelData;
        renderKecamatanLayer();
    });
}

function renderKecamatanLayer() {
    if (kelurahanLayer) {
        mainMap.removeLayer(kelurahanLayer);
        kelurahanLayer = null;
    }
    
    if (kecamatanLayer) {
        mainMap.removeLayer(kecamatanLayer);
    }

    document.getElementById('btnResetMap').style.display = 'none';

    kecamatanLayer = L.geoJSON(geoKecamatanData, {
        style: {
            color: '#d63031',
            weight: 2,
            fillColor: '#d63031',
            fillOpacity: 0.1
        },
        onEachFeature: function(feature, layer) {
            const name = feature.properties.name || 'Kecamatan';
            layer.bindTooltip(`Kecamatan: ${name}`, { direction: 'center', className: 'map-tooltip' });
            
            layer.on({
                mouseover: function(e) {
                    const l = e.target;
                    l.setStyle({
                        fillOpacity: 0.35,
                        weight: 3
                    });
                },
                mouseout: function(e) {
                    kecamatanLayer.resetStyle(e.target);
                },
                click: function(e) {
                    // Zoom to Kecamatan
                    mainMap.fitBounds(e.target.getBounds());
                    
                    // Render Kelurahan for this Kecamatan
                    drillDownToKelurahan(feature, e.target);
                }
            });
        }
    }).addTo(mainMap);

    mainMap.fitBounds(kecamatanLayer.getBounds());
    
    document.getElementById('legendKecamatan').innerHTML = `
        <span style="display: inline-block; width: 24px; height: 12px; border: 2px solid #d63031; background: rgba(214, 48, 49, 0.1); border-radius: 3px;"></span>
        <span>Batas Kecamatan (Klik poligon untuk memunculkan Kelurahan)</span>
    `;
}

function drillDownToKelurahan(kecFeature, layer) {
    if (kelurahanLayer) {
        mainMap.removeLayer(kelurahanLayer);
    }
    if (kecamatanLayer) {
        mainMap.removeLayer(kecamatanLayer);
    }

    document.getElementById('btnResetMap').style.display = 'inline-block';

    // Highlight just the boundary of the clicked Kecamatan
    kecamatanLayer = L.geoJSON(kecFeature, {
        style: {
            color: '#d63031',
            weight: 3,
            fillColor: 'transparent',
            interactive: false
        }
    }).addTo(mainMap);

    // Use turf to find kelurahan that are inside the clicked kecamatan
    // We use centroid to check if a kelurahan is inside the kecamatan
    const kelurahanInKecamatan = {
        type: "FeatureCollection",
        features: geoKelurahanData.features.filter(kelFeature => {
            try {
                // Get centroid of kelurahan
                const center = turf.centroid(kelFeature);
                // Check if centroid is inside the clicked kecamatan polygon
                return turf.booleanPointInPolygon(center, kecFeature);
            } catch(e) {
                // Fallback for tricky multipolygons
                return false;
            }
        })
    };

    kelurahanLayer = L.geoJSON(kelurahanInKecamatan, {
        style: {
            color: '#94a3b8',
            weight: 1.5,
            fillColor: '#3b82f6',
            fillOpacity: 0.2
        },
        onEachFeature: function(feature, l) {
            const name = feature.properties.name || 'Kelurahan';
            l.bindTooltip(`Kelurahan: ${name}`, { direction: 'center', className: 'map-tooltip' });
            
            l.on({
                mouseover: function(e) {
                    e.target.setStyle({
                        fillOpacity: 0.4,
                        weight: 2,
                        color: '#3b82f6'
                    });
                },
                mouseout: function(e) {
                    kelurahanLayer.resetStyle(e.target);
                }
            });
        }
    }).addTo(mainMap);

    const name = kecFeature.properties.name || '';
    document.getElementById('legendKecamatan').innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 0.4rem;">
            <div style="display: flex; align-items: center; gap: 0.6rem;">
                <span style="display: inline-block; width: 24px; height: 12px; border: 2.5px solid #d63031; background: transparent; border-radius: 3px;"></span>
                <span>Batas Kecamatan ${name}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 0.6rem;">
                <span style="display: inline-block; width: 24px; height: 12px; border: 1.5px solid #94a3b8; background: rgba(59, 130, 246, 0.2); border-radius: 3px;"></span>
                <span>Kelurahan di dalam ${name}</span>
            </div>
        </div>
    `;
}

window.resetMainMap = function() {
    renderKecamatanLayer();
};