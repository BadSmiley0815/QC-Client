# Store-Eintrag für Google Play (Entwurf)

Entwurf vom 29.12.2026 für die App „QC.HTML“ (Paket `io.github.badsmiley0815.qcclient`).
In die Play Console eingetragen ist davon noch nichts.

Grenzen laut Play-Console-Hilfe: App-Name 30 Zeichen, Kurzbeschreibung 80 Zeichen,
vollständige Beschreibung 4.000 Zeichen.

## App-Name

```
QC.HTML
```

## Kurzbeschreibung

```
In Entwicklung: freier Client für den Gira HomeServer – QuadClient-Visu mobil
```

## Vollständige Beschreibung

```
NOCH IN ENTWICKLUNG
Diese App ist noch nicht fertig. Es fehlen noch Funktionen, es können Fehler auftreten, und Aussehen und Bedienung ändern sich noch. Fehler und Wünsche bitte auf GitHub melden (Adresse unten).

QC.HTML bringt die Visualisierung, die im Gira HomeServer für den QuadClient angelegt ist, auf Handy und Tablet. Die App lädt Räume, Gewerke, Menü, Funktionen und Schaltuhren direkt vom HomeServer. Im Experten muss dafür nichts vorbereitet und auf dem HomeServer nichts installiert werden.

SO GEHT ES LOS
• Adresse des HomeServers eintragen
• Zertifikat des HomeServers einmal bestätigen
• mit einem QuadClient-Benutzer anmelden – dessen Rechte gelten unverändert

FUNKTIONEN
• Schalten, Dimmen, Rollladen und Jalousie, Heizung, RGB, Tunable White, Taster, Szenen abrufen und lernen, Werteingabe, Schalten mit PIN
• Schaltuhren anzeigen, anlegen, ändern und löschen – mit Uhrzeit, Zufall, Sonnenauf- und -untergang, Wochentagen und Sondertagen
• Plugins: Wertanzeige, Diagramm, Balkendiagramme, Kamera, Kamera-Archiv, Meldungsarchiv, Meldeanlage, KNX-Alarmzentrale, Sonos, Ressourcen, Energiefluss, Wetter
• Eigene Plugins, die in den Apps des Herstellers nicht laufen
• Zwei Ansichten: „Modern“ und „Klassisch“ (Aufbau wie der QuadClient unter Windows); am Handy eine Spalte, am Tablet vier Quadranten
• Hell und Dunkel, Favoriten, automatisches Wiederverbinden nach einem Neustart des HomeServers

FERNZUGRIFF
Wer ein Fernzugriffsmodul (Gira S1 oder ise Remote Access) hat, trägt Fernzugriffs-ID und Authentifizierungsschlüssel ein. Zu Hause verbindet die App direkt, unterwegs über den Fernzugriff, und wechselt selbst.

SICHERHEIT UND DATEN
• Die App verbindet sich nur mit dem eigenen HomeServer und, falls eingerichtet, mit dem Fernzugriff.
• Sie merkt sich den Fingerabdruck des HomeServer-Zertifikats und lässt danach nur genau dieses Zertifikat zu.
• Anmeldung und Einstellungen bleiben auf dem Gerät und sind von Cloud-Sicherung und Geräteumzug ausgenommen.
• Keine Werbung, keine Auswertung der Nutzung, kein Konto beim Entwickler.
• Die Wettervorhersage kommt von Open-Meteo. Der Standort des Geräts wird nur abgefragt, wenn man ihn im Wetter-Plugin selbst auswählt.

VORAUSSETZUNGEN
• Gira HomeServer oder FacilityServer mit einer eingerichteten QuadClient-Visualisierung
• Android 8 oder neuer

OFFENER QUELLTEXT
QC.HTML ist freie Software unter der GPL-3.0. Quelltext, Änderungsprotokoll und Fehlermeldungen: https://github.com/BadSmiley0815/QC-Client

HINWEIS
Dies ist ein unabhängiges Projekt und kein Produkt der Gira Giersiepen GmbH & Co. KG. Es wird von Gira weder unterstützt noch geprüft. „Gira“, „HomeServer“ und „QuadClient“ sind Namen bzw. Marken ihrer jeweiligen Inhaber und dienen hier nur der Beschreibung, wofür die App gedacht ist.
```

## Weitere Angaben beim Anlegen

