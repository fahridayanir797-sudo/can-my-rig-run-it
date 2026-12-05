// Ortak analiz motoru (background.js ve popup.js tarafından kullanılır)

const LEGACY_HARDWARE = {
  apu:   { label: 'Düşük / APU (Ryzen 3 3250U, Vega 3)', short: 'APU',          score: 1.3,  hardTip: '720p Low ve Lossless Scaling önerilir', yesTip: '720p Low ve Lossless Scaling önerilir' },
  entry: { label: 'Giriş (GTX 1050 Ti / RX 560)',        short: 'GTX 1050 Ti',  score: 2.25, hardTip: 'Düşük ayar ve FSR / Lossless Scaling önerilir', yesTip: '1080p Low ayar önerilir' },
  mid:   { label: 'Orta (GTX 1650)',                     short: 'GTX 1650',     score: 3,    hardTip: 'Düşük ayar ve FSR / DLSS benzeri ölçekleme önerilir', yesTip: '' },
  high:  { label: 'Üst (RTX 3060)',                      short: 'RTX 3060',     score: 4,    hardTip: 'Orta ayar ve DLSS / FSR önerilir', yesTip: '' },
  ultra: { label: 'Çok üst (RTX 4070 ve üzeri)',         short: 'RTX 4070+',    score: 5,    hardTip: 'Ayarları düşürmek yeterli olur', yesTip: '' }
};

export const RAM_OPTIONS = [4, 8, 16, 32];

// Yaklaşık performans skorları (1 = entegre grafik ... 5 = üst seviye)
const NV = {
  1030: 1.5, 1050: 2, 1060: 3, 1070: 4, 1080: 4.5,
  1630: 2.5, 1650: 3, 1660: 3.5,
  750: 2, 760: 2.5, 770: 3, 780: 3.5,
  950: 2.5, 960: 2.75, 970: 3.5, 980: 4,
  650: 1.5, 660: 2.5, 670: 3, 680: 3,
  550: 1.5, 560: 2, 570: 2.5, 580: 3,
  2050: 3.5, 2060: 4, 2070: 4.5, 2080: 5,
  3050: 3.5, 3060: 4, 3070: 4.5, 3080: 5, 3090: 5,
  4050: 4, 4060: 4.5, 4070: 5, 4080: 5, 4090: 5,
  5050: 4.5, 5060: 5, 5070: 5, 5080: 5, 5090: 5
};
const RX = {
  460: 2, 470: 3, 480: 3, 550: 2, 560: 2, 570: 3, 580: 3, 590: 3.5,
  5500: 3.5, 5600: 4, 5700: 4.5,
  6400: 2.5, 6500: 3, 6600: 4.5, 6650: 4.5, 6700: 5, 6750: 5, 6800: 5, 6900: 5, 6950: 5,
  7600: 4.5, 7700: 5, 7800: 5, 7900: 5, 9060: 5, 9070: 5
};
const RSERIES = { 250: 1.5, 260: 2, 270: 2.5, 280: 3, 290: 3.5, 380: 3, 390: 3.5 };
const ARC = { 380: 2.5, 580: 3.5, 750: 4, 770: 4.5 };

const bump = (s, suffix) => (suffix ? Math.min(5, s + 0.25) : s);
const fmt = n => String(Math.round(n * 10) / 10);

function splitSections(text) {
  const re = /(minimum|minimal|asgari|en az|recommended|önerilen|tavsiye edilen)/gi;
  const marks = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    marks.push({
      idx: m.index,
      end: m.index + m[0].length,
      type: /^(recommended|önerilen|tavsiye)/i.test(m[0]) ? 'rec' : 'min'
    });
  }
  if (!marks.length) return { min: text, rec: '' };
  let min = text.slice(0, marks[0].idx);
  let rec = '';
  marks.forEach((mk, i) => {
    const seg = text.slice(mk.end, i + 1 < marks.length ? marks[i + 1].idx : text.length);
    if (mk.type === 'rec') rec += ' ' + seg;
    else min += ' ' + seg;
  });
  return { min, rec };
}

