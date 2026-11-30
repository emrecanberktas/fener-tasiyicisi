# Fener Taşıyıcısı

Tek elle, dikey ekranda oynanan survivor-like + kalıcı RPG gelişimli kişisel mobil oyun (Phaser 3 + TypeScript + Vite, PWA).

- Tasarım: `docs/superpowers/specs/2026-11-27-fener-tasiyicisi-design.md`
- Plan: `docs/superpowers/plans/2026-11-27-fener-tasiyicisi.md` (tamam), derinlik: `docs/superpowers/plans/2026-11-30-derinlik.md` (tamam)
- İlerleme defteri ve verilen kararlar: `docs/superpowers/progress.md` (evde devam ederken `.superpowers/sdd/2026-11-27-fener-tasiyicisi/progress.md` olarak kopyala).

```bash
npm install
npm test          # 124 test
npm run dev       # aynı ağdaki telefondan: http://<bilgisayar-ip>:5173/?dev=run
```

Telefonda: `npm run dev` sonrası aynı ağdan `http://<bilgisayar-ip>:5173/` → kamp ekranı.
`?perf=1` ile bir sonraki tur 300 düşmanla başlar ve FPS gösterir. `?evt=1` yeni turu ilk olaydan 5 sn önce başlatır.

**GitHub Pages:** Repo → Settings → Pages → Source: *GitHub Actions*. `main`'e push edince
`https://emrecanberktas.github.io/fener-tasiyicisi/` adresine yayınlanır; telefonda açıp
"Ana ekrana ekle" ile uygulama gibi kurulur ve internetsiz çalışır.

**Görseller:** Tüm sprite'lar `src/art/grids.ts` içinde elle çizilmiş karakter ızgaraları (palet: `src/art/palette.ts`).
`npm run dev` sonrası `/art.html` sayfası hepsini büyütülmüş gösterir; bir satırı değiştirip anında görebilirsin.
