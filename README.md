# System Matcher — Sistemim Kaldırır mı?

**[English](#english) | [Türkçe](#türkçe)**

---

<a id="english"></a>

## English

A Chrome extension (Manifest V3) that tells you whether your PC can run a game. Select the system requirements text on any website (Steam, Epic Games, GOG, news sites...), right-click, and get an instant verdict: **runs**, **struggles**, or **insufficient hardware**.

Everything runs inside your browser. There is no server, no account, and nothing leaves your machine.

### Features

- **Right-click analysis:** select text on any page and choose "Sistemim Bu Oyunu Kaldırır mı?". The result appears as a notification and a toolbar badge.
- **Manual analysis:** paste requirements into the popup to test them without leaving the extension.
- **Your own hardware profile:** type your CPU and GPU, pick your RAM. The profile is saved with `chrome.storage.local`.
- **Smart parsing:**
  - Detects RAM in formats like `8 GB RAM`, `16GB Memory`, `Memory: 8 GB`, `2048 MB RAM`, and Turkish `Bellek`.
  - Recognizes NVIDIA (GTX / RTX / GT / MX), AMD (RX / R5-R9 / Radeon HD / Vega), Intel (UHD / Iris / HD Graphics / Arc) GPUs.
  - Separates **Minimum** and **Recommended** sections (English and Turkish keywords).
  - If the text lists alternatives ("GTX 1050 Ti or RX 560"), the weaker card is used as the minimum.
- **Practical advice:** warns about RAM bottlenecks and page file (virtual memory), and suggests settings such as "720p Low + Lossless Scaling" for integrated graphics.
- **Dark popup UI** with bars comparing your hardware to the minimum and recommended requirements.

### Installation

1. Download or clone this repository and unzip it if needed.
2. Open `chrome://extensions` in Chrome (or any Chromium browser).
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the folder that directly contains `manifest.json`.
5. Click the extension icon, enter your CPU, GPU and RAM, then press **Save profile**.

### Usage

1. Open a game page and select its system requirements text.
2. Right-click and choose **Sistemim Bu Oyunu Kaldırır mı?**.
3. Read the notification, or click the extension icon to see details (bars, warnings, notes).

You can also paste text into **Manuel gereksinim analizi** in the popup and press **Analiz et**.

### How the verdict works

| Result | When |
| --- | --- |
| **Çalıştırır** (Runs) | RAM and GPU meet the minimum. Integrated graphics get a settings tip. |
| **Zorlar** (Struggles) | GPU is slightly below the minimum, or RAM equals the minimum on integrated graphics. |
| **Yetersiz Donanım** (Insufficient) | RAM is below the minimum, or the GPU is far below it. |

GPU strength is estimated with a built-in score table (1 = integrated graphics, 5 = high end). It is an approximation, not a benchmark.

### Permissions

| Permission | Why |
| --- | --- |
| `contextMenus` | Adds the right-click menu item. |
| `storage` | Saves your hardware profile and the last result locally. |
| `notifications` | Shows the verdict after a right-click analysis. |
| `scripting` + `activeTab` | Reads the full selected text. Chrome can truncate the text it passes to context menus, so the extension reads the selection from the page you clicked on. |

### Project structure

```
system-matcher/
├── manifest.json     # Manifest V3 configuration
├── background.js     # Service worker: context menu, notifications, badge
├── analyzer.js       # Shared parsing and comparison engine
├── popup.html        # Popup markup
├── popup.js          # Popup logic (profile, manual analysis, rendering)
├── styles.css        # Dark theme styles
└── icons/            # Extension icons (16, 48, 128)
```

### Customizing

- **Add or fix GPUs:** edit the score tables (`NV`, `RX`, `RSERIES`, `ARC`) at the top of `analyzer.js`.
- **Change thresholds:** the GPU gap limits (`-1`, `0`, `0.5`) and RAM rules are in the `analyze` function.
- **Change the look:** colors are CSS variables at the top of `styles.css`.

### Limitations

- CPU requirements are not compared. Your CPU is only used to guess integrated graphics when you leave the GPU field empty.
- GPU matching is approximate and based on a score table. Unknown or very new cards may not be recognized.
- Requirement texts written in unusual formats may not be parsed. Select the Minimum / Recommended block as it appears on the store page.
- The popup cannot always open automatically when you click a notification; click the toolbar icon instead.

---

<a id="türkçe"></a>

## Türkçe

Bilgisayarının bir oyunu çalıştırıp çalıştıramayacağını söyleyen bir Chrome eklentisi (Manifest V3). Herhangi bir sitede (Steam, Epic Games, GOG, haber siteleri...) sistem gereksinimi metnini seç, sağ tıkla ve anında sonucu gör: **Çalıştırır**, **Zorlar** ya da **Yetersiz Donanım**.

Her şey tarayıcının içinde çalışır. Sunucu, hesap ya da veri gönderimi yoktur; hiçbir şey bilgisayarından çıkmaz.

### Özellikler

- **Sağ tık analizi:** Sayfada metni seç ve "Sistemim Bu Oyunu Kaldırır mı?" seçeneğine tıkla. Sonuç bildirim ve araç çubuğu rozeti olarak gelir.
- **Manuel analiz:** Gereksinimleri popup'a yapıştırıp eklentiden çıkmadan test edebilirsin.
- **Kendi donanım profilin:** İşlemcini ve ekran kartını yaz, RAM'ini seç. Profil `chrome.storage.local` ile kaydedilir.
- **Akıllı ayrıştırma:**
  - `8 GB RAM`, `16GB Memory`, `Memory: 8 GB`, `2048 MB RAM` ve Türkçe `Bellek` gibi yazımlardaki RAM değerini bulur.
  - NVIDIA (GTX / RTX / GT / MX), AMD (RX / R5-R9 / Radeon HD / Vega) ve Intel (UHD / Iris / HD Graphics / Arc) ekran kartlarını tanır.
  - **Minimum** ve **Önerilen** bölümlerini ayırır (İngilizce ve Türkçe anahtar kelimeler).
  - Metinde alternatif kartlar varsa ("GTX 1050 Ti veya RX 560") zayıf olan kart minimum kabul edilir.
- **Pratik tavsiyeler:** RAM darboğazı ve sanal bellek (pagefile) uyarısı verir; entegre grafikler için "720p Low + Lossless Scaling" gibi ayar önerileri sunar.
- **Koyu temalı popup:** Donanımını minimum ve önerilen gereksinimlerle karşılaştıran çubuklar içerir.

### Kurulum

1. Bu depoyu indir ya da klonla; zip ise klasöre çıkar.
2. Chrome'da (veya herhangi bir Chromium tarayıcıda) `chrome://extensions` adresini aç.
3. Sağ üstten **Geliştirici modu**'nu aç.
4. **Paketlenmemiş öğe yükle**'ye tıkla ve doğrudan `manifest.json` dosyasını içeren klasörü seç.
5. Eklenti simgesine tıkla; işlemcini, ekran kartını ve RAM'ini girip **Profili kaydet**'e bas.

### Kullanım

1. Bir oyun sayfasını aç ve sistem gereksinimi metnini seç.
2. Sağ tıkla ve **Sistemim Bu Oyunu Kaldırır mı?** seçeneğine tıkla.
3. Bildirimi oku; ayrıntılar (çubuklar, uyarılar, notlar) için eklenti simgesine tıkla.

Metni popup içindeki **Manuel gereksinim analizi** alanına yapıştırıp **Analiz et**'e de basabilirsin.

### Sonuç nasıl belirlenir

| Sonuç | Ne zaman |
| --- | --- |
| **Çalıştırır** | RAM ve ekran kartı minimum gereksinimi karşılar. Entegre grafiklerde ayar önerisi eklenir. |
| **Zorlar** | Ekran kartı minimumun biraz altındadır ya da entegre grafikte RAM minimuma eşittir. |
| **Yetersiz Donanım** | RAM minimumun altındadır ya da ekran kartı minimumun çok altındadır. |

Ekran kartı gücü, yerleşik bir skor tablosuyla tahmin edilir (1 = entegre grafik, 5 = üst seviye). Bu bir benchmark değil, yaklaşık bir değerlendirmedir.

### İzinler

| İzin | Neden |
| --- | --- |
| `contextMenus` | Sağ tık menüsü seçeneğini ekler. |
| `storage` | Donanım profilini ve son sonucu yerel olarak saklar. |
| `notifications` | Sağ tık analizinden sonra sonucu bildirim olarak gösterir. |
| `scripting` + `activeTab` | Seçili metnin tamamını okur. Chrome, sağ tık menüsüne aktardığı metni kısaltabildiği için eklenti seçimi tıkladığın sayfadan okur. |

### Proje yapısı

```
system-matcher/
├── manifest.json     # Manifest V3 yapılandırması
├── background.js     # Servis çalışanı: sağ tık menüsü, bildirim, rozet
├── analyzer.js       # Ortak ayrıştırma ve karşılaştırma motoru
├── popup.html        # Popup arayüzü
├── popup.js          # Popup mantığı (profil, manuel analiz, sonuç gösterimi)
├── styles.css        # Koyu tema stilleri
└── icons/            # Eklenti simgeleri (16, 48, 128)
```

### Özelleştirme

- **Ekran kartı eklemek / düzeltmek:** `analyzer.js` başındaki skor tablolarını (`NV`, `RX`, `RSERIES`, `ARC`) düzenle.
- **Eşikleri değiştirmek:** Ekran kartı fark sınırları (`-1`, `0`, `0.5`) ve RAM kuralları `analyze` fonksiyonundadır.
- **Görünümü değiştirmek:** Renkler `styles.css` başındaki CSS değişkenleridir.

### Sınırlamalar

- İşlemci gereksinimleri karşılaştırılmaz. İşlemcin, yalnızca ekran kartı alanını boş bırakırsan entegre grafiği tahmin etmek için kullanılır.
- Ekran kartı eşleştirmesi skor tablosuna dayanan bir yaklaşımdır. Bilinmeyen veya çok yeni kartlar tanınmayabilir.
- Alışılmadık biçimde yazılmış gereksinim metinleri ayrıştırılamayabilir. Minimum / Önerilen bloğunu mağaza sayfasındaki haliyle seç.
- Bildirime tıklayınca popup her zaman otomatik açılmayabilir; bu durumda araç çubuğundaki simgeye tıkla.
