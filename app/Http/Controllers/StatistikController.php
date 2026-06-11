<?php

namespace App\Http\Controllers;

use App\Models\ElemenData;
use App\Models\DataStatistik;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StatistikController extends Controller
{
    // ========================================================
    // SCORING CONSTANTS
    // ========================================================

    /**
     * Variabel wajib dari tabel elemendata (berlaku untuk semua)
     */
    private const METADATA_REQUIRED_FIELDS = [
        'konsep',
        'definisi',
        'dinas_id',
        'kelompok_id',
        'urusan_id',
        'ukuran',
        'satuan',
        'elemen_data',
        'is_formula',
        'rumusan',
        'header',
        'periodesasi_data',
        'tipe_data',
        'pilah_gender',
        'kode',
        'dikecualikan',
        'tujuan',
        'kedalaman_data',
        'metode_pengumpulan',
        'referensi',
        'tahun_awal_data',
        'jumlah_otomatis',
        'status_elemendata',
        'rencana_rilis',
        'invers',
    ];

    /**
     * Tambahan field jika is_formula = 0 (Variabel)
     */
    private const VARIABEL_EXTRA_FIELDS = [
        'alias',
        'referensi_pemilihan',
        'referensi_waktu',
        'klasifikasi_isian',
        'aturan_validasi',
        'kalimat_pertanyaan',
    ];

    /**
     * Tambahan field jika is_formula = 1 (Indikator)
     */
    private const INDIKATOR_EXTRA_FIELDS = [
        'interpretasi',
        'klasifikasi_penyajian',
        'indikator_komposit',
        'indikator_pembangun_publikasi_ketersediaan',
        'indikator_pembangun_publikasi_nama',
        'variabel_pembangun_kegiatan_penghasil',
        'variabel_pembangun_kode_kegiatan',
        'variabel_pembangun_nama_kegiatan',
        'level_estimasi',
    ];

    /**
     * Variabel wajib dasar dari tabel data_2021
     */
    private const DATA_REQUIRED_FIELDS = [
        'tahun',
        'level',
        'periodesasi',
        'total',
        'verifikasi_bappeda',
        'verifikasi_kominfo',
        'verifikasi_bps',
    ];

    // ========================================================
    // SCORING METHODS
    // ========================================================

    /**
     * Hitung skor kelengkapan metadata dari tabel elemendata.
     * Returns array with 'score' (0-100), 'filled', 'total', 'details'
     */
    private function calculateMetadataScore($elemen)
    {
        $fields = self::METADATA_REQUIRED_FIELDS;

        // Tambahkan field berdasarkan is_formula
        if ($elemen->is_formula) {
            $fields = array_merge($fields, self::INDIKATOR_EXTRA_FIELDS);
        } else {
            $fields = array_merge($fields, self::VARIABEL_EXTRA_FIELDS);
        }

        $details = [];
        $filled = 0;
        $total = count($fields);

        foreach ($fields as $field) {
            $value = $elemen->{$field} ?? null;
            $isFilled = $this->isFieldFilled($value);
            $details[] = [
                'field' => $field,
                'filled' => $isFilled,
                'label' => $this->getFieldLabel($field),
            ];
            if ($isFilled) {
                $filled++;
            }
        }

        return [
            'score' => $total > 0 ? round(($filled / $total) * 100, 1) : 0,
            'filled' => $filled,
            'total' => $total,
            'details' => $details,
        ];
    }

    /**
     * Hitung skor kelengkapan data dari tabel data_2021.
     * Returns array with 'score' (0-100), 'filled', 'total', 'details', 'record_count'
     */
    private function calculateDataScore($elemen, $dataRecords = null)
    {
        if ($dataRecords === null) {
            $dataRecords = DataStatistik::where('elemen_data_id', $elemen->id)->get();
        }

        if ($dataRecords->isEmpty()) {
            return [
                'score' => 0,
                'filled' => 0,
                'total' => 0,
                'details' => [],
                'record_count' => 0,
                'has_data' => false,
            ];
        }

        // Tentukan field wajib berdasarkan kondisi elemen
        $fields = self::DATA_REQUIRED_FIELDS;

        $kedalaman = strtolower(trim($elemen->kedalaman_data ?? ''));
        if ($kedalaman === 'kecamatan' || $kedalaman === 'kelurahan') {
            $fields[] = 'kecamatan_id';
        }
        if ($kedalaman === 'kelurahan') {
            $fields[] = 'kelurahan_id';
        }
        if ($elemen->pilah_gender) {
            $fields[] = 'laki_laki';
            $fields[] = 'perempuan';
        }
        if ($elemen->kode) {
            $fields[] = 'total_kode';
        }

        $totalFields = count($fields);
        $totalRecords = $dataRecords->count();

        // Hitung per-field: berapa record yang terisi
        $fieldStats = [];
        foreach ($fields as $field) {
            $filledCount = 0;
            foreach ($dataRecords as $record) {
                if ($this->isFieldFilled($record->{$field} ?? null)) {
                    $filledCount++;
                }
            }
            $pct = $totalRecords > 0 ? round(($filledCount / $totalRecords) * 100, 1) : 0;
            $fieldStats[] = [
                'field' => $field,
                'filled' => $filledCount === $totalRecords,
                'filled_count' => $filledCount,
                'total_records' => $totalRecords,
                'percentage' => $pct,
                'label' => $this->getFieldLabel($field),
            ];
        }

        // Skor keseluruhan = rata-rata persentase semua field
        $totalPct = 0;
        foreach ($fieldStats as $stat) {
            $totalPct += $stat['percentage'];
        }
        $score = $totalFields > 0 ? round($totalPct / $totalFields, 1) : 0;

        return [
            'score' => $score,
            'filled' => count(array_filter($fieldStats, fn($s) => $s['filled'])),
            'total' => $totalFields,
            'details' => $fieldStats,
            'record_count' => $totalRecords,
            'has_data' => true,
        ];
    }

    /**
     * Hitung skor gabungan (metadata + data) untuk satu elemen.
     */
    private function calculateCombinedScore($elemen, $dataRecords = null)
    {
        $metadataScore = $this->calculateMetadataScore($elemen);
        $dataScore = $this->calculateDataScore($elemen, $dataRecords);

        // Bobot 50/50
        $combined = round(($metadataScore['score'] * 0.5) + ($dataScore['score'] * 0.5), 1);

        return [
            'total_score' => $combined,
            'metadata_score' => $metadataScore['score'],
            'data_score' => $dataScore['score'],
            'metadata' => $metadataScore,
            'data' => $dataScore,
            'type' => $elemen->is_formula ? 'indikator' : 'variabel',
        ];
    }

    /**
     * Cek apakah field terisi (bukan null, bukan empty string, bukan array kosong)
     */
    private function isFieldFilled($value): bool
    {
        if ($value === null) return false;
        if (is_string($value) && trim($value) === '') return false;
        if (is_array($value) && empty($value)) return false;
        if ($value === '[]') return false;
        return true;
    }

    /**
     * Label human-readable untuk nama field
     */
    private function getFieldLabel(string $field): string
    {
        $labels = [
            'konsep' => 'Konsep',
            'definisi' => 'Definisi',
            'dinas_id' => 'Dinas ID',
            'kelompok_id' => 'Kelompok ID',
            'urusan_id' => 'Urusan ID',
            'ukuran' => 'Ukuran',
            'satuan' => 'Satuan',
            'elemen_data' => 'Elemen Data',
            'is_formula' => 'Is Formula',
            'rumusan' => 'Rumusan',
            'header' => 'Header',
            'periodesasi_data' => 'Periodesasi Data',
            'tipe_data' => 'Tipe Data',
            'pilah_gender' => 'Pilah Gender',
            'kode' => 'Kode',
            'dikecualikan' => 'Dikecualikan',
            'tujuan' => 'Tujuan',
            'kedalaman_data' => 'Kedalaman Data',
            'metode_pengumpulan' => 'Metode Pengumpulan',
            'referensi' => 'Referensi',
            'tahun_awal_data' => 'Tahun Awal Data',
            'jumlah_otomatis' => 'Jumlah Otomatis',
            'status_elemendata' => 'Status Elemen Data',
            'rencana_rilis' => 'Rencana Rilis',
            'invers' => 'Invers',
            'alias' => 'Alias',
            'referensi_pemilihan' => 'Referensi Pemilihan',
            'referensi_waktu' => 'Referensi Waktu',
            'klasifikasi_isian' => 'Klasifikasi Isian',
            'aturan_validasi' => 'Aturan Validasi',
            'kalimat_pertanyaan' => 'Kalimat Pertanyaan',
            'interpretasi' => 'Interpretasi',
            'klasifikasi_penyajian' => 'Klasifikasi Penyajian',
            'indikator_komposit' => 'Indikator Komposit',
            'indikator_pembangun_publikasi_ketersediaan' => 'Ketersediaan Publikasi Pembangun',
            'indikator_pembangun_publikasi_nama' => 'Nama Publikasi Pembangun',
            'variabel_pembangun_kegiatan_penghasil' => 'Kegiatan Penghasil',
            'variabel_pembangun_kode_kegiatan' => 'Kode Kegiatan Pembangun',
            'variabel_pembangun_nama_kegiatan' => 'Nama Kegiatan Pembangun',
            'level_estimasi' => 'Level Estimasi',
            'tahun' => 'Tahun',
            'level' => 'Level',
            'periodesasi' => 'Periodesasi',
            'total' => 'Total',
            'verifikasi_bappeda' => 'Verifikasi Bappeda',
            'verifikasi_kominfo' => 'Verifikasi Kominfo',
            'verifikasi_bps' => 'Verifikasi BPS',
            'kecamatan_id' => 'Kecamatan ID',
            'kelurahan_id' => 'Kelurahan ID',
            'laki_laki' => 'Laki-laki',
            'perempuan' => 'Perempuan',
            'total_kode' => 'Total Kode',
        ];

        return $labels[$field] ?? ucwords(str_replace('_', ' ', $field));
    }

    /**
     * Hitung skor cepat (tanpa detail) untuk DataTables — lebih efisien
     */
    private function calculateQuickScore($elemenId)
    {
        $elemen = ElemenData::find($elemenId);
        if (!$elemen) return 0;

        $metadataScore = $this->calculateMetadataScore($elemen);
        $dataScore = $this->calculateDataScore($elemen);

        return round(($metadataScore['score'] * 0.5) + ($dataScore['score'] * 0.5), 1);
    }

    // ========================================================
    // PAGE ROUTES
    // ========================================================

    /**
     * Halaman utama dashboard
     */
    public function index()
    {
        return view('welcome');
    }

    // ========================================================
    // API ENDPOINTS
    // ========================================================

    /**
     * API: Ambil data untuk DataTables (server-side)
     */
    public function getData(Request $request)
    {
        $query = DataStatistik::query()
            ->join('elemendata', 'data_2021.elemen_data_id', '=', 'elemendata.id')
            ->select([
                'data_2021.id',
                'data_2021.elemen_data_id',
                'data_2021.tahun',
                'data_2021.total',
                'data_2021.laki_laki',
                'data_2021.perempuan',
                'elemendata.elemen_data',
                'elemendata.kelompok',
                'elemendata.dinas',
                'elemendata.satuan',
                'elemendata.header',
                'elemendata.is_formula',
                'elemendata.kedalaman_data',
                'elemendata.pilah_gender',
                'elemendata.kode',
            ]);

        // Apply filters
        if ($request->filled('kelompok')) {
            $query->where('elemendata.kelompok', $request->kelompok);
        }
        if ($request->filled('dinas')) {
            $query->where('elemendata.dinas', $request->dinas);
        }
        if ($request->filled('tahun')) {
            $query->where('data_2021.tahun', $request->tahun);
        }
        if ($request->filled('search_global')) {
            $search = $request->search_global;
            $query->where(function ($q) use ($search) {
                $q->where('elemendata.elemen_data', 'like', "%{$search}%")
                  ->orWhere('elemendata.kelompok', 'like', "%{$search}%")
                  ->orWhere('elemendata.dinas', 'like', "%{$search}%")
                  ->orWhere('elemendata.header', 'like', "%{$search}%");
            });
        }

        // DataTables server-side processing
        $draw = $request->input('draw', 1);
        $start = $request->input('start', 0);
        $length = $request->input('length', 15);

        // Total records (tanpa filter)
        $totalRecords = DataStatistik::count();

        // Total filtered
        $filteredQuery = clone $query;
        $totalFiltered = $filteredQuery->count();

        // Ordering
        $orderColumnIndex = $request->input('order.0.column', 0);
        $orderDir = $request->input('order.0.dir', 'asc');
        $columns = ['data_2021.id', 'elemendata.elemen_data', 'elemendata.kelompok', 'elemendata.dinas', 'data_2021.tahun', 'data_2021.total', 'data_2021.id', 'elemendata.satuan', 'data_2021.id'];
        $orderColumn = $columns[$orderColumnIndex] ?? 'data_2021.id';
        $query->orderBy($orderColumn, $orderDir);

        // DataTables search
        $dtSearch = $request->input('search.value');
        if ($dtSearch) {
            $query->where(function ($q) use ($dtSearch) {
                $q->where('elemendata.elemen_data', 'like', "%{$dtSearch}%")
                  ->orWhere('elemendata.kelompok', 'like', "%{$dtSearch}%")
                  ->orWhere('elemendata.dinas', 'like', "%{$dtSearch}%");
            });
            $totalFiltered = $query->count();
        }

        $data = $query->skip($start)->take($length)->get();

        // Preload scores — batch the unique elemen_data_ids
        $elemenIds = $data->pluck('elemen_data_id')->unique()->values();
        $scoreCache = [];

        if ($elemenIds->isNotEmpty()) {
            $elemens = ElemenData::whereIn('id', $elemenIds)->get()->keyBy('id');
            // Also batch-load data records for scoring
            $allDataRecords = DataStatistik::whereIn('elemen_data_id', $elemenIds)
                ->get()
                ->groupBy('elemen_data_id');

            foreach ($elemens as $id => $elemen) {
                $records = $allDataRecords->get($id, collect());
                $metaScore = $this->calculateMetadataScore($elemen);
                $dataScoreResult = $this->calculateDataScore($elemen, $records);
                $scoreCache[$id] = round(($metaScore['score'] * 0.5) + ($dataScoreResult['score'] * 0.5), 1);
            }
        }

        // Append score to each row
        $data->transform(function ($row) use ($scoreCache) {
            $row->score = $scoreCache[$row->elemen_data_id] ?? 0;
            return $row;
        });

        return response()->json([
            'draw' => intval($draw),
            'recordsTotal' => $totalRecords,
            'recordsFiltered' => $totalFiltered,
            'data' => $data,
        ]);
    }

    /**
     * API: Summary cards data
     */
    public function getSummary(Request $request)
    {
        $elemenQuery = ElemenData::query();
        $dataQuery = DataStatistik::query()
            ->join('elemendata', 'data_2021.elemen_data_id', '=', 'elemendata.id');

        // Apply same filters
        if ($request->filled('kelompok')) {
            $elemenQuery->where('kelompok', $request->kelompok);
            $dataQuery->where('elemendata.kelompok', $request->kelompok);
        }
        if ($request->filled('dinas')) {
            $elemenQuery->where('dinas', $request->dinas);
            $dataQuery->where('elemendata.dinas', $request->dinas);
        }
        if ($request->filled('tahun')) {
            $dataQuery->where('data_2021.tahun', $request->tahun);
        }

        $totalIndikator = $elemenQuery->count();
        $totalDinas = ElemenData::query()
            ->when($request->filled('kelompok'), fn($q) => $q->where('kelompok', $request->kelompok))
            ->distinct('dinas')->count('dinas');
        $totalData = $dataQuery->count();

        $tahunRange = DataStatistik::selectRaw('MIN(tahun) as min_tahun, MAX(tahun) as max_tahun')->first();

        $totalKelompok = ElemenData::distinct('kelompok')->count('kelompok');

        // Calculate average score
        $scoreElemenQuery = ElemenData::query();
        if ($request->filled('kelompok')) {
            $scoreElemenQuery->where('kelompok', $request->kelompok);
        }
        if ($request->filled('dinas')) {
            $scoreElemenQuery->where('dinas', $request->dinas);
        }

        // Sample up to 500 elements for average score calculation (for performance)
        $sampleElemens = $scoreElemenQuery->limit(500)->get();
        $avgScore = 0;

        if ($sampleElemens->isNotEmpty()) {
            $elemenIds = $sampleElemens->pluck('id');
            $allDataRecords = DataStatistik::whereIn('elemen_data_id', $elemenIds)
                ->get()
                ->groupBy('elemen_data_id');

            $totalScore = 0;
            foreach ($sampleElemens as $elemen) {
                $records = $allDataRecords->get($elemen->id, collect());
                $metaScore = $this->calculateMetadataScore($elemen);
                $dataScoreResult = $this->calculateDataScore($elemen, $records);
                $totalScore += round(($metaScore['score'] * 0.5) + ($dataScoreResult['score'] * 0.5), 1);
            }
            $avgScore = round($totalScore / $sampleElemens->count(), 1);
        }

        return response()->json([
            'total_indikator' => $totalIndikator,
            'total_dinas' => $totalDinas,
            'total_data' => $totalData,
            'total_kelompok' => $totalKelompok,
            'tahun_min' => $tahunRange->min_tahun,
            'tahun_max' => $tahunRange->max_tahun,
            'rata_rata_skor' => $avgScore,
        ]);
    }

    /**
     * API: Chart data
     */
    public function getChartData(Request $request)
    {
        // Distribusi data per kelompok
        $perKelompok = DataStatistik::query()
            ->join('elemendata', 'data_2021.elemen_data_id', '=', 'elemendata.id')
            ->select('elemendata.kelompok', DB::raw('COUNT(*) as total'))
            ->when($request->filled('tahun'), fn($q) => $q->where('data_2021.tahun', $request->tahun))
            ->groupBy('elemendata.kelompok')
            ->orderByDesc('total')
            ->limit(12)
            ->get();

        // Trend data per tahun
        $perTahun = DataStatistik::query()
            ->join('elemendata', 'data_2021.elemen_data_id', '=', 'elemendata.id')
            ->select('data_2021.tahun', DB::raw('COUNT(*) as total_data'), DB::raw('COUNT(DISTINCT data_2021.elemen_data_id) as total_indikator'))
            ->when($request->filled('kelompok'), fn($q) => $q->where('elemendata.kelompok', $request->kelompok))
            ->when($request->filled('dinas'), fn($q) => $q->where('elemendata.dinas', $request->dinas))
            ->groupBy('data_2021.tahun')
            ->orderBy('data_2021.tahun')
            ->get();

        // Top 10 indikator dengan data terbanyak
        $topIndikator = DataStatistik::query()
            ->join('elemendata', 'data_2021.elemen_data_id', '=', 'elemendata.id')
            ->select('elemendata.elemen_data', DB::raw('COUNT(*) as total'))
            ->when($request->filled('kelompok'), fn($q) => $q->where('elemendata.kelompok', $request->kelompok))
            ->groupBy('elemendata.elemen_data')
            ->orderByDesc('total')
            ->limit(10)
            ->get();

        return response()->json([
            'per_kelompok' => $perKelompok,
            'per_tahun' => $perTahun,
            'top_indikator' => $topIndikator,
        ]);
    }

    /**
     * API: Detail metadata elemen data + scoring breakdown
     */
    public function getMetadata($id)
    {
        $elemen = ElemenData::find($id);

        if (!$elemen) {
            return response()->json(['error' => 'Data tidak ditemukan'], 404);
        }

        // Ambil data statistik terkait
        $dataHistory = DataStatistik::where('elemen_data_id', $id)
            ->select('tahun', 'total', 'laki_laki', 'perempuan')
            ->orderBy('tahun')
            ->get();

        // Ambil semua record data untuk scoring
        $allDataRecords = DataStatistik::where('elemen_data_id', $id)->get();

        // Calculate full scoring breakdown
        $scoring = $this->calculateCombinedScore($elemen, $allDataRecords);

        return response()->json([
            'elemen' => $elemen,
            'data_history' => $dataHistory,
            'scoring' => $scoring,
        ]);
    }

    /**
     * API: Filter options
     */
    public function getFilterOptions()
    {
        $kelompok = ElemenData::select('kelompok')
            ->distinct()
            ->whereNotNull('kelompok')
            ->orderBy('kelompok')
            ->pluck('kelompok');

        $dinas = ElemenData::select('dinas')
            ->distinct()
            ->whereNotNull('dinas')
            ->orderBy('dinas')
            ->pluck('dinas');

        $tahun = DataStatistik::select('tahun')
            ->distinct()
            ->whereNotNull('tahun')
            ->orderBy('tahun')
            ->pluck('tahun');

        $urusan = ElemenData::select('urusan')
            ->distinct()
            ->whereNotNull('urusan')
            ->orderBy('urusan')
            ->pluck('urusan');

        return response()->json([
            'kelompok' => $kelompok,
            'dinas' => $dinas,
            'tahun' => $tahun,
            'urusan' => $urusan,
        ]);
    }

    /**
     * API: Export data ke CSV
     */
    public function exportData(Request $request)
    {
        $query = DataStatistik::query()
            ->join('elemendata', 'data_2021.elemen_data_id', '=', 'elemendata.id')
            ->select([
                'elemendata.kelompok',
                'elemendata.urusan',
                'elemendata.dinas',
                'elemendata.header',
                'elemendata.elemen_data',
                'elemendata.satuan',
                'data_2021.tahun',
                'data_2021.laki_laki',
                'data_2021.perempuan',
                'data_2021.total',
            ]);

        if ($request->filled('kelompok')) {
            $query->where('elemendata.kelompok', $request->kelompok);
        }
        if ($request->filled('dinas')) {
            $query->where('elemendata.dinas', $request->dinas);
        }
        if ($request->filled('tahun')) {
            $query->where('data_2021.tahun', $request->tahun);
        }
        if ($request->filled('search_global')) {
            $search = $request->search_global;
            $query->where(function ($q) use ($search) {
                $q->where('elemendata.elemen_data', 'like', "%{$search}%")
                  ->orWhere('elemendata.kelompok', 'like', "%{$search}%")
                  ->orWhere('elemendata.dinas', 'like', "%{$search}%");
            });
        }

        $data = $query->orderBy('elemendata.kelompok')
            ->orderBy('data_2021.tahun')
            ->get();

        $filename = 'statistik_semarang_' . date('Y-m-d_His') . '.csv';

        $response = new StreamedResponse(function () use ($data) {
            $handle = fopen('php://output', 'w');

            // BOM for Excel UTF-8
            fprintf($handle, chr(0xEF) . chr(0xBB) . chr(0xBF));

            // Header
            fputcsv($handle, [
                'Kelompok', 'Urusan', 'Dinas', 'Header/Kategori',
                'Indikator/Elemen Data', 'Satuan', 'Tahun',
                'Laki-Laki', 'Perempuan', 'Total'
            ], ';');

            foreach ($data as $row) {
                fputcsv($handle, [
                    $row->kelompok,
                    $row->urusan,
                    $row->dinas,
                    $row->header,
                    $row->elemen_data,
                    $row->satuan,
                    $row->tahun,
                    $row->laki_laki,
                    $row->perempuan,
                    $row->total,
                ], ';');
            }

            fclose($handle);
        });

        $response->headers->set('Content-Type', 'text/csv; charset=UTF-8');
        $response->headers->set('Content-Disposition', 'attachment; filename="' . $filename . '"');

        return $response;
    }

    /**
     * API: Search untuk Command Palette
     */
    public function search(Request $request)
    {
        $q = $request->input('q', '');

        if (strlen($q) < 2) {
            return response()->json([]);
        }

        $results = ElemenData::where('elemen_data', 'like', "%{$q}%")
            ->orWhere('kelompok', 'like', "%{$q}%")
            ->orWhere('dinas', 'like', "%{$q}%")
            ->orWhere('header', 'like', "%{$q}%")
            ->orWhere('definisi', 'like', "%{$q}%")
            ->select(['id', 'elemen_data', 'kelompok', 'dinas', 'satuan', 'header'])
            ->limit(20)
            ->get();

        return response()->json($results);
    }

    /**
     * API: Detail scoring untuk satu elemen data
     */
    public function getScoring($id)
    {
        $elemen = ElemenData::find($id);

        if (!$elemen) {
            return response()->json(['error' => 'Data tidak ditemukan'], 404);
        }

        $allDataRecords = DataStatistik::where('elemen_data_id', $id)->get();
        $scoring = $this->calculateCombinedScore($elemen, $allDataRecords);

        return response()->json([
            'elemen_id' => $id,
            'elemen_data' => $elemen->elemen_data,
            'scoring' => $scoring,
        ]);
    }

    /**
     * API: Scoring summary — distribusi skor per dinas/kelompok
     */
    public function getScoringSummary(Request $request)
    {
        $query = ElemenData::query();

        if ($request->filled('kelompok')) {
            $query->where('kelompok', $request->kelompok);
        }
        if ($request->filled('dinas')) {
            $query->where('dinas', $request->dinas);
        }

        $elemens = $query->limit(500)->get();

        if ($elemens->isEmpty()) {
            return response()->json([
                'total_elements' => 0,
                'avg_score' => 0,
                'distribution' => ['excellent' => 0, 'good' => 0, 'fair' => 0, 'poor' => 0],
            ]);
        }

        $elemenIds = $elemens->pluck('id');
        $allDataRecords = DataStatistik::whereIn('elemen_data_id', $elemenIds)
            ->get()
            ->groupBy('elemen_data_id');

        $scores = [];
        $distribution = ['excellent' => 0, 'good' => 0, 'fair' => 0, 'poor' => 0];

        foreach ($elemens as $elemen) {
            $records = $allDataRecords->get($elemen->id, collect());
            $metaScore = $this->calculateMetadataScore($elemen);
            $dataScoreResult = $this->calculateDataScore($elemen, $records);
            $combined = round(($metaScore['score'] * 0.5) + ($dataScoreResult['score'] * 0.5), 1);
            $scores[] = $combined;

            if ($combined >= 75) $distribution['excellent']++;
            elseif ($combined >= 50) $distribution['good']++;
            elseif ($combined >= 25) $distribution['fair']++;
            else $distribution['poor']++;
        }

        $avgScore = count($scores) > 0 ? round(array_sum($scores) / count($scores), 1) : 0;

        return response()->json([
            'total_elements' => count($scores),
            'avg_score' => $avgScore,
            'distribution' => $distribution,
        ]);
    }
}
