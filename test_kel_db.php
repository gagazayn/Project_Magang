<?php
require 'vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;

$kel = DB::table('data_2021')->whereNotNull('kelurahan_id')->select('kelurahan_id')->distinct()->limit(10)->pluck('kelurahan_id');
print_r($kel);
