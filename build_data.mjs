// Builds data.json for the web dashboard from the two source CSVs.
// Run: node build_data.mjs
import fs from 'node:fs';

const YEARS = ['2564', '2565', '2566', '2567', '2568', '2569 (ม.ค.-ต.ค.)'];
const YLABEL = ['2564', '2565', '2566', '2567', '2568', '2569*'];

function parseCsv(path) {
  const txt = fs.readFileSync(path, 'utf8').replace(/^﻿/, '').trim();
  const lines = txt.split(/\r?\n/);
  const head = lines[0].split(',');
  return lines.slice(1).map((l) => {
    const cells = l.split(',');
    const o = {};
    head.forEach((h, i) => (o[h] = cells[i]));
    return o;
  });
}

const main = parseCsv('data/rare_earth_chemicals_TH_exports_5Y.csv');
const ports = parseCsv('data/myanmar_by_border_checkpoint_6Y.csv');

// ---- roles: why each chemical matters in rare-earth mining -------------------
const ROLE = {
  '310221': 'ตัวชะละลายหลักของเหมือง ion-adsorption clay (in-situ leaching) ใช้ 1–7 ตันต่อ REO 1 ตัน',
  '282710': 'ตัวชะละลายทางเลือกแทนแอมโมเนียมซัลเฟต ให้ประสิทธิภาพสูงกว่าแต่ตกค้างเป็นคลอไรด์',
  '283620': 'ปรับ pH ของน้ำชะ และใช้เป็น depressant ในการลอยแร่',
  '281410': 'ตกตะกอนแร่หายากจากน้ำชะ และปรับ pH',
  '281420': 'ตกตะกอนแร่หายากจากน้ำชะ และปรับ pH (รูปสารละลาย)',
  '283321': 'ตัวชะละลายทางเลือกที่ปล่อยไนโตรเจนต่ำกว่าแอมโมเนียมซัลเฟต',
  '291711': 'ตกตะกอนแร่หายากในรูป rare earth oxalate ก่อนเผาเป็นออกไซด์',
  '283699': 'แอมโมเนียมไบคาร์บอเนตใช้ตกตะกอนแร่หายากจากน้ำชะ',
  '283911': 'Depressant ในการลอยแร่ กดแร่กากพวกซิลิเกต',
  '283919': 'Depressant ในการลอยแร่ กดแร่กากพวกซิลิเกต',
  '310230': 'ส่วนผสมวัตถุระเบิด ANFO สำหรับเปิดหน้าเหมืองหินแข็ง',
  '280700': 'สลายโครงสร้างแร่ด้วยการเผากับกรด (sulfuric acid baking) ที่ 200–500°C',
  '280610': 'ชะละลายแร่และ stripping ในขั้นสกัดแยกด้วยตัวทำละลาย',
  '281511': 'Alkaline cracking สลายโครงสร้างโมนาไซต์ที่ 140–180°C',
  '281512': 'Alkaline cracking สลายโครงสร้างโมนาไซต์ที่ 140–180°C',
  '281111': 'เตรียม REF3 ปราศจากน้ำสำหรับการถลุงด้วยเกลือหลอมเหลว',
  '291990': 'ตัวสกัด (extractant) D2EHPA / P507 / TBP ในขั้นแยกธาตุด้วยตัวทำละลาย',
  '283539': 'Dispersant และ depressant ในการลอยแร่',
  '252921': 'แหล่งแคลเซียมฟลูออไรด์สำหรับอ่างเกลือหลอมเหลว',
  '252922': 'แหล่งแคลเซียมฟลูออไรด์เกรดกรดสำหรับผลิต HF',
  '280110': 'Chlorination cracking สลายแร่เป็นคลอไรด์',
  '290519': 'Frother (MIBC) ในการลอยแร่ — พิกัดกว้าง รวมสารอื่นจำนวนมาก',
  '382312': 'Collector ในการลอยแร่ (sodium oleate)',
  '283711': 'ใช้ในเหมืองทองที่อยู่ร่วมพื้นที่กับเหมืองแร่หายาก ไม่ใช่สารของกระบวนการแร่หายากเอง',
};

