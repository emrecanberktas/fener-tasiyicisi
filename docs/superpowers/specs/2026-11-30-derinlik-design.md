# Fener Taşıyıcısı — Derinlik: etkileşimler, evrimler, kalıntılar, olaylar

- **Tarih:** 2026-11-30
- **Durum:** Onay bekliyor
- **Üst doküman:** `2026-11-27-fener-tasiyicisi-design.md`. Bu doküman onun §2'deki "kafa yormadan oynanabilsin" hedefinin yerini alır, diğer her şey geçerli.

---

## 1. Neden

İlk sürümü oynayan Emre'nin yorumu: "Yetenekler tek düze, her zaman aynı oynanış, çok sığ." Koddaki karşılıkları şunlar:

- **Yetenekler yalnızca sayı büyütüyor.** Yetenekler birbirini etkilemiyor.
- **Kart seçimlerinin bedeli yok.** Her seçenek iyi, dolayısıyla hiçbiri gerçek bir karar değil.
- **8 dakika boyunca olay yok.** Tek tip bir düşman akışı ve sonunda boss var, arada hiçbir şey olmuyor.
- **Her tur aynı başlıyor.** Tura kimlik veren hiçbir şey yok.

**Emre'nin kararı:** Derinlik, rahat oynanıştan daha önemli. Gerekirse oyun düşündürebilir.

Derinlik yeni menülerden değil, **tur içindeki kararlardan** gelecek:
- **Çekirdek:** Balatro tarzı kombinasyonlar.
- **Ek olarak:** Tur ortasında risk/ödül olayları.
- Savaş becerisi derinliği (dash, telgraflanan saldırılar) bu kapsamın dışında.

## 2. Hedefler

- **Seviye kartı bir plan kararı olmalı:** "Bu turu neyin üzerine kuruyorum?" sorusuna cevap vermeli. Bunun için yetenekler birbirini değiştirmeli ve belirli kombinasyonlar yeni bir şeye dönüşmeli.
- **İki tur birbirine benzememeli.** Kalıntılar kuralları değiştirmeli ve her birinin bir bedeli olmalı.
- **8 dakikanın bir ritmi olmalı:** önce build kurma, sonra iki risk anı, sonunda boss.
- **Yeni sistemler tek dokunuşla oynanmalı.** Olaylar, kalıntılar ve evrimler hep kart seçimi olarak gelmeli.

## 3. Hedef dışı

- Atılma (dash), saldırısını önceden gösteren düşmanlar ve refleks gerektiren mekanikler.
- Yeni bir kalıcı gelişim ekseni ya da yeni bir para birimi.
- Kalıntıları ya da evrimleri yükseltme sistemi, koleksiyon ekranı.
- Hikâye ve diyalog.

## 4. Anti-hedefler: oyun çalışsa bile başarısız sayılacak durumlar

- **Kalıcı gelişim 3 eksenden fazlası olursa.** Kalıntılar ve evrimler tura özeldir. Yenilerinin açılması mevcut "karakter seviyesi" eksenine bağlıdır (Global Kısıtlar korunur).
- **Bir kalıntı ya da lanet tek başına turu "kesin kazan" ya da "kesin kaybet" yaparsa.**
- **Olaylar bekleme ya da zamanlayıcı baskısı yaratırsa.** Olay kartı açıkken oyun durur, karar için süre sınırı yoktur.
- **Ekranda yazı okumadan ne olduğu anlaşılmazsa.** Durumlar, elitler ve kalıntılar görsel olarak ayırt edilebilir olmalı.

## 5. Kısıtlar

- Mevcut mimari kurallar (`.claude/rules/`) geçerli:
  - Kurallar `src/core/`'da, saf fonksiyon olarak ve önce testi yazılarak.
  - `src/game/` yalnızca uygular.
  - Sayılar `src/data/`'da, metinler `src/theme/`'da, görseller `src/art/`'ta.
- **Kayıt uyumu:** Eski `RunState`'ler devam ettirilebilmeli. Yeni alanlar isteğe bağlı kabul edilir ve `normalizeRunState` ile tamamlanır.
- **Performans:** Etki sistemi 300 düşmanda 60 fps hedefini bozmamalı. Olay başına iş O(1) ya da ızgara sorgusuyla sınırlı kalmalı.

## 6. Yaklaşımlar

