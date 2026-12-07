# Sdílej auto – prototyp P2P carsharingu (OMO1)

Spustitelný webový prototyp platformy pro sdílení soukromých aut. Pokrývá TO-BE proces (BPMN + DMN) od rezervace přes převzetí vozu, jízdu a vrácení až po vyúčtování a hodnocení. Každý krok se zapisuje do auditního logu.

**Stack:** React, TypeScript, Vite, Tailwind CSS, lucide-react. Aplikace je čistě statická a stav ukládá do `localStorage`. Tlačítko **Reset dat** v hlavičce vrátí výchozí testovací data.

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
| Lucie Králová | majitelka 6 vozů | žádosti se SLA odpočtem, flotila, výdělky, hodnocení |

## Testovací scénáře

1. **Auto-schválení (pravidlo 2/3):** Jan → libovolné auto → potvrzeno, pojištění aktivní.
2. **Zamítnutí DMN (pravidlo 1):** Karel → libovolné auto → zamítnuto, blokace uvolněna, vůz zůstává dostupný.
3. **Ruční schválení (pravidlo 4):** Petr → auto s PIN (Hyundai Kona, Dacia Duster) → Lucie v záložce *Žádosti*: Schválit / Zamítnout / **Simulovat vypršení SLA (+30 min)**.
4. **Převzetí a AI kontrola:** *Moje jízdy → Převzít vůz*. Sada B (neúplná) nebo přepínač „Nekvalitní“ vynutí opakované nahrání. Po úspěchu se zobrazí IoT telemetrie s tlačítkem odemknutí nebo 6místný PIN.
5. **Ukončení jízdy:** přepínač GPS „Mimo zónu“ zablokuje ukončení. V zóně proběhne paralelní rozdělení: vůz je okamžitě dostupný, zpřístupní se hodnocení a spustí se vyúčtování.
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

## Výpočty

- **Základní nájem** = počet započatých hodin × `sazba_hodina`.
- **Předautorizace** = základní nájem + `vyse_kauce`.
- **Limit km** = `limit_km_den` × počet započatých dní. Doplatek = km nad limit × `sazba_extra_km`.
- **Palivo:** každé chybějící % oproti převzetí stojí 25 Kč.
- **Provize platformy** = 15 % z (nájem + doplatek). Výdělek majitele = zbytek. Při selhání doplatku platforma doplatí majiteli plnou částku z garance.
