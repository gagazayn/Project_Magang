<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DataStatistik extends Model
{
    protected $table = 'data_2021';

    protected $guarded = [];

    public $timestamps = true;

    protected $casts = [
        'laki_laki' => 'decimal:2',
        'perempuan' => 'decimal:2',
        'total' => 'decimal:2',
        'tahun' => 'integer',
    ];

    /**
     * Relasi ke elemen data (metadata)
     */
    public function elemenData()
    {
        return $this->belongsTo(ElemenData::class, 'elemen_data_id', 'id');
    }

    /**
     * Scope filter by tahun
     */
    public function scopeByTahun($query, $tahun)
    {
        if ($tahun) {
            return $query->where('tahun', $tahun);
        }
        return $query;
    }

    /**
     * Scope filter by kecamatan
     */
    public function scopeByKecamatan($query, $kecamatanId)
    {
        if ($kecamatanId) {
            return $query->where('kecamatan_id', $kecamatanId);
        }
        return $query;
    }
}