| Yol | Artısı | Eksisi |
|---|---|---|
| **A. Olay → etki katmanı `core`'da** | Her etkileşim, kalıntı ve evrim test edilebilir. Yeni bir kalıntı eklemek veri + tek fonksiyon demek. Mimari kurala uyar. | Başta olay/etki altyapısı kurmak gerekir. |
| B. Etkileşimleri yetenek davranışlarına (Phaser) gömmek | İlk sonuç en hızlı. | Test edilemez. 16 kalıntı + 6 evrimden sonra etkileşimler birbirini bozar. Mimari kuralı çiğner. |
| C. ECS'e geçiş | Esnek. | Bu boyut için ağır. Çalışan sahneyi yeniden yazmak gerekir. |

**Seçilen: A.** Emre "nasıl"ı daha önce bana bırakmıştı, kararı ben verdim.

## 7. Tasarım

### 7.1 Türler ve durumlar

Her aktif yeteneğin bir **türü** var:

| Tür | Yetenekler |
|---|---|
| Işık | Işık Halkası, Işık Mızrağı, Parlama |
| Ateş | Kıvılcım Yağmuru, Dönen Alevler |
| Şimşek | Zincir Şimşek |

Düşmanlara iki **durum** uygulanabilir:

| Durum | Etki | Süre | Kim uygular |
|---|---|---|---|
| **Yanık** | Saniyede 4 hasar (`× damageMult`). Üst üste binmez, süresi yenilenir. | 3 sn | Ateş türündeki her isabet |
| **Kamaşma** | %40 yavaşlama | 1.5 sn | Işık Mızrağı ve Parlama isabetleri. Işık Halkası **uygulamaz**, yoksa her şey sürekli kamaşık kalır. |

**Temel etkileşimler** (her turda geçerli, oyunun kuralı):
1. **Zincir Şimşek** yanan bir düşmana sıçrarsa o zincir 2 sıçrama daha kazanır (zincir başına bir kez).
2. **Işık Mızrağı** kamaşmış düşmana ×2 hasar verir.
3. **Işık Halkası** yanan düşmana ×1.5 hasar verir.
4. **Dönen Alevler** kamaşmış düşmana vurursa yanık süresi ×2 olur.

### 7.2 Evrimler (6)

**Koşul:** Aktif yetenek seviye 5'te ve eşleşen pasif yetenek turda alınmış (seviye ≥ 1) olmalı.

**Kart:** Koşul sağlandığı anda bir sonraki seviye kartında evrim **garanti** olarak çıkar ve diğer seçeneklerin yerine değil, onlara ek olarak gelir. Evrim seçilince yetenek aynı yuvada yeni haline dönüşür.

| Aktif | + Pasif | Evrim | Ne değişir |
|---|---|---|---|
| Işık Halkası | Genişleyen Işık | **Güneş Çemberi** | Yarıçap ×1.3, içindeki düşmanlara yanık da uygular |
| Kıvılcım Yağmuru | Kehribar | **Kor Fırtınası** | Kıvılcım sayısı ×2, öldürdüğü düşman ekstra kıvılcım bırakır |
| Zincir Şimşek | Hafif Adım | **Fırtına Yolu** | Sıçrama sınırı yok (menzilde hedef kaldıkça), bekleme süresi −%40 |
| Dönen Alevler | Fitil | **Ebedi Ocak** | +2 alev, her isabet 0.5 can verir |
| Işık Mızrağı | Çekim | **Prizma Mızrağı** | İlk isabette 3 mızrağa bölünür |
| Parlama | Yoğun Alev | **Süpernova** | Yarıçap ×1.5, hasar ×2, kamaşma 3 sn |

### 7.3 Kalıntılar (16)

- Tura özel kural değiştiricilerdir. Turda en fazla **4** kalıntı taşınır.
- **Nereden gelir:** Olaylardan (§7.4), "3 kalıntıdan birini seç" kartıyla.
- **Yuvalar doluysa:** Yeni kalıntı seçilince değiştirilecek olan seçilir, ya da kalıntı alınmadan geçilir.
- **Açılma:** Hesap seviyesine bağlıdır. Seviye 1'de 8 kalıntı açıktır, kalan 8'i seviye 3, 4, 5, 6, 7, 8, 9 ve 10'da birer birer açılır.

