import { analyze, resolveUserGpu, RAM_OPTIONS } from './analyzer.js';

const $ = id => document.getElementById(id);
const cpuInput = $('cpu');
const gpuInput = $('gpu');
const ramSelect = $('ram');

function flash(el, msg, ms = 2500) {
  el.textContent = msg;
  clearTimeout(el._t);
  el._t = setTimeout(() => (el.textContent = ''), ms);
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function meter({ label, valueText, user, min, rec, max, status }) {
  const wrap = el('div', 'meter');
  const head = el('div', 'meter-head');
  head.append(el('span', 'meter-label', label), el('span', 'meter-val', valueText));
  const track = el('div', 'track');
  const fill = el('div', `fill ${status}`);
  fill.style.width = Math.min(100, (user / max) * 100) + '%';
  const tickMin = el('div', 'tick');
  tickMin.style.left = Math.min(100, (min / max) * 100) + '%';
  tickMin.title = 'Minimum gereksinim';
  track.append(fill, tickMin);
  if (rec != null) {
    const tickRec = el('div', 'tick rec');
    tickRec.style.left = Math.min(100, (rec / max) * 100) + '%';
    tickRec.title = 'Önerilen gereksinim';
    track.append(tickRec);
  }
  wrap.append(head, track);
  return wrap;
}

function render(result, label) {
  const box = $('result');
  box.replaceChildren();
  box.hidden = false;
  box.className = `result level-${result.level}`;

  const head = el('div', 'verdict');
  if (label) head.append(el('p', 'verdict-label', label));
  head.append(el('h2', 'verdict-title', result.title));
  if (result.tip) head.append(el('p', 'verdict-tip', result.tip));
  box.append(head);

  if (result.ram) {
    const r = result.ram;
    box.append(meter({
      label: 'Bellek (RAM)',
      valueText: `Sende ${r.user} GB, gereken ${r.min} GB` + (r.rec != null ? `, önerilen ${r.rec} GB` : ''),
      user: r.user, min: r.min, rec: r.rec,
      max: Math.max(r.user, r.min, r.rec || 0) * 1.2,
      status: r.status
    }));
  }

  if (result.gpu) {
    const g = result.gpu;
    box.append(meter({
      label: 'Ekran kartı',
      valueText: `Sende ${g.userName}, gereken ${g.min.name}` + (g.rec ? `, önerilen ${g.rec.name}` : ''),
      user: g.user, min: g.min.score, rec: g.rec ? g.rec.score : null,
      max: 5.5,
      status: g.status
    }));
  }

  if (result.warnings.length) {
    const ul = el('ul', 'list warn');
    result.warnings.forEach(w => ul.append(el('li', null, w)));
    box.append(ul);
  }
  if (result.notes.length) {
    const ul = el('ul', 'list note');
    result.notes.forEach(n => ul.append(el('li', null, n)));
    box.append(ul);
  }
  if (result.level === 'noprofile') {
    box.append(el('p', 'verdict-tip', result.headline));
  }
}

async function init() {
  RAM_OPTIONS.forEach(gb => {
    const o = el('option', null, `${gb} GB`);
    o.value = String(gb);
    ramSelect.append(o);
  });

  const { profile, lastResult } = await chrome.storage.local.get(['profile', 'lastResult']);
  cpuInput.value = (profile && profile.cpu) || '';
  gpuInput.value = (profile && profile.gpu) || '';
  ramSelect.value = String((profile && profile.ram) || 16);

  if (lastResult) render(lastResult, 'Son analiz');
  chrome.action.setBadgeText({ text: '' });
}

function currentProfile() {
  return {
    cpu: cpuInput.value.trim(),
    gpu: gpuInput.value.trim(),
    ram: Number(ramSelect.value)
  };
}

$('save').addEventListener('click', async () => {
  const profile = currentProfile();
  if (!profile.cpu && !profile.gpu) {
    flash($('saveStatus'), 'En az ekran kartını veya işlemcini yaz.', 3500);
    return;
  }
  try {
    await chrome.storage.local.set({ profile });
    const g = resolveUserGpu(profile);
    flash($('saveStatus'),
      g ? `Kaydedildi. Grafik: ${g.name}` : 'Kaydedildi, ama ekran kartı tanınamadı.', 4500);
  } catch (e) {
    flash($('saveStatus'), 'Kaydedilemedi, tekrar dene.');
  }
});

$('analyze').addEventListener('click', async () => {
  const text = $('reqText').value.trim();
  if (!text) {
    flash($('analyzeStatus'), 'Önce gereksinim metnini yapıştır.');
    return;
  }
  const profile = currentProfile();
  if (!profile.cpu && !profile.gpu) {
    flash($('analyzeStatus'), 'Önce ekran kartını veya işlemcini yaz.', 3500);
    return;
  }
  const result = analyze(text, profile);
  render(result);
  await chrome.storage.local.set({ lastResult: result });
});

$('clear').addEventListener('click', () => {
  $('reqText').value = '';
  $('reqText').focus();
});

init();
