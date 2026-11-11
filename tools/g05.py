# 國土數值情報「土地分類メッシュ」(G05) → g05.json（{3次メッシュコード: 地形分類}），供 precise.js、gen_areas.js 使用
# python -I -X utf8 g05.py <解壓後的 G05 資料夾> g05.json
import shapefile, glob, json, sys
from collections import Counter

src, out_path = sys.argv[1], sys.argv[2]
out = {}; fields = None
for f in glob.glob(src + '/*.dbf'):
    r = shapefile.Reader(dbf=open(f, 'rb'), encoding='cp932')
    if fields is None: fields = [x[0] for x in r.fields[1:]]
    for rec in r.iterRecords():
        d = dict(zip(fields, rec)); out[str(d['G05_001'])] = str(d['G05_002'])
json.dump(out, open(out_path, 'w'))
print(len(out), Counter(v[:2] for v in out.values()).most_common(8))
