# -*- coding: utf-8 -*-
"""HS 310230 crossed by statistical code (grade) x checkpoint x year.

Ammonium nitrate is the one code here that is dual-use -- leaching agent and
ANFO explosive -- so the 11-digit Thai statistical code is what separates the
two, and the Customs per-checkpoint rows carry it alongside the customs house.
Crossing the two answers which grade left through which border post.

Input: an_*.csv, the HS-310230 slice of the CTM_06_16 files that
tools/build_checkpoints.py downloads, with the 'stat' column kept. Point SCRW
at the directory holding them. Myanmar totals per grade come from
data/ammonium_nitrate_grades_6Y.csv, so "other channels" is a residual.
"""
import csv, glob, os, collections
SCR = os.environ['SCRW']
REPO = r'C:\Users\Thanunchai\Desktop\Data\Claude Code\Myanmar_Cases'
YEARS = ['2564','2565','2566','2567','2568','2569 (ม.ค.-ต.ค.)']
HOUSE_MAP = [('แม่สาย','แม่สาย'),('เชียงดาว','เชียงดาว'),('แม่ฮ่องสอน','แม่ฮ่องสอน'),
             ('แม่สะเรียง','แม่สะเรียง'),('แม่สอด','แม่สอด'),('สังขละ','สังขละบุรี'),
             ('พุน้ำร้อน','สังขละบุรี'),('ประจวบ','ประจวบคีรีขันธ์'),('สิงขร','ประจวบคีรีขันธ์'),
             ('ระนอง','ระนอง')]
BORDER = ['แม่สาย','เชียงดาว','แม่ฮ่องสอน','แม่สะเรียง','แม่สอด','สังขละบุรี','ประจวบคีรีขันธ์','ระนอง']
OTHER = 'ช่องทางอื่น (ทางเรือ/อากาศ/ด่านอื่น)'
TOTAL = 'รวมไปเมียนมาทั้งหมด'
GRADES = [('31023000001','ที่ใช้เป็นส่วนผสมของวัตถุระเบิด'),
          ('31023000002','ที่ใช้เป็นปุ๋ย'),
          ('31023000090','อื่น ๆ')]

def ch(h):
    for n,c in HOUSE_MAP:
        if n in h: return c
    return None

agg = collections.defaultdict(lambda:[0.0,0.0])   # (stat, year, checkpoint)
for p in sorted(glob.glob(os.path.join(SCR,'an','an_*.csv'))):
    for r in csv.DictReader(open(p,encoding='utf-8',newline='')):
        y = r['year'].strip(); year = YEARS[-1] if y=='2569' else y
        c = ch(r['house'])
        if year not in YEARS or not c: continue
        cell = agg[('31023000'+r['stat'].strip(), year, c)]
        cell[0] += float(r['value'] or 0); cell[1] += float(r['qty'] or 0)

# Myanmar totals per grade come from the MOC-derived grades file (tonnes).
mm = {}
for r in csv.DictReader(open(os.path.join(REPO,'data','ammonium_nitrate_grades_6Y.csv'),
                             encoding='utf-8',newline='')):
    mm[(r['รหัสสถิติ'], r['ปี_พ.ศ.'])] = float(r['ไปเมียนมา_ตัน'] or 0)*1000

rows=[['รหัสสถิติ','เกรด','ปี_พ.ศ.','ด่านศุลกากร','ปริมาณ_กก']]
for stat,label in GRADES:
    for year in YEARS:
        tq = mm.get((stat,year),0.0)
        bq = sum(agg[(stat,year,c)][1] for c in BORDER)
        tq = max(tq,bq)
        for c in BORDER:
            rows.append([stat,label,year,c,f'{round(agg[(stat,year,c)][1]):d}'])
        rows.append([stat,label,year,OTHER,f'{round(tq-bq):d}'])
        rows.append([stat,label,year,TOTAL,f'{round(tq):d}'])

dst=os.path.join(REPO,'data','ammonium_nitrate_grade_by_checkpoint_6Y.csv')
csv.writer(open(dst,'w',encoding='utf-8',newline='')).writerows(rows)
print('wrote',dst,len(rows)-1,'rows')
