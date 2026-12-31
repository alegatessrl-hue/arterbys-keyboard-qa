# ARTERBY'S — tastiera vera gratis su GitHub Actions

Pacchetto pronto da copiare nella radice di un repository GitHub.

## Cosa prova
- **Android:** runner Ubuntu con KVM, Android Emulator Pixel 6 API 35, Chrome, Appium UiAutomator2, tastiera Android virtuale.
- **iPhone:** runner macOS, iPhone Simulator disponibile più recente, Safari, Appium XCUITest, tastiera iOS del simulatore.
- Apre Mappa Stellare, entra in “Personalizza i dati”, tocca Luogo/Titolo/Dedica, scrive carattere per carattere con accenti e apostrofo.
- Verifica tastiera mostrata, modalità `kbd-open`, lente attiva, campo e pulsante Fine sopra la tastiera, testo preservato.
- Carica screenshot, `report.md`, `report.json` e log Appium come artifact.

## Costo
- Repository **pubblico:** runner standard GitHub-hosted gratuiti, inclusi Linux e macOS, secondo le condizioni GitHub vigenti.
- Repository **privato:** consuma la quota Actions inclusa; macOS consuma più rapidamente. Controllare Billing prima di esecuzioni frequenti.
- Il workflow parte manualmente da **Actions → Tastiera Android e iPhone gratis → Run workflow** e quando cambiano i suoi file.

## Installazione
Copiare nella radice del repository:
- `.github/workflows/keyboard-android-ios.yml`
- `package.json`
- `package-lock.json`
- `scripts/keyboard-test.mjs`

Poi fare commit e push. Nessun secret richiesto per provare l'URL pubblico predefinito.

## Limiti onesti
È la vera tastiera di Android Emulator/iOS Simulator, non Samsung Keyboard su Galaxy fisico né tastiera su iPhone fisico. Non prova autofill personale, Samsung Internet, Instagram in-app browser o prestazioni hardware reali. Per il gate finale restano Samsung vero e iPhone vero.

## Sicurezza
- Permessi workflow: sola lettura contenuti.
- Nessun pagamento, account, invio modulo o dato reale.
- Testo usato: dati fittizi.
- Non attivare opzioni Appium che nascondono la tastiera: falserebbero la prova.