// ---- arsenic-mobilisation mechanism ----------------------------------------
const ARSENIC = {
  '310221': { level: 3, how: 'NH4+ ตกค้างขับให้ดินเข้าสู่สภาวะรีดิวซ์ ละลายเหล็กออกไซด์ที่ตรึงสารหนู + ซัลเฟตแย่งตำแหน่งดูดซับ' },
  '282710': { level: 3, how: 'กลไกเดียวกับแอมโมเนียมซัลเฟต ผ่าน NH4+ ที่ตกค้างในดิน' },
  '283911': { level: 3, how: 'ซิลิเกตแย่งตำแหน่งดูดซับของอาร์เซเนตบนผิวเหล็กออกไซด์โดยตรง' },
  '283919': { level: 3, how: 'ซิลิเกตแย่งตำแหน่งดูดซับของอาร์เซเนตบนผิวเหล็กออกไซด์โดยตรง' },
  '283620': { level: 3, how: 'ยก pH เกิน 8.5 ทำให้ผิวเหล็กออกไซด์มีประจุลบและผลักอาร์เซเนตออก + คาร์บอเนตแย่งตำแหน่งดูดซับ' },
  '291711': { level: 2, how: 'ออกซาเลตเป็น Fe(III) chelator ที่แรง ละลายเหล็กออกไซด์อสัณฐานทั้งก้อน' },
  '310230': { level: 2, how: 'ไนเตรตออกซิไดซ์อาร์เซโนไพไรต์ และการระเบิดเปิดหน้าแร่ให้สัมผัสอากาศ' },
  '281410': { level: 2, how: 'ยก pH และเติมไนโตรเจนที่นำไปสู่สภาวะรีดิวซ์' },
  '281420': { level: 2, how: 'ยก pH และเติมไนโตรเจนที่นำไปสู่สภาวะรีดิวซ์' },
  '283699': { level: 2, how: 'คาร์บอเนตแย่งตำแหน่งดูดซับและยก pH' },
  '283321': { level: 1, how: 'ซัลเฟตแย่งตำแหน่งดูดซับได้บ้าง แต่ไม่เติมไนโตรเจน' },
  '280700': { level: 2, how: 'ลด pH ต่ำกว่า 4 ละลายเหล็ก/แมงกานีสออกไซด์ที่ตรึงสารหนู' },
  '280610': { level: 2, how: 'ลด pH ต่ำกว่า 4 ละลายเหล็ก/แมงกานีสออกไซด์ที่ตรึงสารหนู' },
  '281511': { level: 2, how: 'ยก pH สูงมาก ทำให้อาร์เซเนตหลุดจากผิวเหล็กออกไซด์' },
  '281512': { level: 2, how: 'ยก pH สูงมาก ทำให้อาร์เซเนตหลุดจากผิวเหล็กออกไซด์' },
  '283539': { level: 3, how: 'ฟอสเฟตเป็น chemical analogue ของอาร์เซเนต แย่งตำแหน่งดูดซับได้แรงที่สุด' },
  '291990': { level: 2, how: 'เอสเทอร์ฟอสฟอริกสลายตัวให้ฟอสเฟตที่แย่งตำแหน่งดูดซับของอาร์เซเนต' },
  '283711': { level: 3, how: 'ไซยาไนด์เกิดสารประกอบเชิงซ้อน thioarsenite ละลายอาร์เซโนไพไรต์ในสภาวะด่าง' },
  '280110': { level: 1, how: 'ออกซิไดซ์แร่ซัลไฟด์' },
  '281111': { level: 0, how: '' },
  '252921': { level: 0, how: '' },
  '252922': { level: 0, how: '' },
  '290519': { level: 0, how: '' },
  '382312': { level: 0, how: '' },
};

// ---- assemble ---------------------------------------------------------------
const byHs = new Map();
for (const r of main) {
  const hs = r.HSCode;
  if (!byHs.has(hs)) {
    byHs.set(hs, {
      hs,
      th: r['สารเคมี'],
      en: r.Chemical_EN,
      group: r['กลุ่มการใช้งาน'],
      role: ROLE[hs] || '',
      arsenic: ARSENIC[hs] || { level: 0, how: '' },
      worldV: Array(6).fill(0),
      worldQ: Array(6).fill(0),
      mmV: Array(6).fill(0),
      mmQ: Array(6).fill(0),
      mmShare: Array(6).fill(0),
      ports: null,
    });
  }
  const i = YEARS.indexOf(r['ปี_พ.ศ.']);
  if (i < 0) continue;
  const c = byHs.get(hs);
  c.worldV[i] = +r['มูลค่าส่งออกทั่วโลก_บาท'] || 0;
  c.worldQ[i] = +r['ปริมาณทั่วโลก_กก'] || 0;
  c.mmV[i] = +r['มูลค่าไปเมียนมา_บาท'] || 0;
  c.mmQ[i] = +r['ปริมาณไปเมียนมา_กก'] || 0;
  c.mmShare[i] = +r['สัดส่วนเมียนมา_ร้อยละ'] || 0;
}

