<?php

namespace App\Http\Controllers;

use App\Models\ElemenData;
use App\Models\DataStatistik;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StatistikController extends Controller
{
    /**
     * Halaman utama dashboard
     */
    public function index()
    {
        return view('welcome');
    }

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
        $columns = ['data_2021.id', 'elemendata.elemen_data', 'elemendata.kelompok', 'elemendata.dinas', 'data_2021.tahun', 'data_2021.total', 'elemendata.satuan'];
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

        return response()->json([
            'total_indikator' => $totalIndikator,
            'total_dinas' => $totalDinas,
            'total_data' => $totalData,
            'total_kelompok' => $totalKelompok,
            'tahun_min' => $tahunRange->min_tahun,
            'tahun_max' => $tahunRange->max_tahun,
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
     * API: Detail metadata elemen data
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

        return response()->json([
            'elemen' => $elemen,
            'data_history' => $dataHistory,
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
}