| Feld | Vorschlag |
|---|---|
| App oder Spiel | App |
| Kostenlos oder kostenpflichtig | Kostenlos |
| Standardsprache | Deutsch (Deutschland) |
| Kategorie | Haus & Garten (so heißt die Kategorie in meiner Erinnerung; in der Play Console nachsehen) |
| Kontakt-E-Mail | die Adresse des Entwicklerkontos |
| Website | https://github.com/BadSmiley0815/QC-Client |
| Datenschutzerklärung | Adresse von `datenschutz.md` auf GitHub, sobald die Datei eingecheckt ist |
| Enthält Werbung | Nein |

## Zugang für Googles Prüfer

Die App zeigt ohne HomeServer nur die Einrichtung. Google verlangt für Bereiche hinter einer
Anmeldung eine Anleitung oder einen Testzugang (Seite „App-Inhalte“ → „App-Zugriff“).
Einen öffentlich erreichbaren Test-HomeServer gibt es nicht. Das ist offen und vor dem
Einreichen zu klären (siehe Abschnitt „Offen“).

## Abschnitt „Datensicherheit“ (Vorschlag)

Grundlage: Quelltext von `MainActivity.java` und `qc.html`, Stand v0.9.85-a10.

- Der Entwickler betreibt keinen Server; die App sendet nichts an ihn.
- Keine Werbe- oder Analyse-Bibliotheken; die App besteht aus einer Java-Datei und `qc.html`.
- Anmeldung, Einstellungen, Fernzugriffs-ID und -Schlüssel liegen nur im privaten Speicher der App.
- Ungefährer Standort: nur wenn man im Wetter-Plugin „Gerätestandort“ wählt. Die auf drei
  Nachkommastellen gerundeten Koordinaten gehen dann mit der Abfrage der Vorhersage an Open-Meteo.

Vorschlag für das Formular: „Es werden keine Nutzerdaten erhoben oder weitergegeben.“
Begründung für den Standort: Googles Hilfe nimmt Übertragungen aus, die auf einer vom Nutzer
ausgelösten Aktion beruhen, bei der er mit der Weitergabe rechnet. Das ist meine Lesart der Hilfe,
keine Auskunft von Google; wer sichergehen will, gibt „Ungefährer Standort – weitergegeben,
optional, für App-Funktionen“ an.

## Grafiken

| Datei | Zweck | Vorgabe von Google |
|---|---|---|
| `grafik/symbol-512.png` | App-Symbol | 512 × 512, 32-Bit-PNG mit Alphakanal, höchstens 1.024 KB |
| `grafik/vorstellungsgrafik-1024x500.png` | Vorstellungsgrafik | 1.024 × 500, JPEG oder 24-Bit-PNG ohne Alphakanal |
| `grafik/handy-*.png` (8) | Screenshots Handy, 1.080 × 1.920 | mindestens 2, JPEG oder 24-Bit-PNG ohne Alphakanal, 320 bis 3.840 Pixel, längere Seite höchstens doppelt so lang wie die kürzere; empfohlen mindestens 4 mit 1.080 × 1.920 |
| `grafik/tablet7-*.png` (4) | Screenshots 7-Zoll-Tablet, 1.920 × 1.200 | wie oben |
| `grafik/tablet10-*.png` (4) | Screenshots 10-Zoll-Tablet, 2.560 × 1.600 | wie oben |

Die Screenshots sind am 29.12.2026 im Android-Emulator (Android 16) mit v0.9.85-a10 aufgenommen,
gegen einen nachgebauten HomeServer mit der erfundenen Demo-Visu aus `test/` – keine echte Anlage.
Handy- und Tablet-Format sind über die Bildschirmgröße des Emulators eingestellt, nicht an echten
Geräten aufgenommen. Die Wettervorhersage in den Bildern kam beim Aufnehmen von Open-Meteo.
In den Tablet-Bildern der Ansicht „Modern“ steht links oben die Testadresse `10.0.2.2:8443`.

## Offen

- Zugang für Googles Prüfer (siehe oben).
- In der Datenschutzerklärung steht als Kontakt nur der Verweis auf den Store-Eintrag und
  GitHub. Ob dort Name und E-Mail-Adresse stehen sollen, entscheidet der Entwickler.
- Die Texte sind nicht rechtlich geprüft, auch nicht der Hinweis zu den Markennamen.