| Kimlik | Ad | Etki | Bedeli / niteliği |
|---|---|---|---|
| narrowWick | Dar Fitil | Halka hasarı ×2 | Halka yarıçapı ×0.6 |
| emberOath | Kor Yemini | Her öldürme 1 can | Can yenilenmesi kapalı |
| burningHand | Yanık El | Yanan düşman ölünce patlar (40 px, 20 hasar) | Ateşe yatırım ister |
| mistCompass | Sis Pusulası | XP ×2 | Toplama mesafesi ×0.5 |
| heavyLantern | Ağır Fener | Alan +%30 | Hareket hızı −%20 |
| glassShield | Cam Kalkan | 10 sn'de bir ilk darbe yok sayılır | Maks can −%30 |
| coldLight | Soğuk Işık | Kamaşma süresi ×2 | Yanık hasarı −%50 |
| fireBond | Ateş Bağı | Yanan düşman ölünce yanık en yakın düşmana geçer | Ateşe yatırım ister |
| stormCore | Fırtına Çekirdeği | Işık Mızrağı isabeti küçük bir zincir (2 sıçrama) tetikler | Mızrak + şimşek ister |
| ashVeil | Kül Örtüsü | Tur sonu Kor +%50 | Düşmanlar %20 hızlı |
| loneLight | Yalnız Işık | Aktif yetenek hasarı ×1.8 | En fazla 2 aktif yetenek |
| amberHeart | Kehribar Kalp | Seviye atlayınca %25 can | — |
| lastBreath | Son Nefes | Turda bir kez ölümcül darbeden 1 canla kurtul | — |
| spiritHunter | Ruh Avcısı | Elitlere ×2, boss'a ×1.25 hasar | Normal düşmanlara −%10 |
| sparkCycle | Kıvılcım Döngüsü | Kıvılcım toplayınca %10 ihtimalle küçük patlama (60 px, 25 hasar, kamaşma) | — |
| deepWick | Derin Fitil | Kart seçimlerinde 4 seçenek | Yenileme hakkı yok |

### 7.4 Tur içi olaylar

- **Ne zaman:** 150. ve 330. saniyede. Oyun durur ve seviye kartıyla aynı görünümde bir **olay kartı** açılır. Seçenekler:
  1. **Elit uyandır:** Yakında bir elit doğar: Sis Devi ya da Gölge Kurdu, can ×8, boyut ×1.5, kor rengi bir çerçeve ile. Yenince kalıntı seçimi açılır. Elit yaşadığı sürece normal akış devam eder. Elit 90 sn içinde yenilmezse sise karışıp kaybolur. Cezası yoktur, sadece ödül kaçar.
  2. **Sunağa can ver:** Mevcut canın %30'unu verirsin (asla 1'in altına inmez). Hemen kalıntı seçimi açılır.
  3. **Geç:** Seviyenin yarısı kadar XP veren bir kıvılcım yığını alırsın.
- **Uygulama çökerse:** Olay kartı açıkken uygulama kapanırsa, devam edildiğinde aynı kart yeniden açılır (`pendingEvent`).

### 7.5 Lanetli kartlar

- **Ne sıklıkla:** Her seviye atlamada %15 ihtimalle, normal seçeneklerden birinin yerine lanetli bir kart gelir.
- **Sınır:** Bir turda en fazla 2 lanet olabilir. Lanetli kart reddedilebilir: diğer kartlardan birini seçmek yeterli.

| Kimlik | Ad | Kazanç | Bedel |
|---|---|---|---|
| bloodEmber | Kanlı Kor | Hasar +%60 | Düşmanlar %20 hızlı |
| closingMist | Kapanan Sis | XP +%40 | Alan −%15 |
| heavyStep | Ağır Adım | Maks can +40 | Hız −%15 |
| hungryFlame | Aç Alev | Bekleme süreleri −%25 | Saniyede 0.5 can kaybı |

### 7.6 Ekranda ne görünür

- **HUD:** Üst satırın altında en fazla 4 kalıntı simgesi ve lanet simgeleri (pas renginde).
- **Seviye kartları:**
  - Evrim kartının çerçevesi kor rengindedir ve "Evrim" etiketi taşır.
  - Lanetli kartın çerçevesi pas rengindedir, kazancı ve bedeli iki satırda gösterilir.
- **Olay kartı:** Seviye kartı katmanıyla aynı düzende 3 seçenek. **Kalıntı seçimi:** 3 kart. Yuvalar doluysa, sonra "hangisinin yerine" sorulur.
- **Düşman durumları:** Yanan düşmanın üstünde 2 karelik pixel alev. Kamaşmış düşman soluk kemik rengine bürünür.
- **Elit:** Kor rengi 1 piksellik çerçeve, ×1.5 ölçek, HUD'da ayrı bir can çubuğu.
- **Yeni simgeler:** 6 evrim, 16 kalıntı, 4 lanet ve 2 olay simgesi. Hepsi 8×8 ızgara (`src/art/grids.ts`).
- **Tur sonu ekranı:** Turda kullanılan evrimler ve kalıntılar listelenir: "Bu turu neyin üzerine kurdun?"

### 7.7 Veri ve kayıt

`RunState` yeni alanlar alır:

