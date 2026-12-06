# Čendův výletový deníček

Dokument popisuje aplikaci z pohledu návštěvníka i vývojáře. Technické nedostatky
a návrhy na zvýšení kvality nebo bezpečnosti se evidují odděleně v
[`auditní-požadavky.md`](./auditní-požadavky.md); nové funkce na přání uživatelů
patří do [`funkční-požadavky.md`](./funkční-požadavky.md).

## Používání aplikace

### Návštěvník

- V základním pohledu prochází výlety jako karty. Postranní navigace je řadí
  podle roku a umožňuje přejít na konkrétní výlet.
- Vyhledávání hledá v názvech výletů a bodech trasy.
- Otevřená karta zobrazuje dostupné údaje o výletu, fotografie, trasu,
  restaurace a příběh. Fotogalerie umožňuje procházet fotografie.
- Přepínač pohledů nabízí také tabulku s řazením a filtrem podle roku.
- Rozložení se přizpůsobuje menším displejům.

### Administrátor

- Přihlášení probíhá přes Google. Aplikace podle role uživatele zobrazí
  administrační prvky.
- Ve formuláři lze výlet vytvořit nebo upravit včetně údajů, fotografií,
  bodů trasy, restaurací, příběhu a stavu zpracování.
- V tabulkovém pohledu lze výlet upravit, odstranit a exportovat data.
  Importní funkce ukládá načtené záznamy do kolekce `journeys-imported`.

Přístupová práva k datům jsou oddělená od toho, které ovládací prvky uživatel
vidí. Bezpečnostní požadavky související s autorizací eviduje auditní dokument.

## Účel a architektura

Jde o klientskou webovou aplikaci bez serverové části v tomto repozitáři. Stránka
se skládá z HTML, CSS a JavaScriptových ES modulů. Data aplikace se čtou a mění
přímo ve Firestore přes Firebase Web SDK 10.7.1 načítané z `gstatic.com`.
Přihlášení probíhá přes Google Identity Services; získané přihlašovací údaje
se ověřují výměnou za session Firebase Authentication, která přetrvává v rámci
relace prohlížeče. Uživatelský profil a role se načítají z kolekce `users`.
Konfigurace provideru a pravidla Firestore jsou mimo tento repozitář.

Hlavní části:

- `index.html` je vstupní stránka. Obsahuje společnou hlavičku, přepínač pohledů,
  šablonu karty, modální okno galerie a vložený modul, který spustí pohled karet.
- `scripts/journey-web.js` řídí načítání pohledů, práci s kartami a načítání
  detailů výletu. HTML jednotlivých pohledů načítá z `src/views/`.
- `src/views/` obsahuje HTML šablony karet/navigace, tabulky a administračního
  formuláře. Obsah šablon se vkládá do elementu `#view-content`.
- `scripts/form.js`, `scripts/table.js` a `scripts/administration.js` implementují
  administrační formulář, tabulku a jejich propojení.
- `src/typescript/` obsahuje TypeScriptové moduly a DTO. V projektu jsou vedle
  nich také JavaScriptové soubory se stejnými názvy.
- `scripts/typescript/` obsahuje moduly, které aplikace skutečně importuje
  za běhu. Tato kopie není výstupem deklarovaného sestavení.
- `firestore.rules` obsahuje pravidla Firestore určená k nasazení a testování;
  změna tohoto souboru se na Firebase automaticky nenasadí bez samostatného
  nastavení deploymentu pravidel.
- `styles/` obsahuje styly společné stránky, navigace, karet, administrace
  a komponent.
- `src/data/` obsahuje datové zálohy JSON. Nejde o zdroj, ze kterého by se
  aplikace automaticky naplňovala.

### Cesta běžné stránky

1. Prohlížeč načte `index.html` a jeho vložený modul.
2. Modul zavolá `JourneyWeb.showCardsViewAsync()`.
3. `JourneyWeb` načte `src/views/journeys-cards-view.html`, vyžádá z kolekce
   `journeys` seznam výletů seřazený podle `journeyDate` sestupně a sestaví
   postranní navigaci a vyhledávání.
