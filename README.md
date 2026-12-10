# Sdílej auto – prototyp P2P carsharingu (OMO1)

Spustitelný webový prototyp platformy pro sdílení soukromých aut. Pokrývá TO-BE proces (BPMN + DMN) od rezervace přes převzetí vozu, jízdu a vrácení až po vyúčtování a hodnocení. Každý krok se zapisuje do auditního logu.

**Stack:** React, TypeScript, Vite, Tailwind CSS, lucide-react, Leaflet + react-leaflet (mapa). Aplikace je čistě statická a stav ukládá do `localStorage`. Tlačítko **Reset dat** v hlavičce vrátí výchozí testovací data.

## Spuštění

```bash
npm install
npm run dev      # vývojový server
npm run build    # produkční build do dist/
npm run preview  # náhled buildu
```

## Nasazení na GitHub Pages

Workflow `.github/workflows/deploy.yml` sestaví a nasadí aplikaci při každém pushi do `main`.
Jednorázově je potřeba v repozitáři nastavit **Settings → Pages → Build and deployment → Source: GitHub Actions**.
Díky `base: './'` ve `vite.config.ts` funguje build v libovolné podsložce (`https://<uzivatel>.github.io/<repo>/`).

## Testovací persony (přepínač v hlavičce)

| Persona | Profil | Očekávané chování DMN |
|---|---|---|
| Jan Novák | ověřený, rating 4.8 | auto-schválení u IoT i PIN aut |
| Petr Svoboda | ověřený, rating 4.2 | IoT auto-schválení, PIN aut → ruční schválení majitelem (SLA 30 min) |
| Karel Dvořák | neověřený, rating 5.0 | okamžité zamítnutí (`ZAMITNUTO_DMN`) |
| Lucie Králová | majitelka 7 vozů (Praha, HK) | žádosti se SLA odpočtem, flotila, výdělky, hodnocení |
| Veronika Černá | ověřená, rating 4.5 | hraniční test: PIN auta ještě auto-schválí (`>= 4.5`) |
| Ondřej Kučera | ověřený, rating 3.9 | ruční schválení i u IoT aut (`< 4.0`) |
| Adéla Veselá | neověřená, rating 3.2 | okamžité zamítnutí |
| Tomáš Marek | majitel 4 vozů (Brno) | vlastní žádosti a výdělky |
| Martin Procházka | majitel 5 vozů (Praha, vč. prémiových) | vlastní žádosti a výdělky |
| Eva Horáková | řidička i majitelka (Pardubice) | role `OBOJI` – vidí katalog, jízdy i své vozy; vlastní auto si rezervovat nemůže |

Celkem 19 vozidel v 16 zónách ve 4 městech (Praha, Brno, Hradec Králové, Pardubice). Každé auto má reálné GPS souřadnice parkovacího místa (`lat`, `lng`, `ulice`) a každá zóna kruhovou geofence (`polomer_m`).

## Mapa

- **Katalog:** na desktopu dvoupanelové rozvržení (seznam + mapa), na mobilu přepínač **Seznam / Mapa**. Piny ukazují cenu za hodinu (zelený = `DOSTUPNE`, šedý = ostatní).
- **Propojení:** najetí na kartu zvýrazní pin, kliknutí na kartu na něj plynule vycentruje mapu. Kliknutí na pin otevře bublinu s názvem, SPZ, cenou, typem odemykání a tlačítkem **Rezervovat** a zvýrazní kartu v seznamu.
- **Ukončení jízdy (FR-08):** mapa zóny s geofence, původním parkovacím místem a aktuální polohou vozu. Kontrola počítá skutečnou vzdálenost od středu zóny (haversine). V simulaci lze vůz přeparkovat kliknutím do mapy. Po vrácení zůstane vůz v katalogu na nové poloze.
- **Podklad:** dlaždice OpenStreetMap bez API klíče. Pouze pro dlaždice se posílá `Referer` (jen origin), protože ho vyžadují zásady OSM.

## Testovací scénáře

1. **Auto-schválení (pravidlo 2/3):** Jan → libovolné auto → potvrzeno, pojištění aktivní.
2. **Zamítnutí DMN (pravidlo 1):** Karel → libovolné auto → zamítnuto, blokace uvolněna, vůz zůstává dostupný.
3. **Ruční schválení (pravidlo 4):** Petr → auto s PIN (Hyundai Kona, Dacia Duster) → Lucie v záložce *Žádosti*: Schválit / Zamítnout / **Simulovat vypršení SLA (+30 min)**.
4. **Převzetí a AI kontrola:** *Moje jízdy → Převzít vůz*. Sada B (neúplná) nebo přepínač „Nekvalitní“ vynutí opakované nahrání. Po úspěchu se zobrazí IoT telemetrie s tlačítkem odemknutí nebo 6místný PIN.
5. **Ukončení jízdy:** přepínač GPS „Mimo zónu“ nebo kliknutí do mapy mimo kruh zóny zablokuje ukončení. V zóně proběhne paralelní rozdělení: vůz je okamžitě dostupný, zpřístupní se hodnocení a spustí se vyúčtování.
6. **Doplatek a garance:** scénář „Překročen limit km“ nebo „Nedotankováno“ spolu s přepínačem „Platba selže“ aktivuje garanci platformy a eviduje pohledávku.
7. **Audit log:** filtry podle rezervace, kategorie (DMN, SLA, AI, GPS, paralelní větve, finance) a výsledku. Export do CSV nebo JSON.