function findRam(text) {
  if (!text) return null;
  const patterns = [
    /(\d{1,3}(?:[.,]\d)?)\s*(gb|gib|mb|g)\b\s*(?:of\s+)?(?:system\s+|dual[- ]channel\s+)?(?:ram|memory|bellek|sistem belleği)/gi,
    /(?<!video |graphics |dedicated |gpu |vram )(?:\bram|memory|bellek(?: \(ram\))?|sistem belleği)\s*[:\-–]?\s*(?:min(?:imum)?\.?\s*)?(\d{1,3}(?:[.,]\d)?)\s*(gb|gib|mb|g)\b/gi
  ];
  const found = [];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      let v = parseFloat(m[1].replace(',', '.'));
      if (/^mb$/i.test(m[2])) v = v / 1024;
      if (v >= 0.5 && v <= 256) found.push({ idx: m.index, v });
    }
  }
  if (!found.length) return null;
  found.sort((a, b) => a.idx - b.idx);
  return Math.round(found[0].v * 10) / 10;
}

function findGpu(text) {
  if (!text) return null;
  const out = [];
  const add = (name, score) => {
    if (score != null) out.push({ name: name.replace(/\s+/g, ' ').trim(), score });
  };
  let m;

  const nv = /\b(GTX|RTX|GT)\s?-?(\d{3,4})\s?(Ti|SUPER)?/gi;
  while ((m = nv.exec(text)) !== null) {
    const prefix = m[1].toUpperCase();
    const n = parseInt(m[2], 10);
    let s = prefix === 'GT' ? (n === 1030 ? 1.5 : 1) : NV[n];
    if (s != null) add(`${prefix} ${n}${m[3] ? ' ' + m[3] : ''}`, bump(s, m[3]));
  }

  const mx = /\bMX\s?(\d{3})\b/gi;
  while ((m = mx.exec(text)) !== null) add(`MX${m[1]}`, 1.5);

  const rx = /\bRX\s?-?(\d{3,4})\s?(XTX|XT|GRE)?/gi;
  while ((m = rx.exec(text)) !== null) {
    const s = RX[parseInt(m[1], 10)];
    if (s != null) add(`RX ${m[1]}${m[2] ? ' ' + m[2] : ''}`, bump(s, m[2]));
  }

  const rs = /\bR([579])\s?(\d{3})\b/gi;
  while ((m = rs.exec(text)) !== null) {
    const s = RSERIES[parseInt(m[2], 10)] ?? ({ 5: 1.5, 7: 2, 9: 3 }[m[1]]);
    add(`R${m[1]} ${m[2]}`, s);
  }

  const hd = /Radeon\s?HD\s?(\d{4})/gi;
  while ((m = hd.exec(text)) !== null) {
    const n = parseInt(m[1], 10);
    const s = n >= 7000 ? (n >= 7850 ? 3 : 2) : n >= 6000 ? 2 : n >= 5000 ? 1.5 : 1;
    add(`Radeon HD ${n}`, s);
  }

  const vega = /\bVega\s?(\d{1,2})\b/gi;
  while ((m = vega.exec(text)) !== null) add(`Vega ${m[1]}`, parseInt(m[1], 10) >= 56 ? 4.5 : 1.2);

  const intel = /\b(?:Intel\s?)?(?:UHD|Iris(?:\s?Xe)?|HD)\s?Graphics(?:\s?\d{3,4})?|\bIntel\s?HD\b/gi;
  while ((m = intel.exec(text)) !== null) add('Intel entegre grafik', 1);

  const arc = /\bArc\s?A(\d{3})\b/gi;
  while ((m = arc.exec(text)) !== null) add(`Arc A${m[1]}`, ARC[parseInt(m[1], 10)]);

  if (!out.length) return null;
  // "X veya Y" gibi alternatiflerde en düşük kart yeterlidir
  out.sort((a, b) => a.score - b.score);
  return out[0];
}

const isIntegratedName = name =>
  /^Vega \d{1,2}$/.test(name) || name === 'Intel entegre grafik' || /^Entegre grafik/.test(name);

