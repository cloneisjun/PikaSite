# Run on the downloaded 12231-0423-2026.zip (input zip, output GeoJSON).
# Source: 登記所備付地図データ 印西市 (法務省), used 2026-12-06.
# https://www.geospatial.jp/ckan/dataset/houmusyouchizu-2026-1-648
# Free reuse including commercial use with attribution. Mark edits as 加工して作成.
# Matching with other data to identify specific individuals is prohibited.
import sys, zipfile, io, json, math, collections
import xml.etree.ElementTree as ET
NS = {'t': 'http://www.moj.go.jp/MINJI/tizuxml', 'z': 'http://www.moj.go.jp/MINJI/tizuzumen'}
# JGD2011 plane rectangular zone 9 -> lat/lon (GSI inverse Gauss-Krueger, Kawase 2011)
A, F = 6378137.0, 1/298.257222101; M0 = 0.9999
LAT0, LON0 = math.radians(36.0), math.radians(139 + 50/60)
n = F/(2-F)
Aj = [1+n*n/4+n**4/64, -3/2*(n-n**3/8-n**5/64), 15/16*(n*n-n**4/4), -35/48*(n**3-5/16*n**5), 315/512*n**4, -693/1280*n**5]
beta = [None, n/2-2/3*n*n+37/96*n**3-n**4/360-81/512*n**5, n*n/48+n**3/15-437/1440*n**4+46/105*n**5, 17/480*n**3-37/840*n**4-209/4480*n**5, 4397/161280*n**4-11/504*n**5, 4583/161280*n**5]
delta = [None, 2*n-2/3*n*n-2*n**3+116/45*n**4+26/45*n**5-2854/675*n**6, 7/3*n*n-8/5*n**3-227/45*n**4+2704/315*n**5+2323/945*n**6, 56/15*n**3-136/35*n**4-1262/105*n**5+73814/2835*n**6, 4279/630*n**4-332/35*n**5-399572/14175*n**6, 4174/315*n**5-144838/6237*n**6, 601676/22275*n**6]
Abar = M0*A/(1+n)*Aj[0]
S0 = M0*A/(1+n)*(Aj[0]*LAT0 + sum(Aj[j]*math.sin(2*j*LAT0) for j in range(1,6)))
def tolatlon(x, y):  # x north, y east
    xi = (x+S0)/Abar; eta = y/Abar
    xi2 = xi - sum(beta[j]*math.sin(2*j*xi)*math.cosh(2*j*eta) for j in range(1,6))
    eta2 = eta - sum(beta[j]*math.cos(2*j*xi)*math.sinh(2*j*eta) for j in range(1,6))
    chi = math.asin(math.sin(xi2)/math.cosh(eta2))
    lat = chi + sum(delta[j]*math.sin(2*j*chi) for j in range(1,7))
    lon = LON0 + math.atan(math.sinh(eta2)/math.cos(xi2))
    return [round(math.degrees(lon),7), round(math.degrees(lat),7)]
z = zipfile.ZipFile(sys.argv[1]); feats = []; stats = collections.Counter()
for name in z.namelist():
    if not name.endswith('.zip'): continue
    inner = zipfile.ZipFile(io.BytesIO(z.read(name)))
    for xn in inner.namelist():
        root = ET.fromstring(inner.read(xn))
        cs = root.findtext('t:座標系', '', NS); kind = root.findtext('t:地図分類', '', NS) or ''
        nl = len(root.findall('t:主題属性/t:筆', NS))
        if cs != '公共座標9系': stats['arbitrary_sheets'] += 1; stats['arbitrary_lots'] += nl; continue
        stats['public_sheets'] += 1
        sp = root.find('t:空間属性', NS)
        pts = {p.get('id'): (float(p.findtext('.//z:X', None, NS)), float(p.findtext('.//z:Y', None, NS))) for p in sp.findall('z:GM_Point', NS)}
        curves = {}
        for c in sp.findall('z:GM_Curve', NS):
            cc = []
            for col in c.findall('.//z:GM_PointArray.column', NS):
                d = col.find('z:GM_Position.direct', NS)
                if d is not None: cc.append((float(d.findtext('z:X', None, NS)), float(d.findtext('z:Y', None, NS))))
                else:
                    ind = col.find('.//z:GM_PointRef.point', NS); cc.append(pts[ind.get('idref')])
            curves[c.get('id')] = cc
        surf = {}
        for s in sp.findall('z:GM_Surface', NS):
            rings = []
            for ring in s.findall('.//z:GM_Ring', NS):
                r = []
                for g in ring.findall('z:GM_CompositeCurve.generator', NS):
                    cc = curves[g.get('idref')]
                    r.extend(cc if not r else cc[1:] if cc[0] == r[-1] else cc)
                if len(r) >= 3:
                    if r[0] != r[-1]: r.append(r[0])
                    rings.append([tolatlon(x, y) for x, y in r])
            surf[s.get('id')] = rings
        for h in root.findall('t:主題属性/t:筆', NS):
            rings = surf.get(h.find('t:形状', NS).get('idref'))
            if not rings: stats['no_shape'] += 1; continue
            stats['public_lots'] += 1
            feats.append({'type': 'Feature', 'properties': {'o': h.findtext('t:大字名', '', NS), 'c': h.findtext('t:丁目名', '', NS) or '', 'b': h.findtext('t:地番', '', NS), 'k': kind}, 'geometry': {'type': 'Polygon', 'coordinates': rings}})
print(dict(stats)); print('check', tolatlon(-23616.871, 28209.683))
json.dump({'type': 'FeatureCollection', 'features': feats}, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
xs = [c[0] for f in feats for c in f['geometry']['coordinates'][0]]; ys = [c[1] for f in feats for c in f['geometry']['coordinates'][0]]
print('bbox', min(xs), min(ys), max(xs), max(ys)); print(collections.Counter(f['properties']['o'] for f in feats).most_common(40))
