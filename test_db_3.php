<?php
require 'vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;

$columns = DB::select('SHOW COLUMNS FROM data_2021');
print_r($columns);

$data = DB::table('data_2021')->whereNotNull('kecamatan_id')->limit(5)->get();
print_r($data);