// Kullanıcının yazdığı ekran kartı / işlemci metninden grafik gücünü çıkarır
export function resolveUserGpu(profile) {
  const g = String((profile && profile.gpu) || '').trim();
  const c = String((profile && profile.cpu) || '').trim();

  if (g) {
    const r = findGpu(g);
    if (r) return { name: r.name, score: r.score, integrated: isIntegratedName(r.name) && r.score < 1.6 };
    if (/(uhd|iris|hd)\s?\d{3,4}|hd graphics|entegre|integrated|igpu|apu|vega/i.test(g)) {
      return { name: g, score: 1.2, integrated: true };
    }
    return null;
  }

  if (c) {
    const ryzen = /ryzen\s?[3579]\s?(\d{4})([a-z]*)/i.exec(c);
    if (ryzen) {
      const suffix = ryzen[2].toUpperCase();
      if (/^(G|GE|GT)$/.test(suffix)) return { name: `Entegre grafik (${c})`, score: 1.5, integrated: true, assumed: true };
      if (/^(U|H|HS|HX)$/.test(suffix)) return { name: `Entegre grafik (${c})`, score: 1.3, integrated: true, assumed: true };
      return null;
    }
    const intel = /\bi[3579][- ]?(\d{4,5})([a-z]*)/i.exec(c);
    if (intel && !/F/i.test(intel[2])) {
      return { name: `Entegre grafik (${c})`, score: 1, integrated: true, assumed: true };
    }
  }
  return null;
}

function tipsFor(score, integrated) {
  if (integrated || score < 1.6) {
    const t = '720p Low ve Lossless Scaling önerilir';
    return { hard: t, yes: t };
  }
  if (score < 2.6) return { hard: 'Düşük ayar ve FSR / Lossless Scaling önerilir', yes: '1080p Low ayar önerilir' };
  if (score < 3.6) return { hard: 'Düşük ayar ve FSR / DLSS benzeri ölçekleme önerilir', yes: '' };
  if (score < 4.6) return { hard: 'Orta ayar ve DLSS / FSR önerilir', yes: '' };
  return { hard: 'Ayarları düşürmek yeterli olur', yes: '' };
}

