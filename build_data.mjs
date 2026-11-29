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

// ---- process stages ---------------------------------------------------------
// Each stage lists the HS codes tracked in this dataset that belong to it.
// A chemical can appear in more than one stage (e.g. HCl both leaches and strips).
const STAGES = [
  {
    id: 'blast',
    no: '0',
    title: 'เปิดหน้าเหมืองและเตรียมแร่',
    en: 'Overburden removal & comminution',
    lead: 'ปอกหน้าดิน ระเบิดหิน บดและคัดขนาด เพื่อให้เข้าถึงชั้นแร่',
    detail: 'แหล่งแร่หายากมี 2 แบบที่ต้องแยกกันตั้งแต่ขั้นนี้ — แหล่ง<strong>ดินเหนียวดูดซับไอออน</strong> (ion-adsorption clay) ซึ่งแร่หายากเกาะอยู่บนผิวดินเหนียวแบบหลวม ๆ ไม่ต้องระเบิด เจาะรูอัดสารละลายลงเนินเขาได้เลย กับแหล่ง<strong>หินแข็ง</strong> (bastnäsite/monazite) ที่ต้องระเบิดและบดก่อน แหล่งในเมียนมาเกือบทั้งหมดเป็นแบบแรก',
    hs: ['310230'],
    release: 'ฝุ่น ตะกอนแขวนลอย และการเปิดผิวแร่ซัลไฟด์ให้สัมผัสออกซิเจน ซึ่งเป็นจุดเริ่มของน้ำเหมืองเป็นกรดและการปลดปล่อยสารหนู',
  },
  {
    id: 'leach',
    no: '1A',
    title: 'ชะละลายในแหล่งแร่ (In-situ leaching)',
    en: 'ISL — ion-adsorption clay',
    route: 'เส้นทางดินเหนียว — วิธีที่ใช้ในเมียนมา',
    lead: 'อัดสารละลายเกลือลงเนินเขาผ่านรูเจาะ ให้ไอออนบวกไปแลกที่กับแร่หายากที่เกาะผิวดินเหนียว แล้วรองน้ำชะที่เชิงเขา',
    detail: 'หัวใจคือการ<strong>แลกเปลี่ยนไอออน</strong> — NH₄⁺ เข้าไปเบียดให้ RE³⁺ หลุดออกจากผิวดินเหนียว ใช้แอมโมเนียมซัลเฟตราว <strong>1–7 ตันต่อแร่หายากออกไซด์ 1 ตัน</strong> ซึ่งเป็นเหตุผลที่สารตัวนี้มีปริมาณการค้าสูงกว่าสารอื่นหลายเท่า สารที่เหลือค้างในดินและน้ำใต้ดินคือแอมโมเนียม-ไนโตรเจนและซัลเฟต',
    hs: ['310221', '282710', '283321', '283620'],
    release: 'แอมโมเนียม-ไนโตรเจน (NH₄⁺-N) ซัลเฟต และของแข็งละลายน้ำรวม (TDS) ปริมาณมหาศาล · ดินถล่มจากการอัดน้ำเข้าเนินเขา · <strong>การปลดปล่อยสารหนู</strong>จากการที่ไนโตรเจนขับให้ดินเข้าสู่สภาวะรีดิวซ์',
  },
  {
    id: 'flot',
    no: '1B',
    title: 'ลอยแร่ (Froth flotation)',
    en: 'Flotation — hard rock ore',
    route: 'เส้นทางหินแข็ง',
    lead: 'บดแร่เป็นผงละเอียด ผสมน้ำและสารเคมี เป่าฟองอากาศให้แร่หายากเกาะฟองลอยขึ้นมา แยกจากหินกาก',
    detail: 'ใช้สารสามกลุ่มทำงานร่วมกัน — <strong>collector</strong> ทำให้ผิวแร่หายากไม่ชอบน้ำจึงเกาะฟอง · <strong>depressant</strong> กดแร่กากพวกซิลิเกตและคาร์บอเนตไม่ให้ลอยตาม · <strong>frother</strong> ทำให้ฟองคงตัว นอกจากนี้ยังต้องปรับ pH ให้อยู่ในช่วงที่เหมาะกับ collector',
    hs: ['283911', '283919', '283539', '290519', '382312', '283620'],
    release: 'น้ำขุ่นจากกากแร่ที่มีสารอินทรีย์ตกค้าง · บ่อกักเก็บกากแร่ (tailings) ที่มีทอเรียมและยูเรเนียมเข้มข้นขึ้น',
  },
  {
    id: 'precip',
    no: '2',
    title: 'ตกตะกอนแร่หายากจากน้ำชะ',
    en: 'Precipitation of rare earth concentrate',
    lead: 'เติมสารตกตะกอนลงน้ำชะ ให้แร่หายากตกเป็นของแข็ง แล้วเผาเป็นออกไซด์รวม',
    detail: 'น้ำชะที่ได้จากขั้น 1A มีแร่หายากเจือจางมาก ต้องทำให้เข้มข้นด้วยการตกตะกอนเป็น <strong>rare earth oxalate</strong> หรือ <strong>carbonate</strong> ก่อน แล้วเผา (calcination) ให้กลายเป็นออกไซด์รวม ผลผลิตขั้นนี้คือ “หัวแร่” ที่ส่งออกได้ — <strong>ข้อมูลการค้าชี้ว่ากระบวนการในเมียนมาจบที่ขั้นนี้</strong> แล้วส่งหัวแร่ไปแยกธาตุที่จีน',
    hs: ['291711', '283699', '281410', '281420'],
    release: 'น้ำทิ้งที่มีออกซาเลตและแอมโมเนียตกค้าง · ออกซาเลตเป็นตัวละลายเหล็กออกไซด์ที่แรง จึงพาสารหนูที่เคยเกาะอยู่ออกมาด้วย',
  },
  {
    id: 'crack',
    no: '3',
    title: 'สลายโครงสร้างแร่',
    en: 'Cracking / decomposition',
    lead: 'ทำลายพันธะของแร่ด้วยกรดเข้มข้นหรือด่างที่อุณหภูมิสูง ให้แร่หายากละลายออกมาในรูปเกลือ',
    detail: 'มี 3 วิธีหลัก — <strong>เผากับกรดซัลฟิวริกเข้มข้น</strong> ที่ 200–500 °C ซึ่งปล่อย HF, SO₂ และ SiF₄ · <strong>ย่อยด้วยโซดาไฟ</strong> ที่ 140–180 °C ซึ่งแยกฟอสเฟตและทอเรียมออกเป็นตะกอนกัมมันตรังสี · <strong>คลอริเนชัน</strong> เปลี่ยนแร่เป็นคลอไรด์ ขั้นนี้เป็นจุดที่ทอเรียมและยูเรเนียมถูกแยกออกมากองรวมกันเป็นกากกัมมันตรังสี',
    hs: ['280700', '281511', '281512', '280610', '280110'],
    release: 'ก๊าซกรด HF, SO₂, SO₃, SiF₄ · น้ำเสียกรด/ด่างจัด · <strong>กากกัมมันตรังสี</strong>ที่มีทอเรียม-232 และยูเรเนียม-238 พร้อมลูกหลานอย่างเรเดียม-226 และเรดอน-222',
  },
  {
    id: 'sep',
    no: '4',
    title: 'แยกธาตุด้วยตัวทำละลาย',
    en: 'Solvent extraction (SX)',
    lead: 'แยกธาตุหายาก 15–17 ตัวออกจากกันทีละตัว ด้วยการสกัดระหว่างน้ำกับตัวทำละลายอินทรีย์ซ้ำหลายร้อยถึงหลายพันรอบ',
    detail: 'ธาตุหายากมีสมบัติทางเคมีใกล้เคียงกันมากจนแยกยากที่สุดในอุตสาหกรรมโลหะ ต้องใช้ขั้นตอนสกัด (stage) ต่อกันเป็นหลายร้อยถึงหลายพันขั้น ตัวสกัดที่ใช้มากที่สุดคือ <strong>P507</strong> และ <strong>D2EHPA</strong> ละลายในเคโรซีน แล้วใช้กรดไฮโดรคลอริก strip ธาตุกลับออกมา ก่อนตกตะกอนด้วยกรดออกซาลิกอีกครั้ง',
    hs: ['291990', '280610', '291711'],
    release: 'ตัวทำละลายอินทรีย์และเคโรซีนระเหย · น้ำเสียที่มีคลอไรด์เข้มข้นสูงมาก · ของเสียอินทรีย์ที่ย่อยสลายยาก',
  },
  {
    id: 'metal',
    no: '5',
    title: 'ถลุงเป็นโลหะ',
    en: 'Metal production',
    lead: 'เปลี่ยนออกไซด์บริสุทธิ์เป็นโลหะ ด้วยการแยกสลายในเกลือหลอมเหลวหรือรีดิวซ์ด้วยโลหะ',
    detail: 'วิธีหลักคือ <strong>molten salt electrolysis</strong> — ละลาย REF₃ ปราศจากน้ำในอ่าง LiF–BaF₂–CaF₂ ที่ราว 1,000 °C แล้วจ่ายไฟฟ้า อีกวิธีคือ <strong>metallothermic reduction</strong> ใช้แคลเซียมหรือลิเทียมเป็นตัวรีดิวซ์ ขั้นนี้ต้องเตรียมฟลูออไรด์ปราศจากน้ำก่อน จึงต้องใช้ HF และฟลูออร์สปาร์',
    hs: ['281111', '252921', '252922'],
    release: 'ไฮโดรเจนฟลูออไรด์ · <strong>เพอร์ฟลูออโรคาร์บอน (CF₄, C₂F₆)</strong> ซึ่งเป็นก๊าซเรือนกระจกที่มีศักยภาพทำให้โลกร้อนสูงกว่า CO₂ หลายพันเท่า · ฝุ่นเกลือฟลูออไรด์',
  },
  {
    id: 'waste',
    no: '—',
    title: 'ของเสียและมลพิษที่ตามมา',
    en: 'Waste streams & contaminants',
    lead: 'สารที่ไม่ได้ถูกเติมเข้าไป แต่ถูกปลดปล่อยออกจากตัวแร่เอง — และมักเป็นตัวที่ตรวจพบในลำน้ำท้ายเหมือง',
    detail: '<strong>โลหะหนัก:</strong> สารหนู (As) ตะกั่ว แคดเมียม แมงกานีส นิกเกิล พลวง · <strong>กัมมันตรังสีธรรมชาติ:</strong> ทอเรียม-232 ยูเรเนียม-238 เรเดียม-226 เรดอน-222 ตะกั่ว-210 · <strong>สารอนินทรีย์:</strong> ฟลูออไรด์ ซัลเฟต แอมโมเนียม-ไนโตรเจน · <strong>น้ำเหมืองเป็นกรด</strong> จากการออกซิไดซ์ไพไรต์และอาร์เซโนไพไรต์<br><br>สารหนูไม่ได้ถูก “สร้าง” ขึ้นมา แต่มีอยู่แล้วในแร่อาร์เซโนไพไรต์ (FeAsS) และที่ดูดซับอยู่บนผิวเหล็กออกไซด์ในดิน สารเคมีในขั้นตอนข้างบนทำหน้าที่ปลดล็อกให้มันหลุดลงน้ำ ผ่าน 5 กลไก คือ แย่งตำแหน่งดูดซับ ละลายตัวพา ออกซิไดซ์แร่ซัลไฟด์ เปลี่ยน pH และสร้างสารประกอบเชิงซ้อน',
    hs: ['283711'],
    hsNote: 'โซเดียมไซยาไนด์ไม่ใช่สารของกระบวนการแร่หายาก แต่รวมไว้เพราะเหมืองทองที่ใช้สารนี้มักอยู่ในพื้นที่เดียวกันและปล่อยลงลำน้ำสายเดียวกัน',
    release: '',
  },
];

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
  stages: STAGES,
};

