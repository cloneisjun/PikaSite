"""Tile the WGS84 GeoJSON produced by convert.py. Run from the repo root."""
import json
import math
from collections import defaultdict
from pathlib import Path
import sys

out = Path('public/data/lots')
out.mkdir(parents=True, exist_ok=True)
features = json.loads(Path(sys.argv[1]).read_text())['features']
groups = defaultdict(list)
for feature in features:
    rings = feature['geometry']['coordinates']
    lon, lat = rings[0][0]
    cell = f'inzai-{math.floor(lon * 20)}-{math.floor(lat * 20)}'
    feature['geometry']['coordinates'] = [
        [[round(x, 6), round(y, 6)] for x, y in ring] for ring in rings
    ]
    feature['properties'] = {key: feature['properties'][key] for key in ('o', 'c', 'b')}
    groups[cell].append(feature)

def write(name, value):
    (out / name).write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')))

cells = []
for cell, lots in sorted(groups.items()):
    file = cell + '.geojson'
    write(file, {'type': 'FeatureCollection', 'features': lots})
    # Actual geometry bounds include lots extending into neighbouring grid cells.
    xs, ys = zip(*(p for lot in lots for ring in lot['geometry']['coordinates'] for p in ring))
    cells.append({'file': 'lots/' + file, 'bbox': [min(xs), min(ys), max(xs), max(ys)], 'count': len(lots)})
write('manifest.json', {
    'cells': cells, 'lotCount': len(features), 'approximateTotalLots': 159300,
    'bbox': [op(cell['bbox'][i] for cell in cells) for i, op in enumerate((min, min, max, max))],
    'date': '2026-12-06',
    'source': '登記所備付地図データ 印西市（法務省）を加工して作成',
    'url': 'https://www.geospatial.jp/ckan/dataset/houmusyouchizu-2026-1-648',
    'archive': '12231-0423-2026.zip',
    'coverage': '42 of 758 sheets use public coordinates: 21,605 of about 159,300 lots (about 14%). The other 716 sheets (about 137,700 lots) use arbitrary coordinates.',
})