// Raw channels as they appear in the CSV (kept verbatim for the table view).
const RAW_CHANNELS = [
  'ระนอง', 'แม่สอด', 'แม่ฮ่องสอน', 'สังขละบุรี', 'แม่สาย',
  'เชียงแสน', 'เชียงดาว', 'ประจวบคีรีขันธ์', 'ช่องทางอื่น (ทางเรือ/อากาศ/ด่านอื่น)',
];
// Display series for the stacked chart: fixed order, fixed colour per entity,
// capped at 7 so every pair clears the CVD gates (see README § สีและการเข้าถึง).
const CHANNEL_ORDER = RAW_CHANNELS;
const DISPLAY_SERIES = [
  { key: 'ระนอง', label: 'ด่านระนอง', members: ['ระนอง'] },
  { key: 'แม่สอด', label: 'ด่านแม่สอด', members: ['แม่สอด'] },
  { key: 'แม่ฮ่องสอน', label: 'ด่านแม่ฮ่องสอน', members: ['แม่ฮ่องสอน'] },
  { key: 'สังขละบุรี', label: 'ด่านสังขละบุรี', members: ['สังขละบุรี'] },
  { key: 'แม่สาย', label: 'ด่านแม่สาย', members: ['แม่สาย'] },
  { key: 'ด่านชายแดนอื่น', label: 'ด่านชายแดนอื่น (เชียงแสน/เชียงดาว/ประจวบฯ)', members: ['เชียงแสน', 'เชียงดาว', 'ประจวบคีรีขันธ์'] },
  { key: 'ช่องทางอื่น', label: 'ช่องทางอื่น (ทางเรือ/อากาศ/ด่านภายใน)', members: ['ช่องทางอื่น (ทางเรือ/อากาศ/ด่านอื่น)'] },
];

for (const r of ports) {
  const hs = r.HSCode;
  const c = byHs.get(hs);
  if (!c) continue;
  const ch = r['ด่านศุลกากร'];
  if (ch === 'รวมส่งออกไปเมียนมาทั้งหมด') continue;
  const i = YEARS.indexOf(r['ปี_พ.ศ.']);
  if (i < 0) continue;
  if (!c.ports) {
    c.ports = {};
    for (const k of CHANNEL_ORDER) c.ports[k] = { v: Array(6).fill(0), q: Array(6).fill(0) };
  }
  if (!c.ports[ch]) continue;
  c.ports[ch].v[i] = +r['มูลค่า_บาท'] || 0;
  c.ports[ch].q[i] = +r['ปริมาณ_กก'] || 0;
}

// Roll the raw channels up into the capped display series.
for (const c of byHs.values()) {
  if (!c.ports) continue;
  c.series = DISPLAY_SERIES.map((s) => {
    const v = Array(6).fill(0);
    const q = Array(6).fill(0);
    for (const m of s.members) {
      const src = c.ports[m];
      if (!src) continue;
      for (let i = 0; i < 6; i++) { v[i] += src.v[i]; q[i] += src.q[i]; }
    }
    return { key: s.key, label: s.label, v, q };
  });
}

const chemicals = [...byHs.values()].sort((a, b) => {
  const am = Math.max(...a.mmV), bm = Math.max(...b.mmV);
  return bm - am;
});

const out = {
  meta: {
    title: 'สถิติการส่งออกสารเคมีที่ใช้ในเหมืองแร่หายากจากไทยไปเมียนมา',
    source: 'ศูนย์เทคโนโลยีสารสนเทศและการสื่อสาร สำนักงานปลัดกระทรวงพาณิชย์ โดยความร่วมมือจากกรมศุลกากร',
    sourceUrl: 'https://tradereport.moc.go.th/th',
    hsVersion: 'HS2022 (ปีพิกัดศุลกากร 2022)',
    retrieved: '2569-11-29',
    note2569: 'ข้อมูลปี 2569 ครอบคลุมเดือน ม.ค.–ต.ค. เท่านั้น',
    channelOrder: CHANNEL_ORDER,
  },
  years: YLABEL,
  yearsFull: YEARS,
  chemicals,
};

const json = JSON.stringify(out);
fs.writeFileSync('docs/data.json', json);

// Inject the same payload into index.html so the page also works from file://.
const htmlPath = 'docs/index.html';
if (fs.existsSync(htmlPath)) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const re = /(<script id="appdata" type="application\/json">)[\s\S]*?(<\/script>)/;
  if (!re.test(html)) throw new Error('appdata script block not found in index.html');
  fs.writeFileSync(htmlPath, html.replace(re, (_m, a, b) => a + json.replace(/</g, '\\u003c') + b));
  console.log('injected into', htmlPath);
}

console.log('chemicals:', chemicals.length, '| with port detail:', chemicals.filter((c) => c.ports).length);
console.log('data.json bytes:', fs.statSync('docs/data.json').size);
