# Auditní požadavky

Evidence úkolů zaměřených na bezpečnost, spolehlivost, přístupnost a
udržovatelnost. Nejde o nové funkce požadované uživateli. Stav „Otevřeno“
znamená, že úkol dosud nebyl vyřešen ani ověřen.

## Otevřené požadavky

### AUD-01 — Vynucovat oprávnění na straně Firestore

- **Priorita:** vysoká
- **Stav:** návrh pravidel připraven; čeká na migraci admin profilu a testy v Firebase
- **Požadavek:** Prověřit a nastavit pravidla Firestore pro `journeys`, `users`,
  `journey-members`, `route-points` a `journeys-imported`. Přístup k čtení,
  vytváření, úpravám a mazání musí být omezen podle ověřené identity a role;
  oprávnění nesmí být založeno pouze na skrytí prvků v UI nebo klientském JSON.
- **Kritérium splnění:** Pravidla jsou v repozitáři nebo zdokumentované
  deployment konfiguraci a testy prokazují povolené i zamítnuté operace pro
  nepřihlášeného uživatele, běžného uživatele a administrátora.
- **Poznámka:** Pravidla nejsou v současném repozitáři, proto nelze potvrdit,
  zda je přístup skutečně omezen.
- **Připraveno:** Návrh pravidel je v `firestore.rules`. Ověřuje Google
  přihlášení Firebase, povoluje veřejné čtení `journeys`, `journey-members`
  a `route-points`, zápis povoluje pouze adminovi. Role ve `users` si uživatel
  nemůže sám povýšit; vlastní profil může vytvořit pouze s rolí `reader`.
- **Blokátor nasazení:** Firebase UID admina se liší od ID jeho stávajícího
  dokumentu `users`. Je nutné vytvořit odpovídající dokument pod Firebase UID
  se zachovanou rolí `admin` a nasadit změnu kódu, která ukládá profily pod
  Firebase UID. Nejdřív ověřit pravidla v Rules Playground / Emulator Suite;
  pravidla nejsou zatím publikována ani ověřena proti produkčním datům.

### AUD-02 — Ověřovat identitu pro autorizované operace

- **Priorita:** vysoká
- **Stav:** částečně implementováno; čeká na konfiguraci Firebase a AUD-01
- **Požadavek:** Nahradit spoléhání na klientské dekódování Google ID tokenu
  ověřeným autentizačním mechanismem pro přístup k datům. Původní `parseJwt()`
  pouze dekódoval payload; neověřoval podpis, vydavatele, audience ani platnost.
- **Kritérium splnění:** Oprávnění vyhodnocují ověřenou identitu (například
  Firebase Authentication a pravidla Firestore, případně důvěryhodný server);
  změna `sessionStorage` sama o sobě nepřidá uživateli oprávnění.
- **Provedeno:** Google credential se předává Firebase Authentication přes
  `signInWithCredential()`. Stav přihlášení a profil se načítají přes Firebase
  Auth; klientský token ani role v `sessionStorage` už nejsou zdrojem identity.
  Přihlášení používá session persistence a odhlášení ukončuje Firebase session.
- **Zbývá:** V Firebase Console povolit Google provider a ověřit OAuth client
  a nasazované domény. Dokončení vyžaduje také pravidla z AUD-01 a ověření
  zamítnutých Firestore operací pro nepřihlášené a neoprávněné identity.

### AUD-03 — Bezpečně vykreslovat nedůvěryhodný obsah

- **Priorita:** vysoká
- **Stav:** otevřeno
- **Požadavek:** Prostý text z Firestore a formulářů vykreslovat přes DOM API,
  například `textContent`, nikoli jako HTML. Pro podporované formátování
  `restaurantsHtml`, `storyHtml` a popisků stanovit povolené značky a atributy
  a obsah před vykreslením sanitizovat.
- **Kritérium splnění:** Názvy, body trasy, popisky a bohatý text jsou
  vykreslovány podle své deklarované datové podoby; nepovolené značky,
  atributy a nebezpečné URL se nezpracují jako aktivní obsah.
- **Dotčené části:** navigace, tabulka, vyhledávání, galerie a karta výletu.

### AUD-04 — Zpracovávat chybové stavy načítání

- **Priorita:** střední
- **Stav:** otevřeno
- **Požadavek:** Nezaměňovat chybu Firestore za prázdný seznam a při chybě
  načtení pohledu vždy obnovit stav loaderu. Uživatel musí dostat srozumitelnou
  informaci o neúspěšné operaci.
- **Kritérium splnění:** Chyby `Firebase.readDataAsync()` jsou předány volajícímu
  nebo explicitně zobrazeny; loader se skryje i při výjimce a selhání se
  nezobrazuje jako úspěšně načtená prázdná stránka.

### AUD-05 — Sjednotit TypeScriptové zdroje a běhové JavaScripty

- **Priorita:** střední
- **Stav:** otevřeno
- **Požadavek:** Stanovit jediný zdroj pravdy pro moduly. Aplikace importuje
  `scripts/typescript/*.js`, zatímco TypeScriptové sestavení zapisuje do
  `src/typescript/`; kopie `Navigation.js` a `SearchField.js` se liší.
