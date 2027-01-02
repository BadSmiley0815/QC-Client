# Changelog – Android-Hülle

Stand der Hülle (`-a<Nr>` hinter der Version von `qc.html`), neueste oben.
Änderungen am QC-Client selbst stehen in [`../CHANGELOG.md`](../CHANGELOG.md).

## a12 – Zurück-Geste fragt zuerst die Seite
- Die Zurück-Geste (Wischen vom Rand) und die Zurück-Taste rufen jetzt zuerst `window.qcBack()` in `qc.html` auf. Liefert die Seite `true`, ist sie einen Schritt zurückgegangen; liefert sie `false` (oberste Ebene), geht die App wie bisher in den Hintergrund.
- Anlass: Rückmeldung aus dem Test – in der Gebäudeansicht schloss die Zurück-Geste die App, statt eine Ebene zurückzugehen.
- Wirkt mit `qc.html` ab v0.9.91, die `qcBack` anbietet. Mit älteren Fassungen bleibt das Verhalten unverändert.
- Rückkehr aus dem Hintergrund und Netzwechsel (WLAN betreten oder verlassen): Die Hülle ruft jetzt immer `window.qcResume()` auf, auch ohne eingerichteten Fernzugriff. `qc.html` (ab v0.9.91) prüft dann die Verbindung und verbindet bei Bedarf sofort neu. Anlass: Nach einem kurzen Wechsel in eine andere App stand im Test „Anmeldung nicht bestätigt … neuer Versuch in 88 s“. Die Ursache dafür ist nicht belegt.
- Geprüft im Emulator (Android 16, Gestensteuerung) mit `qc.html` v0.9.91 in der Demo: Aus Menü → Erdgeschoss → Wohnen führen Zurück-Taste und Wischgeste vom Rand je eine Ebene zurück; im Hauptmenü geht die App in den Hintergrund. Nach Rückkehr aus dem Hintergrund steht die Seite unverändert. Nicht geprüft: an einem echten Gerät, an einem echten HomeServer, in der Ansicht „Klassisch“, der Aufruf bei Netzwechsel (nur gebaut) und ob `qcResume` den gemeldeten Fall behebt.

## a11 – Demo ohne HomeServer
- Die Einrichtung (Schritt 1, Adresse des HomeServers) hat einen dritten Knopf „Demo ansehen“. Er öffnet die in `qc.html` ab v0.9.88 eingebaute Demo mit einer erfundenen Visualisierung und simulierten Werten – ohne HomeServer, ohne Netz und ohne Zugangsdaten. Gedacht für alle, die die App erst ansehen wollen, und für die Prüfer von Google Play.
- Die Hülle liefert dafür nur die Seite aus (`https://demo.invalid/qc-app/qc.html?demo=1`; die Adresse wird nie aufgelöst). Gespeichert wird nichts, eine eingerichtete Adresse bleibt erhalten.
- „Demo beenden“ in der Demo führt zurück: zur Einrichtung, oder zum eingerichteten HomeServer, wenn es einen gibt.
- Geprüft im Emulator (Android 16) mit abgeschaltetem WLAN und Mobilfunk: Demo startet, ein Raum öffnet sich, Beenden führt zur Einrichtung zurück. Nicht an einem echten Gerät geprüft.
- Offen: Die Dialoge der Hülle sind nur deutsch; `qc.html` zeigt die Demo auf englisch eingestellten Geräten englisch.
- Neu: [`TESTEN.md`](TESTEN.md), die Anleitung für Tester (Entwurf; die Testergruppe und der geschlossene Test bei Google Play sind noch nicht eingerichtet).

## Entwurf für den Store-Eintrag (Hülle unverändert)
- Neuer Ordner [`store/`](store/): Texte für Google Play (`store-eintrag.md`), Datenschutzerklärung (`datenschutz.md`) und Grafiken (Symbol 512 × 512, Vorstellungsgrafik 1.024 × 500, 8 Handy- und je 4 Tablet-Screenshots für 7 und 10 Zoll).
- Kurzbeschreibung und Beschreibung sagen ausdrücklich, dass die App noch in Entwicklung ist.
- Die Screenshots zeigen v0.9.85-a10 im Emulator (Android 16) mit der erfundenen Demo-Visu aus `test/`, nicht an echten Geräten aufgenommen.
- Texte und Datenschutzerklärung sind nicht rechtlich geprüft. In die Play Console eingetragen ist davon noch nichts.

