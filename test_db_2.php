<?php
require 'vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;

$kecamatan = DB::table('kecamatan')->limit(2)->get();
$kelurahan = DB::table('kelurahan')->limit(2)->get();

echo "Kecamatan:\n";
print_r($kecamatan);
echo "\nKelurahan:\n";
print_r($kelurahan);

// sample data_2021 with kecamatan
$data = DB::table('data_2021')->whereNotNull('kecamatan_id')->limit(2)->get();
echo "\nData:\n";
print_r($data);
