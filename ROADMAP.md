# Roadmap

Stand: v0.9.86 · Reihenfolge: erst Funktionen, dann Komfort, App-Installation zum Schluss.

## 1 · Offene Prüfungen (Mitschnitt mit dem Original-QC)

- [ ] Menüpunkt „KO umschalten“ (`cmd type=5`) – Wert und Umschaltverhalten
- [ ] Zeitschaltuhr: Sonnenuntergang minus (`[14]=2` vermutet)
- [ ] Zeitschaltuhr: Sondertag „Gesperrt“
- [ ] Taster-Varianten `_5` / `_6`
- [ ] Szene auf dem HS speichern (Lernen) – Verhalten bestätigen
- [ ] Zeitschaltuhr-Aktionen bei Dimmern (Index der Aktionsliste)

## 2 · Funktionen (Stufe 1 „QC-Ersatz“)

- [ ] **Plugins** aus dem Menü
  - [x] Wertanzeige (v0.6.0, am HS bestätigt)
  - [x] Sonos (v0.6.1)
  - [x] Kamera live (v0.7.2) – Bilder über den HS (KO-Gateway-Endpunkt) oder Kameras ohne Anmeldung per https; Digest/http nur eingeschränkt
    - [x] Endpunkt-Kameras fast live, bis 5 Bilder/s (v0.9.2)
    - [x] Kamera-Proxy über Logikbaustein 14783 (v0.9.3; Baustein am HS bestätigt: 3 Axis-Kameras, Standbild + MJPEG-Strom)
    - [x] Eigenes Kamera-Plugin 99-2 „RTSP/ONVIF/MJPG“: Standbild/MJPEG wie 0-2 (v0.9.43; nachgebauter HS, echter HS offen)
  - [x] Kamera-Archiv (v0.6.2, am HS bestätigt)
  - [x] Meldungsarchiv (v0.6.3)
  - [x] Diagramme (v0.7.0, am HS bestätigt)
  - [x] Balkendiagramme (v0.7.1)
  - [ ] **Gira-Addins** (Webseiten des neuen Gira-HTML5-Clients, ab Experte 4.13 auf dem HS) im Client anzeigen
    - [x] Gastgeber-Kern und Wettervorhersage hinter Schalter (v0.9.42; am nachgebauten HS und mit Giras Wetter-Addin im Testbrowser, echter HS offen)
    - [ ] Einstellungen „für alle“ auf dem HS speichern (Schreibzugriff – erst nach Entscheidung)
    - [ ] Diagramm, Meldungsarchiv, Kamera-Archiv (Archivdaten), danach Kamera
    - [ ] Android-App: Laden des Addins aus der lokalen Seite prüfen
    - [ ] Vergleich mit Experte 4.14, sobald verfügbar; eigene Plugins (99-…) als Addin
  - [ ] Energieverbrauch (1-4) – zurückgestellt (14.11.: lieber später als eigene, neue Lösung statt Nachbau). Im Original ein Kostenrechner (Tarif, Abschlag, Prognose),
        der Einstellungen auf den HS zurückschreibt. Erster Schritt: reine Verbrauchsansicht mit Vorjahresvergleich, ohne Schreiben.
  - [ ] Sprechanlage
    - [ ] SIP-Client für das Gira TKS (Türkommunikation im Browser: Klingeln, Sprechen, Türöffner, Bild)
    - [ ] Türkommunikations-Client für Gira (wie der Gira TKS-Client unter Windows)
    - [ ] Gira System 106 (Türstation) einbinden
  - [x] Wetter (1-3) als eigene Lösung: Open-Meteo-Vorhersage + aktuelle Werte einer Wetterstation über eine Wertanzeige (v0.9.33)
    - [ ] optional: Werte von einem HS-Logikbaustein (z. B. Gira-Dienst) – über dieselbe Wertanzeige anschließbar