export function analyze(text, profile) {
  const ramUser = Number(profile && profile.ram);
  let userGpu = resolveUserGpu(profile);

  // Eski sürümde kaydedilmiş sınıf profili varsa onu da destekle
  const legacy = profile && profile.hardware && LEGACY_HARDWARE[profile.hardware];
  if (!userGpu && legacy && !(profile.gpu || profile.cpu)) {
    userGpu = { name: legacy.short, score: legacy.score, integrated: profile.hardware === 'apu' };
  }

  const hasHardwareInfo = !!(profile && (profile.gpu || profile.cpu || legacy));
  const hardwareLabel = [profile && profile.cpu, profile && profile.gpu].filter(Boolean).join(' + ');
  const base = { timestamp: Date.now(), hardwareLabel, ramUser };

  if (!ramUser || !hasHardwareInfo) {
    return {
      ...base, level: 'noprofile', title: 'Profil eksik', tip: '',
      headline: 'Önce donanım profilini kaydet: eklenti simgesine tıkla, ekran kartını / işlemcini yaz, RAM\'ini seçip Kaydet\'e bas.',
      warnings: [], notes: [], ram: null, gpu: null
    };
  }

  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  const sections = splitSections(clean);
  let ramMin = findRam(sections.min);
  let ramRec = findRam(sections.rec);
  let gpuMin = findGpu(sections.min);
  let gpuRec = findGpu(sections.rec);
  const warnings = [];
  const notes = [];

  if (ramMin == null && !gpuMin && (ramRec != null || gpuRec)) {
    ramMin = ramRec; gpuMin = gpuRec; ramRec = null; gpuRec = null;
    notes.push('Minimum bölümü bulunamadı; metindeki gereksinimler baz alındı.');
  }

  if (ramMin == null && !gpuMin) {
    return {
      ...base, level: 'unknown', title: 'Analiz edilemedi', tip: '',
      headline: 'Analiz Sonucu: Seçilen metinde RAM veya ekran kartı bilgisi bulunamadı.',
      warnings: [],
      notes: ['"8 GB RAM" ve "GTX 1050 Ti" gibi ifadeler içeren gereksinim bölümünü seç.'],
      ram: null, gpu: null
    };
  }

  const canCompareGpu = !!(gpuMin && userGpu);
  if (ramMin == null && !canCompareGpu) {
    return {
      ...base, level: 'unknown', title: 'Analiz edilemedi', tip: '',
      headline: 'Analiz Sonucu: Yazdığın ekran kartı tanınamadı, karşılaştırma yapılamadı.',
      warnings: [],
      notes: ['Profilde ekran kartını "GTX 1650", "RX 580" veya "Vega 3" gibi yaz.'],
      ram: null, gpu: null
    };
  }

  const PAGEFILE = 'Bellek darboğazı yaşanabilir, sanal bellek (pagefile) gerekebilir.';
  const isApu = !!(userGpu && userGpu.integrated);
  const tips = userGpu ? tipsFor(userGpu.score, isApu) : { hard: 'Düşük ayar önerilir', yes: '' };
  let rank = 0;
  const causes = [];
  let ramStatus = 'unknown';
  let gpuStatus = 'unknown';

  if (userGpu && userGpu.assumed) {
    notes.push('Ekran kartı yazılmadığı için işlemcine göre entegre grafik varsayıldı.');
  }

  // RAM kıyaslaması
  if (ramMin != null) {
    if (ramUser < ramMin) {
      ramStatus = 'fail'; rank = 2; causes.push('RAM yetersiz');
      warnings.push(`${PAGEFILE} Oyun en az ${fmt(ramMin)} GB RAM istiyor, sende ${ramUser} GB var.`);
      if (isApu) warnings.push('Entegre grafik, ekran belleği için sistem RAM\'ini paylaşır; boşta kalan bellek daha da azalır.');
    } else if (ramUser === ramMin) {
      ramStatus = 'edge';
      warnings.push(`${PAGEFILE} RAM miktarın minimum gereksinimle aynı (${ramUser} GB).`);
      if (isApu) {
        rank = Math.max(rank, 1);
        warnings.push('Entegre grafik, ekran belleği için sistem RAM\'ini paylaşır; boşta kalan bellek daha da azalır.');
      }
    } else {
      ramStatus = 'ok';
      if (ramRec != null && ramUser < ramRec) {
        notes.push(`Önerilen RAM ${fmt(ramRec)} GB; sende ${ramUser} GB var, ayarları düşük tut.`);
      }
    }
  } else {
    notes.push('Metinde RAM bilgisi bulunamadı; yalnızca ekran kartı karşılaştırıldı.');
  }

  // Ekran kartı kıyaslaması
  if (canCompareGpu) {
    const diff = userGpu.score - gpuMin.score;
    if (diff < -1) {
      gpuStatus = 'fail'; rank = 2; causes.push('Ekran kartı yetersiz');
      warnings.push(`Gereken ekran kartı (${gpuMin.name}) sistemin çok üzerinde.`);
    } else if (diff < 0) {
      gpuStatus = 'weak'; rank = Math.max(rank, 1);
      warnings.push(`Ekran kartın minimum gereksinimin (${gpuMin.name}) biraz altında; düşük çözünürlük ve ayar gerekir.`);
    } else if (diff < 0.5) {
      gpuStatus = 'edge';
      notes.push(`Ekran kartın minimum gereksinime (${gpuMin.name}) yakın; düşük ayarla oynanır.`);
    } else {
      gpuStatus = 'ok';
    }
  } else if (gpuMin && !userGpu) {
    notes.push('Yazdığın ekran kartı tanınamadı (örn. "GTX 1650", "RX 580"); yalnızca RAM karşılaştırıldı.');
  } else {
    notes.push('Metinde ekran kartı tanınamadı; yalnızca RAM karşılaştırıldı.');
  }

  const hasRec = ramRec != null || !!gpuRec;
  const meetsRec = hasRec &&
    (ramRec == null || ramUser >= ramRec) &&
    (!gpuRec || (userGpu && userGpu.score >= gpuRec.score));

  let level, title, tip = '';
  if (rank === 2) {
    level = 'no'; title = 'Yetersiz Donanım'; tip = causes.join(' / ');
  } else if (rank === 1) {
    level = 'hard'; title = 'Zorlar'; tip = tips.hard;
  } else {
    level = 'yes'; title = 'Çalıştırır';
    if (meetsRec) notes.push('Önerilen gereksinimleri de karşılıyor.');
    else tip = tips.yes;
  }

  const headline = `Analiz Sonucu: ${title}${tip ? ` (${level === 'yes' ? 'Ancak ' : ''}${tip})` : ''}`;

  return {
    ...base, level, title, tip, headline, warnings, notes,
    ram: ramMin != null ? { user: ramUser, min: ramMin, rec: ramRec, status: ramStatus } : null,
    gpu: canCompareGpu ? {
      userName: userGpu.name, user: userGpu.score,
      min: gpuMin, rec: gpuRec, status: gpuStatus
    } : null
  };
}