| Alan | Tip | Varsayılan |
|---|---|---|
| `relics` | `RelicId[]` | `[]` |
| `curses` | `CurseId[]` | `[]` |
| `evolved` | `SkillId[]` | `[]` (evrimleşmiş aktifler) |
| `eventsSeen` | `number[]` | `[]` (gerçekleşen olay saniyeleri) |
| `pendingEvent` | `{ kind: 'event' \| 'relicPick'; options: string[] } \| null` | `null` |
| `elite` | `{ type: EnemyId; hpRatio: number; expiresAt: number } \| null` | `null` |
| `lastBreathUsed` | `boolean` | `false` |

- Eski kayıtlarda bu alanlar yoktur. `normalizeRunState` varsayılanlarla tamamlar.
- Kalıntıların açılma seviyeleri `src/data/relics.ts` içindedir. Kalıcı kayıtta (`SaveData`) **değişiklik yoktur**.

### 7.8 Mimari: olay → etki

- `core/run/combat.ts` (yeni) saf fonksiyonlardan oluşur:
  - `onHit(ctx, hit): Effect[]`
  - `onKill(ctx, kill): Effect[]`
  - `onTick(ctx, dt): Effect[]`
  - `onPickup(ctx): Effect[]`
- Girdi: tur durumu, kalıntılar, lanetler, evrimler ve vurulan düşmanın durumları.
- Çıktı: etki listesi.
  - `damage`, `applyStatus`, `explode`, `heal`, `chainBonus`, `spawnSparks`
- Hasar çarpanlarının hepsi (temel etkileşimler, kalıntılar, lanetler) `core/run/modifiers.ts` içinde tek bir `damageMultiplier(ctx, source, target)` fonksiyonundan geçer.
- Yetenek parametrelerinin evrimle değişmesi `evolvedParam(id, key, level, evolved)` ile sağlanır.
- Kalıntı, olay ve lanet seçimleri `core/run/relics.ts`, `events.ts` ve `curses.ts`'tedir. Tohumlu RNG ile çalışırlar.
- `RunScene` olayları üretir (vuruş, ölüm), `core`'dan gelen etkileri uygular, durum görsellerini çizer. Kural içermez.

### 7.9 Kenar durumlar (benim kararlarım)

- **Evrimleşmiş yeteneğin seviyesi:** Evrimleşmiş yetenek seviye 5 parametrelerini kullanır, üstüne §7.2'deki çarpanlar uygulanır. Evrimden sonra seviyesi artmaz ve seviye kartlarında bir daha çıkmaz.
- **Aynı anda seviye ve olay:** Bekleyen seviye kartları önce gösterilir, olay kartı onlardan sonra açılır.
- **Yalnız Işık:** Turda 2'den fazla aktif yeteneğin varsa bu kalıntı önerilmez. Alındıktan sonra yeni aktif yetenek kartı çıkmaz.
- **Lanetli kart ve 4 seçenek:** Derin Fitil ya da Dört Yol varken de lanetli kart seçeneklerden yalnızca birinin yerine geçer.
- **Elit ve boss:** Elit 90 sn içinde kaybolduğu için boss'la (480 sn) aynı anda sahnede olmaz.

## 8. Builder'a kalanlar

- Bütün sayısal denge: yanık ve kamaşma değerleri, kalıntı büyüklükleri, elit can çarpanı, lanet oranı. Hedefler:
  - Hiçbir kalıntı ya da evrim tek başına boss'u 3 dakikadan kısa sürede düşürmemeli.
  - Lanetli kartın beklenen değeri, ortalama bir karttan biraz yüksek olmalı. Riske değmeli.
- Simgelerin çizimi. Mevcut palet ve 8×8 kuralı geçerli.
- Olay sırasında elitin doğduğu konum ve elitin hangi düşmandan seçileceği. Sis Devi ve Gölge Kurdu arasında rastgele.

## 9. Kimin kararı

**Emre'nin kararları:**
- Derinliğin rahatlıktan önemli olması.
- Çekirdeğin kombinasyonlar olması, ek olarak tur içi olaylar.
- Savaş becerisi derinliğinin kapsam dışı olması.
- §7'deki taslağın ("uygun görünüyor") genel çerçevesi.

**Benim kararlarım (itiraz edebilir):**
- Yaklaşım A.
- Tür ve durum listesi, 4 temel etkileşim.
- Evrimlerin eşleşmeleri ve evrim kartının "ek" olarak gelmesi.
- 16 kalıntının içeriği ve açılma seviyeleri.
- Olayların zamanı (150 sn / 330 sn), elitin 90 sn sınırı, sunağın %30 bedeli, "geç" seçeneğinin ödülü.
- Lanet oranı (%15) ve en fazla 2 lanet sınırı.
- Işık Halkası'nın kamaşma uygulamaması.
