#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rebuild data/myanmar_by_border_checkpoint_6Y.csv from the two open datasets.

    python tools/build_checkpoints.py            # download + rebuild
    python tools/build_checkpoints.py --keep     # keep the raw downloads

Why two sources
---------------
Neither source answers the question on its own:

* tradereport.moc.go.th gives exports by HS code x destination country, but has
  no customs-checkpoint dimension at all.
* The Customs Department open dataset CTM_06_16 ("การส่งออกสินค้า รายด่านศุลกากร",
  https://catalog.customs.go.th/dataset/ctm_06_16) gives HS8 x statistical code
  x customs house x month, but carries no destination country.

So: the MOC series supplies the Myanmar total, and the Customs rows supply the
share of it that cleared at a Thai customs house on the Myanmar border — those
houses have no other destination. Whatever is left over is booked as
"ช่องทางอื่น": seaports, airports and inland houses.

ด่านศุลกากรเชียงแสน is deliberately NOT treated as a Myanmar checkpoint: it is a
Mekong river port trading with Laos and China. Including it made the checkpoint
sum exceed the MOC country total for HS 281511 in 2566 by exactly its own
tonnage (90,000 kg); dropping it makes the two sources agree to the kilogram.

The reverse mismatch survives in two cells only, both in 2564 (HS 280700 and
283919), where MOC's country series broke across the HS2022 changeover and reads
far below what the border houses actually cleared. There the checkpoint figure
is used as the total. See README § ข้อจำกัดของข้อมูล.
"""
import argparse
import collections
import csv
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'data', '_raw_customs')

YEARS = ['2564', '2565', '2566', '2567', '2568', '2569 (ม.ค.-ต.ค.)']

BASE = ('https://catalog.customs.go.th/dataset/'
        'ba35cd2b-156f-4c90-bc68-6bda6afe4275/resource')
# CTM_06_16 resources: full years, then 2569 published one month at a time.
RESOURCES = {
    '64':   '02c09b2c-25dc-4494-8851-4b44ce3c37ad',
    '65':   '05b5b1cd-3a4e-4dc8-9ee8-71d4277835e6',
    '66':   '4e38195b-b676-4b92-9f1c-22d7af9feffc',
    '67':   'a0bd0474-4fa3-4693-a090-50e86af885df',
    '68':   'd1cd0c30-228f-4d8d-a7a8-5c7edd80a135',
    '0169': 'ce5e5d99-7bf9-42e1-91a4-6b66eea3c4c4',
    '0269': '2b46972e-1aa3-4a3e-8f54-6a5eee64e6c2',
    '0369': 'a8076c68-a219-4da6-8bef-10ffbae70fbe',
    '0469': '1d1bc9bf-5ac5-4c66-949f-710e3be8e270',
    '0569': 'd3d9b086-abbf-4e62-800e-438cad6d95e5',
    '0669': 'a08cab0e-9501-41ef-a053-30c1a9053de0',
    '0769': '59eeb1d6-5c0d-4d37-bb8a-df935af8566d',
    '0869': '35c0e31d-f563-4792-8937-92fb1c86fda0',
    '0969': 'ae5bfd59-0d73-4093-8b25-bfb545f6c501',
    '1069': '98698d8b-5587-4312-88ec-0011b1c66852',
}

# Thai customs houses and border posts facing Myanmar, matched as substrings of
# the "ด่าน/สถานที่รับบรรทุก" column. Sub-posts fold into their parent house.
HOUSE_MAP = [
    ('แม่สาย',     'แม่สาย'),
    ('เชียงดาว',   'เชียงดาว'),
    ('แม่ฮ่องสอน', 'แม่ฮ่องสอน'),
    ('แม่สะเรียง', 'แม่สะเรียง'),
    ('แม่สอด',     'แม่สอด'),
    ('สังขละ',     'สังขละบุรี'),
    ('พุน้ำร้อน',  'สังขละบุรี'),   # Ban Phu Nam Ron sits under the Sangkhlaburi house
    ('ประจวบ',     'ประจวบคีรีขันธ์'),
    ('สิงขร',      'ประจวบคีรีขันธ์'),
    ('ระนอง',      'ระนอง'),
]
# North to south along the frontier; must match RAW_CHANNELS in build_data.mjs.
BORDER = ['แม่สาย', 'เชียงดาว', 'แม่ฮ่องสอน', 'แม่สะเรียง', 'แม่สอด',
          'สังขละบุรี', 'ประจวบคีรีขันธ์', 'ระนอง']
OTHER = 'ช่องทางอื่น (ทางเรือ/อากาศ/ด่านอื่น)'
TOTAL = 'รวมส่งออกไปเมียนมาทั้งหมด'


def channel(house):
    for needle, ch in HOUSE_MAP:
        if needle in house:
            return ch
    return None


def download(keep):
    os.makedirs(RAW, exist_ok=True)
    slim = []
    for key, res in RESOURCES.items():
        url = f'{BASE}/{res}/download/exportvaluepercustomshouse{key}.csv'
        big = os.path.join(RAW, f'raw_{key}.csv')
        print(f'  fetching {key} ...', end=' ', flush=True)
        urllib.request.urlretrieve(url, big)
        print(f'{os.path.getsize(big) // 1048576} MB', end=' ', flush=True)
        slim.append(shrink(big))
        if not keep:
            os.remove(big)
        print('ok')
    return slim


def shrink(path):
    """Keep only the rows under the 24 HS6 codes the dashboard tracks."""
    hs6 = tuple(sorted(read_main()[0]))
    out = path.replace('raw_', 'slim_')
    with open(path, encoding='utf-8-sig', newline='') as f, \
         open(out, 'w', encoding='utf-8', newline='') as o:
        w = csv.writer(o)
        w.writerow(['year', 'hs8', 'house', 'qty', 'value'])
        for r in csv.DictReader(f):
            hs = (r.get('พิกัดศุลกากร 8 หลัก') or '').strip()
            if hs.startswith(hs6):
                w.writerow([r['ปีแม่แบบ'], hs, r['ด่าน/สถานที่รับบรรทุก'],
                            r['น้ำหนัก/ปริมาณสถิติ'] or 0,
                            r['มูลค่าส่งออกเงินบาท'] or 0])
    return out


_main_cache = None


def read_main():
    """(names, totals) from the MOC headline series."""
    global _main_cache
    if _main_cache is None:
        names, totals = {}, {}
        path = os.path.join(ROOT, 'data', 'rare_earth_chemicals_TH_exports_5Y.csv')
        with open(path, encoding='utf-8', newline='') as f:
            for r in csv.DictReader(f):
                names[r['HSCode']] = r['สารเคมี']
                totals[(r['HSCode'], r['ปี_พ.ศ.'])] = (
                    float(r['มูลค่าไปเมียนมา_บาท'] or 0),
                    float(r['ปริมาณไปเมียนมา_กก'] or 0))
        _main_cache = (names, totals)
    return _main_cache


def build(slim_files):
    agg = collections.defaultdict(lambda: [0.0, 0.0])
    for path in slim_files:
        with open(path, encoding='utf-8', newline='') as f:
            for r in csv.DictReader(f):
                ch = channel(r['house'])
                if not ch:
                    continue
                y = r['year'].strip()
                year = YEARS[-1] if y == '2569' else y
                if year not in YEARS:
                    continue
                cell = agg[(r['hs8'][:6], year, ch)]
                cell[0] += float(r['value'] or 0)
                cell[1] += float(r['qty'] or 0)

    names, totals = read_main()
    overrides = []
    rows = [['HSCode', 'สารเคมี', 'ปี_พ.ศ.', 'ด่านศุลกากร',
             'มูลค่า_บาท', 'ปริมาณ_กก', 'สัดส่วนของยอดไปเมียนมา_ร้อยละ']]
    for hs in sorted(names):
        for year in YEARS:
            tv, tq = totals.get((hs, year), (0.0, 0.0))
            bv = sum(agg[(hs, year, c)][0] for c in BORDER)
            bq = sum(agg[(hs, year, c)][1] for c in BORDER)
            if tv - bv < -0.5 or tq - bq < -0.5:
                overrides.append(f'{hs} {names[hs]} {year}: '
                                 f'checkpoints {bq:,.0f} kg > MOC {tq:,.0f} kg')
                tv, tq = max(tv, bv), max(tq, bq)
            cells = [(c, *agg[(hs, year, c)]) for c in BORDER]
            cells.append((OTHER, tv - bv, tq - bq))
            cells.append((TOTAL, tv, tq))
            for ch, v, q in cells:
                rows.append([hs, names[hs], year, ch, f'{round(v):d}',
                             f'{round(q):d}', f'{v / tv * 100:.2f}' if tv else '0.00'])

    dst = os.path.join(ROOT, 'data', 'myanmar_by_border_checkpoint_6Y.csv')
    with open(dst, 'w', encoding='utf-8', newline='') as f:
        csv.writer(f).writerows(rows)
    print(f'wrote {dst}: {len(rows) - 1} rows, {len(names)} HS codes')
    print('MOC total replaced by the checkpoint sum in '
          f'{len(overrides)} of {len(names) * len(YEARS)} cells:')
    for o in overrides:
        print('  ', o)
    print('\nNow run:  node build_data.mjs')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--keep', action='store_true',
                    help='keep the ~621 MB of raw downloads in data/_raw_customs')
    ap.add_argument('--offline', action='store_true',
                    help='reuse slim_*.csv already in data/_raw_customs')
    a = ap.parse_args()
    if a.offline:
        files = [os.path.join(RAW, f) for f in sorted(os.listdir(RAW))
                 if f.startswith('slim_')]
        if not files:
            sys.exit('no slim_*.csv in ' + RAW)
    else:
        files = download(a.keep)
    build(files)