- [x] „Jetzt verbinden“-Knopf im Hinweis „Verbindung getrennt“ (v0.5.6)
- [x] Symbole aus der QC-Visu (v0.8.0)
- [ ] Eigene Entwickler-ID von Gira (angefragt 14.11.2026) – bis dahin vorläufig 99-…; danach alle eigenen Vorlagen umstellen, Vorlagen in eigenes Repository
  - [ ] Eigenes Wetter-Plugin (vorläufig 99-1, Repo QC-Plugin, C#): Ort und Stations-KOs im Experten, Anzeige im Windows-QC; danach liest der QC-Client dessen Einstellung (Unterstützung der verworfenen Vorlage 99-4 dabei wieder entfernen)
  - [ ] Eigenes Plugin „Energiefluss mit Verbrauchern“ (vorläufig 99-3, Repo QC-Plugin, C#): Grund-KOs, bis zu 17 Verbraucher (Name, Symbol, Anschlusspunkt) und Einzelwerte je Kreis (z. B. Wechselrichter, v0.9.63) im Experten, Anzeige im Windows-QC. Der QC-Client liest dessen Einstellung schon und zeichnet die Verbraucher (v0.9.61; nachgebauter HS, am echten HS mit Zufallswerten angesehen). Vorbild ist das Plugin 180-1, ursprünglicher Autor [johannesbonn](https://knx-user-forum.de/member/39809-johannesbonn) – im Plugin und in dessen README nennen
- [x] Eigene Symbole in Funktionsvorlagen: `tools/hsm-build.py` + Testvorlage 99-3 (im Windows-QC bestätigt; Client lädt sie ab v0.9.4 aus public)
- [x] Ansicht „Klassisch“ wie der Windows-QuadClient (v0.9.0)
  - [ ] Popups der Vorlagen im Original-Stil
    - [x] Importierte Vorlagen (z. B. 176-x): Popups aus der Vorlage, PIN, Werteingabe (v0.9.8) – Ablageort public_templates.xml am HS noch bestätigen
    - [x] Gira-Vorlagen: Popups mit Tasten, Wertfeldern, Schiebereglern (v0.9.26)
    - [ ] Eigene Vorlagen (Repo QC-Funktionsvorlagen) wie im Windows-QC darstellen: 99-2 Popup – Bezeichnung im Wertfeld liegt über dem Wert, Beschriftung der Knöpfe ohne Aktion rutscht unter den Knopf; 99-1 Popup – aktive Betriebsart/Lüfterstufe (selected_slot) prüfen
    - [ ] Gira-Popups mit Szene lernen/abrufen, Abläufen, Navigation, PIN-Verwaltung – bisher Einstellungsfenster
  - [x] Plugins in den Quadranten im Original-Stil (Diagramm, Sonos, Kamera – v0.9.1)
  - [ ] Farbbalken bei RGB-Zeilen, MyTouch, Notiz
- [ ] Fernzugriff über Gira S1 testen
- [ ] Fernzugriff über Gira S1 (Gira Remote Access API, seit v0.9.69 in `qc.html` und der Android-App): Anmeldung und Menü am 24.12.2026 über ein ise Remote Access bestätigt; noch prüfen – Schalten, Kamerabilder, Plugins, Wechsel lokal/Fernzugriff, Zeit- und Datenlimits, ein Gira S1 selbst. Seit v0.9.84 lassen sich ID und Schlüssel auch im Browser eintragen (lokal geöffnete Datei) – am echten S1 noch nicht ausprobiert. Offen: Schlüssel per Aktivierungscode abrufen (in der Beschreibung von Gira nicht enthalten).
- [ ] Realer HS-Neustart mit v0.5.x beobachten (Erkennung, Countdown, Wiederverbinden)

Alle Funktionsvorlagen, die in typischen Projekten vorkommen, sind bereits umgesetzt
(Schalten, PIN, Wert, Taster, Dimmer, Jalousie, Thermostat, Szene, RGB(W), Tunable White,
Status, Text, Zustandssymbol, Pegel, Müll, Link, Platzhalter, Zeitschaltuhren).

## 3 · GitHub

- [ ] Demo-Modus (läuft ohne HS mit dem Testprojekt aus `test/`)
- [ ] Releases mit Versionsnummer und ZIP (Android-APK: Bau per GitHub Actions bei Versions-Tag vorbereitet, `.github/workflows/android-apk.yml`; erster Lauf steht aus)
- [ ] Automatische Tests (GitHub Actions, `test/run-tests.js`)

## 4 · Stufe 2 „extended“ (optional)

- [ ] Erweiterungen über eigene WebApp / KO-Gateway
- [ ] Eigene HSL3-Bausteine einbinden (z. B. ONVIF-Kameras; Kamerabilder über den HS bereitstellen, damit sie im Browser ohne Anmeldung an der Kamera laufen)
- [ ] Experte-Schnittstelle (MCP-Server): Projekte ändern und übertragen ohne Mausklicks
- [ ] URL-Endpoints des HomeServers (Universal-Zeitschaltuhren, Archive mit Summe/Minimum/Maximum) – zurückgestellt (24.12.2026: wenn, dann ganz am Schluss). Offen ist, ob die Uhren des QuadClients dort überhaupt erscheinen; am HomeServer ist dazu nichts abgerufen, außer dass die Adresse ohne Anmeldung ablehnt.

## 5 · Zum Schluss: als App installierbar (PWA)

- [ ] `manifest.json`, Symbol, Service Worker neben `qc.html`
- [ ] Prüfen mit dem selbst signierten HS-Zertifikat (PC / Android / iOS)