## a10 – Vorbereitung für den Play Store
- Die App heißt am Gerät jetzt „QC.HTML“ statt „QC-Client“. Paketname und Signatur bleiben, sie lässt sich also über die vorhandene App installieren.
- Ziel-API-Level 36 (Android 16) statt 34: Das verlangt Google Play seit dem 31.08.2026 für neue Apps. Ab dieser Stufe zeichnet Android die App bis unter Statusleiste, Navigationsleiste und Kamera-Aussparung; die Hülle hält diese Ränder und die Bildschirmtastatur jetzt selbst frei. Die Zurück-Geste kommt über den neuen Weg (`OnBackInvokedCallback`), weil Android `onBackPressed` ab dieser Stufe nicht mehr von sich aus aufruft.
- `build.ps1` erzeugt neben der APK ein signiertes App-Bundle (`QC-Client-<Version>.aab`) zum Hochladen in die Play Console, sofern `bundletool` vorhanden ist; `setup-tools.ps1` lädt es und richtet `platforms;android-36` und `build-tools;36.0.0` ein. Ohne `bundletool` entsteht wie bisher nur die APK.
- Geprüft im Emulator mit Android 16: Start, Einrichtung, Ränder oben und unten, Bildschirmtastatur (Eingabefeld bleibt sichtbar), Zurück-Taste, kein Absturz. Das App-Bundle ist mit `bundletool` geprüft und lässt sich zu einer APK umwandeln; in die Play Console hochgeladen wurde es nicht. Auf älteren Android-Versionen (unter 15) nicht nachgeprüft.
- Am echten Gerät (Pixel 9) vom Nutzer am 25.12.2026 mit „Passt“ bestätigt (läuft wie die bisherige App, Ränder und Zurück-Geste); ein Protokoll oder Bild davon liegt nicht vor.

## a9 – Seiten, die das Einbetten verbieten, als eigene Seite
- Verbietet eine eingebettete Webseite das Einbetten (Antwortkopf `X-Frame-Options`, z. B. Home Assistant), zeigte der WebView bisher „Webseite nicht verfügbar – net::ERR_BLOCKED_BY_RESPONSE“. Die App meldet das jetzt an `qc.html` (`qcFrameBlocked`, ab 0.9.83) und öffnet die Seite auf deren Bitte (`QCShell.openPage`) als eigene Seite über der Visu, mit „zurück“. Die Zurück-Taste geht erst in der Seite zurück und schließt sie dann.
- Die Seite läuft in einem eigenen WebView ohne die Brücke `QCShell`; angenommen werden nur http- und https-Adressen.
- Beim Verbinden pulsieren die vier Felder des App-Symbols, darunter steht nur noch „Verbinde …“ ohne die Adresse des HomeServers. `qc.html` (ab 0.9.83) zeigt dasselbe Bild weiter, bis die Visu steht.
- Geprüft im Emulator: Start, Verbindungs-Anzeige, Hintergrund und Zurück-Taste ohne Absturz; das Erkennen der Sperre und die eigene Seite sind dort nicht durchgespielt.
- Am echten Gerät (Pixel 9) vom Nutzer am 24.12.2026 mit „Passt“ bestätigt (Verbindungs-Anzeige und die gesperrte Seite); ein Protokoll oder Bild davon liegt nicht vor.

## a8 – Wechsel zwischen lokal und Fernzugriff ohne Neuladen
- Ist der Fernzugriff eingerichtet, bleibt die Seite unter der Adresse des HomeServers geladen. Beim Netzwechsel und bei der Rückkehr aus dem Hintergrund ruft die App nur noch `qcNet()` in `qc.html` (ab 0.9.73) auf; die Seite prüft den Weg und verbindet still neu. Kein dunkler Schirm, kein Neuladen.
- ID und Schlüssel bekommt nur die eigene Seite (`/qc-app/store` mit `x-qc-ra`, gleiche Prüfung wie beim gemeinsamen Speicher).
- Rückfall: Meldet die Seite, dass Abrufe über den Fernzugriff von der Adresse des HomeServers aus nicht gehen (`/qc-app/fernzugriff-alt`), lädt die App sie wie bisher über den Fernzugriff.
- Geprüft im Browser am nachgebauten HomeServer (Wechsel des Wegs, Zeichen, kein Neuladen). Im Emulator: Start mit und ohne erreichbaren Server, Hintergrund und Rückkehr ohne Absturz.
- Am echten Gerät (Pixel 9, ise Remote Access) vom Nutzer am 24.12.2026 bestätigt: Der Wechsel zwischen WLAN und Mobilfunk klappt. Ob dabei der neue Weg ohne Neuladen oder der Rückfall griff, ist nicht aus einem Protokoll belegt.

## a7 – Wechsel der Verbindung ohne Sprung ins Menü
- Beim Wechsel zwischen lokal und Fernzugriff zeigt die App „Wechsle die Verbindung …“ und prüft schneller (rund 1 s nach dem Netzwechsel statt 2,5 s). `qc.html` ab 0.9.71 öffnet danach wieder dieselbe Seite.
- Anlass: Bildschirmaufnahme des Nutzers (WLAN ein und aus) – nach jedem Wechsel stand die App im Menü. Der Wechsel selbst ist auf keinem Gerät neu ausprobiert.