4. Základní údaje pro kartu jsou v seznamu; po otevření karty se podrobnosti
   načtou samostatně podle Firestore ID dokumentu. Obrázky se zobrazují v galerii.
5. Tabulkový a formulářový pohled načítá stejná třída `JourneyWeb` a obsluhují
   je administrační moduly.

Pohledy se načítají přes absolutní cesty začínající `/src/...`; současné řešení
proto předpokládá nasazení v kořeni domény. Nasazení pod podadresářem by vyžadovalo
upravit cesty a ověřit také odkazy na obrázky.

## Data a Firestore

Konfigurace Firebase je v `src/typescript/components/FireBaseConfig.ts`
(za běhu se importuje její JavaScriptová kopie z `scripts/typescript/`).
Klient používá projekt Firestore `journey-web-889`. Pravidla a oprávnění
Firestore nejsou součástí tohoto repozitáře.

### Kolekce používané aplikací

| Kolekce | Použití |
| --- | --- |
| `journeys` | Výletové záznamy, seznam, detail i administrační úpravy. |
| `journey-members` | Návrhy členů sestavy; nové texty může našeptávač přidat. |
| `route-points` | Návrhy bodů trasy; nové texty může našeptávač přidat. |
| `users` | Uživatelský profil a role načítané po přihlášení Googlem. |
| `journeys-imported` | Cíl funkce importu; záznamy se do této kolekce přidávají jako nové dokumenty. |

### Záznam výletu

`src/typescript/dto/JourneyDto.ts` popisuje hlavní tvar výletu. Běžný záznam
obsahuje:

- `journeyId`, `title`, `year` a `journeyDate`;
- `journeyMembers` a `routePoints` jako pole textů;
- volitelné číselné hodnoty `routeLength`, `metersClimbed`,
  `altitudeLowest` a `altitudeHighest`;
- volitelné odkazy `photoGalleryThumbnailUrl`, `journeyRouteThumbnailUrl`
  a `journeyRouteUrl`;
- `photoGalleryItems`, pole položek `{ url, description }`;
- volitelné HTML řetězce `restaurantsHtml` a `storyHtml`;
- volitelný stav `status` (`todo`, `inprogress`, `finished`).

`journeyDate` je v aplikačních datech Firestore Timestamp; DTO používá `Date`
a převody řeší `ConvertUtil`. Firestore ID dokumentu (`docId`) je odlišné
od aplikačního `journeyId`.

## Vývoj a sestavení

### Lokální vývoj a sestavení

- Závislostí pro vývoj je TypeScript (`package.json`); produkční SDK se načítá
  přímo z CDN. Zamčené verze závislostí jsou v `package-lock.json`.
- `npm ci` obnoví lokální vývojovou závislost podle lockfile.
- `npm run build` spouští `tsc --project tsconfig.json`. Výstup TypeScriptu se
  zapisuje vedle `.ts` souborů do `src/typescript/`; sestavení nekopíruje
  aktualizovaný výstup do `scripts/typescript/`.
- Bez zápisu lze ověřit typy příkazem
  `npx tsc --project tsconfig.json --noEmit`.
- `tsconfig.json` zapíná `strict`, ale zahrnuje pouze
  `src/typescript/**/*.ts`. JavaScriptové běhové soubory v `scripts/` nejsou
  tímto příkazem typově kontrolované.
- V `package.json` není funkční testovací sada, lint ani formatter.
  `npm test` je záměrná výchozí chyba („no test specified“).
- Projekt neobsahuje skript pro lokální webový server. Otevření HTML přes
  `file://` není vhodné: aplikace načítá ES moduly, HTML pohledů a Firebase
  z HTTP(S). Konfigurace `.vscode/launch.json` předpokládá server na
  `http://localhost:8080`.

## Rozsah a ověření tohoto přehledu

Popis odpovídá zdrojovému kódu v repozitáři. Nezahrnuje ověření živé databáze,
hostingu ani pravidel Firestore. Změny kvality a bezpečnosti eviduje
[`auditní-požadavky.md`](./auditní-požadavky.md); funkční požadavky uživatelů
jsou v [`funkční-požadavky.md`](./funkční-požadavky.md).
