<?php
$data = json_decode(file_get_contents(__DIR__ . '/public/geojson/semarang_kelurahan.geojson'), true);
if (isset($data['features'][0]['properties'])) {
    print_r(array_keys($data['features'][0]['properties']));
    print_r($data['features'][0]['properties']);
}