## a6 – Fernzugriff sichtbar einrichten (a3 bis a5 waren Zwischenstände)
- **Neu:** Der Fernzugriff hat eine eigene Seite „Fernzugriff über Gira S1“: als Schritt 2 der Einrichtung (nach der Adresse des HomeServers, überspringbar) und später jederzeit über den Knopf „Fernzugriff über Gira S1 …“ auf der Willkommen-Seite und im Blatt „System“. Bisher stand er nur im Dialog hinter „lange aufs App-Symbol → Adresse ändern“.
- Die Seite zeigt, ob der Fernzugriff eingerichtet ist, erklärt, wo Fernzugriffs-ID und Authentifizierungsschlüssel stehen, und kann ihn wieder abschalten. Der gespeicherte Schlüssel wird nicht angezeigt; „anzeigen“ gilt nur für das gerade Getippte.
- Auch die Fehlerseite („nicht erreichbar“) hat jetzt den Knopf zum Fernzugriff.
- **Neu:** Der Weg wird im laufenden Betrieb neu geprüft – wenn die App wieder nach vorn kommt und bei einem Netzwechsel. Lokal hat Vorrang (schneller): Antwortet der HomeServer wieder unter seiner Adresse im Netz, wechselt die App von S1 auf direkt; antwortet er zweimal nicht, wechselt sie auf den S1. Die Seite lädt dabei neu. Dafür braucht die App die Berechtigung „Netzwerkstatus lesen“.
- **Neu:** Diagnose für den Fernzugriff: Die App baut den WebSocket auf Wunsch von `qc.html` selbst auf und nennt die Antwortzeile des Fernzugriffs (ohne Adresse, Schlüssel oder Anmeldung). Am echten Fernzugriff benutzt: Sie zeigte, dass der Dienst den eingetragenen Wert ablehnte (es war der Aktivierungscode).
- **Neu:** Anmeldung und Einstellungen (Ansicht, Größe, Favoriten …) gelten für beide Wege. Direkt und über den S1 sind für den Browser in der App zwei Adressen mit getrenntem Speicher; die App hält deshalb eine Kopie in ihrem privaten Speicher und gibt sie an beide weiter. „Passwort auf diesem Gerät merken“ ist in der App vorgewählt. Vom Nutzer am echten Handy bestätigt (24.12.2026): Die Anmeldung bleibt erhalten.
- Im Android-Emulator ausprobiert (Einrichtung in zwei Schritten, Überspringen, Zurück, Knopf auf der Willkommen-Seite, Meldung bei leerer Eingabe). Am echten Handy (Pixel 9, Mobilfunk) hat der Nutzer die Verbindung über ein ise „SMART CONNECT KNX Remote Access“ bestätigt: Anmeldung und Menü laden. Der Wechsel lokal/Fernzugriff im laufenden Betrieb ist nicht ausprobiert.

## a2 – Fernzugriff über den Gira S1
- **Neu:** Im Dialog „Adresse des HomeServers“ lassen sich Fernzugriffs-ID und Authentifizierungsschlüssel des Gira S1 eintragen (Gira Remote Access API). Antwortet der HomeServer im Netz nicht, lädt die App den QC-Client über `httpaccess.net`; zu Hause bleibt es bei der direkten Verbindung.
- Der Schlüssel liegt nur im privaten Speicher der App (von Sicherung und Geräteumzug ausgenommen) und wird im Dialog nicht wieder angezeigt.
- Gebaut und im Browser am nachgebauten HomeServer geprüft; an einem echten Gira S1 und auf einem echten Gerät noch nicht ausprobiert.

## Veröffentlichung
- **Neu:** GitHub Actions baut die APK bei jedem Versions-Tag und hängt sie an das Release (`.github/workflows/android-apk.yml`); Einrichtung der beiden Secrets siehe [`README.md`](README.md). An der Hülle selbst ändert sich nichts.

## a1 – erste Fassung
- **Neu:** QC-Client als Android-App (ab Android 8): `qc.html` steckt in der App und läuft im WebView unter der Herkunft des HomeServers – keine Installation auf dem HS, keine CORS-Freigabe nötig.
- **Neu:** Zertifikat des HomeServers einmal bestätigen; die App merkt sich den Fingerabdruck und warnt, wenn es sich ändert.
- **Neu:** Adresse des HomeServers beim ersten Start, später über langes Drücken auf das App-Symbol → „Adresse ändern“. Ganze Adresse (`https://<HS>/opt/hs-client/qc.html`) lädt die Seite vom HS statt aus der App.
- **Neu:** Kamerabilder per http erlaubt, fremde Links öffnen im Browser, Gerätestandort für die Ortswahl im Wetter-Plugin.
- **Neu:** Bau ohne Gradle/Android Studio: `setup-tools.ps1` (JDK + Android-Build-Tools) und `build.ps1`.
