<?php
require 'vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;

$count = DB::table('data_2021')->where('level', 'kelurahan')->count();
echo "Count kelurahan data: $count\n";

$sample = DB::table('data_2021')->where('level', 'kelurahan')->limit(2)->get();
print_r($sample);