// Sanity-check: every HS code referenced by a stage must exist in the dataset.
for (const s of STAGES) {
  for (const hs of s.hs) {
    if (!byHs.has(hs)) throw new Error(`stage "${s.id}" references unknown HS ${hs}`);
  }
}
const covered = new Set(STAGES.flatMap((s) => s.hs));
const orphans = [...byHs.keys()].filter((hs) => !covered.has(hs));
if (orphans.length) console.warn('WARNING: HS codes not placed in any stage:', orphans.join(', '));

const json = JSON.stringify(out);
fs.writeFileSync('data.json', json);

// Inline the data and the shared stylesheet into each page, so every page is
// self-contained and works when opened straight from disk (file://), where a
// relative fetch() or <link> may not resolve. style.css stays the only source
// to edit; data.json stays published for reuse.
const reData = /(<script id="appdata" type="application\/json">)[\s\S]*?(<\/script>)/;
const reCss = /(<style id="appcss">)[\s\S]*?(<\/style>)/;
const css = fs.readFileSync('style.css', 'utf8').trim();

for (const htmlPath of ['index.html', 'process.html']) {
  if (!fs.existsSync(htmlPath)) continue;
  let html = fs.readFileSync(htmlPath, 'utf8');
  if (!reData.test(html)) throw new Error('appdata script block not found in ' + htmlPath);
  if (!reCss.test(html)) throw new Error('appcss style block not found in ' + htmlPath);
  html = html.replace(reData, (_m, a, b) => a + json.replace(/</g, '\\u003c') + b);
  html = html.replace(reCss, (_m, a, b) => a + '\n' + css + '\n' + b);
  fs.writeFileSync(htmlPath, html);
  console.log('injected data + css into', htmlPath);
}

console.log('chemicals:', chemicals.length, '| with port detail:', chemicals.filter((c) => c.ports).length);
console.log('data.json bytes:', fs.statSync('data.json').size);