## Struktura

```
src/
  types.ts            datový model (Uzivatel, Vozidlo, Rezervace, PredavaciProtokol, Vyuctovani, Hodnoceni, AuditLog)
  seed.ts             výchozí testovací data
  constants.ts        zóny, provize 15 %, SLA 30 min, testovací sady fotek
  logic/process.ts    byznys logika procesu (DMN, SLA, AI, GPS, paralelní větve, vyúčtování, hodnocení)
  store.ts            stav v localStorage (synchronní transakce)
  views/              Katalog, Moje jízdy, Žádosti, Moje vozy, Audit log
  components/         průvodce rezervací, protokoly, karta rezervace, UI prvky
```

## Bezpečnost

| Hrozba | Ochrana |
|---|---|
| XSS (jména, komentáře, názvy souborů, audit log) | React escapuje veškerý text, nikde `dangerouslySetInnerHTML`/`eval`; přísná **Content-Security-Policy** (`script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'none'`, obrázky jen z vlastního originu a `tile.openstreetmap.org`) vkládaná do produkčního buildu |
| Neoprávněné akce (cizí persona schválí / převezme / ohodnotí) | Autorizace v byznys logice (ne jen skrytím tlačítek): rezervace jen za sebe, schvalování a správa vozu jen majitelem, převzetí/ukončení/IoT jen řidičem, hodnocení jen účastníky ukončené jízdy; každý odepřený pokus se zapíše do audit logu |
| Podvržená / poškozená data v `localStorage` | Validace struktury a typů při načtení, limit 4 MB, při chybě návrat k výchozím datům s upozorněním; ErrorBoundary s tlačítkem obnovy |
| Manipulace se vstupy | Validace termínu (neplatné/minulé datum, max. 30 dní), tachometru (celé číslo, nesmí klesnout, věrohodnost nájezdu), paliva 0–100 %, hvězdiček 1–5, komentáře (max. 300 znaků, bez řídicích a bidi znaků) |
| Únik předávacího PINu | PIN generován přes `crypto.getRandomValues`, v audit logu jen maskovaný (`••••93`), celý jej vidí pouze řidič |
| Mapové piny | HTML pinů (`L.divIcon`) obsahuje jen čísla a pevné třídy, texty se vykreslují přes React; souřadnice se validují při načtení i při ukončení jízdy |
| Nahrávání souborů | Whitelist JPEG/PNG/WebP/HEIC (žádné SVG), max. 10 MB a 20 fotek, sanitizace názvů, náhledy jen přes `blob:` URL |
| CSV / formula injection v exportu | Buňky začínající `= + - @` jsou prefixovány apostrofem |
| Dvojité odeslání (multi-klik) | Synchronní zámek v průvodci rezervací i v protokolech |
| Supply chain (CI) | GitHub Actions připnuté na commit SHA, `npm ci --ignore-scripts`, `npm audit` produkčních závislostí, minimální oprávnění (`pages: write` jen pro deploy job), `persist-credentials: false` |

**Zbytková rizika (dána architekturou statického prototypu):** veškerá logika běží v prohlížeči, takže technicky zdatný uživatel může stav v `localStorage` upravit při zachování platné struktury – v produkci musí autorizace, platby a výpočty běžet na serveru. GitHub Pages neumožňuje nastavit HTTP hlavičky, proto nelze vynutit `frame-ancestors` (ochrana proti clickjackingu) ani HSTS nad rámec výchozího nastavení GitHubu. Platební tokeny a karty jsou fiktivní.

## Výpočty

- **Základní nájem** = počet započatých hodin × `sazba_hodina`.
- **Předautorizace** = základní nájem + `vyse_kauce`.
- **Limit km** = `limit_km_den` × počet započatých dní. Doplatek = km nad limit × `sazba_extra_km`.
- **Palivo:** každé chybějící % oproti převzetí stojí 25 Kč.
- **Provize platformy** = 15 % z (nájem + doplatek). Výdělek majitele = zbytek. Při selhání doplatku platforma doplatí majiteli plnou částku z garance.
