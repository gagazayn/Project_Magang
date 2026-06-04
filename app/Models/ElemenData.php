<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ElemenData extends Model
{
    protected $table = 'elemendata';

    protected $guarded = [];

    public $timestamps = true;

    protected $casts = [
        'role' => 'array',
        'referensi' => 'array',
        'is_formula' => 'boolean',
        'is_tampil' => 'boolean',
        'is_tampil_data' => 'boolean',
        'pilah_gender' => 'boolean',
        'indikator_komposit' => 'boolean',
        'dikecualikan' => 'boolean',
        'tutup_elemendata' => 'boolean',
    ];

    /**
     * Relasi ke data statistik
     */
    public function dataStatistik()
    {
        return $this->hasMany(DataStatistik::class, 'elemen_data_id', 'id');
    }

    /**
     * Scope filter by kelompok
     */
    public function scopeByKelompok($query, $kelompok)
    {
        if ($kelompok) {
            return $query->where('kelompok', $kelompok);
        }
        return $query;
    }

    /**
     * Scope filter by dinas
     */
    public function scopeByDinas($query, $dinas)
    {
        if ($dinas) {
            return $query->where('dinas', $dinas);
        }
        return $query;
    }

    /**
     * Scope filter by urusan
     */
    public function scopeByUrusan($query, $urusan)
    {
        if ($urusan) {
            return $query->where('urusan', $urusan);
        }
        return $query;
    }

    /**
     * Scope: hanya tampilkan yang aktif
     */
    public function scopeAktif($query)
    {
        return $query->where('status_elemendata', 1)
                     ->where('is_tampil', 1);
    }
}
