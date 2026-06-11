<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\StatistikController;

// Halaman utama
Route::get('/', [StatistikController::class, 'index']);

// API endpoints
Route::prefix('api')->group(function () {
    Route::get('/data', [StatistikController::class, 'getData']);
    Route::get('/summary', [StatistikController::class, 'getSummary']);
    Route::get('/chart', [StatistikController::class, 'getChartData']);
    Route::get('/metadata/{id}', [StatistikController::class, 'getMetadata']);
    Route::get('/scoring/regional', [StatistikController::class, 'getRegionalScores']);
    Route::get('/filters', [StatistikController::class, 'getFilterOptions']);
    Route::get('/export', [StatistikController::class, 'exportData']);
    Route::get('/search', [StatistikController::class, 'search']);
    Route::get('/scoring/{id}', [StatistikController::class, 'getScoring']);
    Route::get('/scoring-summary', [StatistikController::class, 'getScoringSummary']);
});