- **Kritérium splnění:** Změna zdrojového modulu reprodukovatelně vytvoří
  JavaScript, který se skutečně používá při běhu; build nebo CI ověřuje, že
  běhový výstup odpovídá zdroji.

### AUD-06 — Zajistit bezpečný a jednoznačný import záloh

- **Priorita:** střední
- **Stav:** otevřeno
- **Požadavek:** Jasně určit, zda import slouží k obnově původní kolekce, nebo
  k oddělenému uložení. Současný export obsahuje položky `{ id, docData }`,
  zatímco import zapisuje `docData` jako nové dokumenty do `journeys-imported`
  a původní `id` ignoruje. Validovat JSON a zpracovat chyby čtení i zápisu.
- **Kritérium splnění:** Zamýšlený postup je zdokumentován, chybné soubory
  nezpůsobí částečně úspěšný výsledek bez upozornění a záznamy jsou ukládány
  podle definované strategie včetně zacházení s ID.

### AUD-07 — Odstranit nebo archivovat nepoužívané vstupy

- **Priorita:** nízká
- **Stav:** otevřeno
- **Požadavek:** Prověřit `scripts/main.js` a `scripts/deprecated_navigation.js`.
  První soubor není importován z `index.html` a volá neexistující
  `JourneyWeb.createCards()`; druhý obsahuje starší navigaci. Odstranit je až
  po ověření, že nejsou používány jiným způsobem, nebo je jasně označit jako
  archiv.
- **Kritérium splnění:** V repozitáři jsou pouze podporované vstupy, případně
  je účel archivovaných souborů jednoznačně uveden.

### AUD-08 — Ošetřit speciální znaky ve vyhledávání

- **Priorita:** střední
- **Stav:** otevřeno
- **Požadavek:** Escapovat vyhledávací řetězec použitý v regulárním výrazu
  `SearchField.highlightText()` nebo použít jiný bezpečný způsob zvýraznění.
- **Kritérium splnění:** Dotazy obsahující znaky významné pro regulární výrazy
  nehází výjimku a hledají doslovný text; zobrazení výsledků využívá bezpečné
  vykreslení dle AUD-03.

### AUD-09 — Zlepšit přístupnost ovládacích prvků

- **Priorita:** střední
- **Stav:** otevřeno
- **Požadavek:** Doplnit `lang="cs"`, sémantické a klávesnicí ovladatelné prvky
  navigace a galerie, viditelné focus stavy, popisky a správné alternativní
  texty obrázků.
- **Kritérium splnění:** Základní navigaci, přepínání fotografií, otevírání
  a zavírání galerie lze ovládat klávesnicí a ovládací prvky mají přístupné
  názvy.

### AUD-10 — Opravit výběr roku v tabulce

- **Priorita:** střední
- **Stav:** otevřeno
- **Požadavek:** Odstranit pevný seznam roků nebo jej spolehlivě aktualizovat
  a připojit obsluhu mobilního `<select>`. Výběr roku musí filtrovat stejná data
  na desktopu i mobilu.
- **Kritérium splnění:** Dostupné roky odpovídají datům a aktuálnímu roku;
  změna desktopového i mobilního ovládání načte stejný filtr.

### AUD-11 — Zabránit opakované inicializaci vyhledávání

- **Priorita:** nízká
- **Stav:** otevřeno
- **Požadavek:** Zajistit, aby opakované otevření pohledu karet znovu
  neregistrovalo globální obsluhy událostí a zbytečně nenačítalo stejná data.
- **Kritérium splnění:** Po opakovaném přepínání pohledů zůstává jedna aktivní
  obsluha pro aktuální vyhledávání a nedochází k růstu globálních posluchačů.

### AUD-12 — Zavést automatické kontroly kvality

- **Priorita:** střední
- **Stav:** otevřeno
- **Požadavek:** Doplnit automatické testy pro převody dat a validaci,
  typovou kontrolu běhového JavaScriptu a lint/format kontrolu; zachovat
  stávající TypeScript `strict` režim a postupně omezit `any` a
  `@ts-ignore`.
- **Kritérium splnění:** Kontroly lze spustit definovanými příkazy z
  `package.json` a běží před sloučením změn. Neexistující nebo neúspěšná test
  sada nesmí být prezentována jako úspěšná.

### AUD-13 — Ověřovat jednoznačnost aplikačního ID výletu

- **Priorita:** nízká
- **Stav:** otevřeno
- **Požadavek:** Zabránit duplicitním hodnotám `journeyId`, na které se
  aplikace odkazuje při navigaci a vyhledávání.
- **Kritérium splnění:** Před uložením nového nebo upraveného výletu se ověří
  jedinečnost ID a uživatel dostane jasnou informaci při konfliktu.

## Pravidla evidence

- Nové požadavky zapisovat jako samostatné položky s prioritou a ověřitelným
  kritériem splnění.
- Při zahájení práce změnit stav na „Probíhá“, po ověření na „Splněno“.
- Požadavky na nové nebo změněné funkce pro uživatele evidovat v
  `funkční-požadavky.md`, nikoli zde.
