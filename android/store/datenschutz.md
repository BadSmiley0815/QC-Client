# Datenschutzerklärung der App „QC.HTML“

Stand: 29.12.2026 (Entwurf, nicht rechtlich geprüft)

Diese Erklärung gilt für die Android-App „QC.HTML“ (Paket `io.github.badsmiley0815.qcclient`).
Die App ist ein Client für die QuadClient-Visualisierung eines Gira HomeServers.

## Kurz gesagt

Die App sendet keine Daten an den Entwickler. Es gibt kein Konto beim Entwickler, keine Werbung
und keine Auswertung der Nutzung. Die App spricht mit Ihrem eigenen HomeServer und – nur wenn Sie
es einrichten oder nutzen – mit den unten genannten Diensten.

## Was die App auf dem Gerät speichert

Im privaten Speicher der App liegen:

- die Adresse Ihres HomeServers und der Fingerabdruck seines Zertifikats,
- Ihr Benutzername und, wenn „Passwort auf diesem Gerät merken“ gewählt ist, Ihr Passwort für den HomeServer,
- Ihre Einstellungen (Ansicht, Favoriten, gewählter Ort für das Wetter und Ähnliches),
- falls eingerichtet: Fernzugriffs-ID und Authentifizierungsschlüssel.

Diese Daten sind von der Cloud-Sicherung und vom Geräteumzug ausgenommen. Sie verschwinden,
wenn Sie die Daten der App löschen oder die App deinstallieren.

## Mit wem die App Verbindung aufnimmt

**Ihr HomeServer.** Die App meldet sich mit Ihren Zugangsdaten an und tauscht die Daten der
Visualisierung aus (Zustände, Schaltbefehle, Archive, Kamerabilder). Der HomeServer steht bei
Ihnen; der Entwickler hat darauf keinen Zugriff.

**Fernzugriff (nur wenn eingerichtet).** Ist der HomeServer im Netz nicht erreichbar, läuft
die Verbindung über den Fernzugriffsdienst unter `httpaccess.net`, den Ihr Fernzugriffsmodul
(Gira S1 oder ise Remote Access) nutzt. Dabei werden Fernzugriffs-ID und
Authentifizierungsschlüssel übertragen. Für diesen Dienst gelten die Bedingungen seines Betreibers.

**Open-Meteo (nur mit dem Wetter-Plugin).** Für die Vorhersage und die Ortssuche fragt die App
bei Open-Meteo (`api.open-meteo.com`, `geocoding-api.open-meteo.com`) an. Übertragen werden der
Suchbegriff bzw. die Koordinaten des gewählten Orts, auf drei Nachkommastellen gerundet; wie bei
jedem Abruf im Internet sieht der Dienst dabei Ihre IP-Adresse.

**Seiten und Kameras Ihrer Visualisierung.** Sind in Ihrer Visualisierung Webseiten oder
Kameras eingebunden, ruft die App deren Adressen ab. Welche das sind, legt die Visualisierung fest.

**Links.** Fremde Links öffnet die App im Browser des Geräts.

## Berechtigungen

- **Internet** und **Netzwerkstatus**: für die Verbindung zum HomeServer und den Wechsel
  zwischen direktem Weg und Fernzugriff.
- **Ungefährer Standort**: wird nur abgefragt, wenn Sie in der Ortswahl des Wetter-Plugins
  „Gerätestandort“ wählen. Die Koordinaten werden gerundet als Ort für die Vorhersage
  gespeichert und an Open-Meteo übertragen. Ohne diese Auswahl nutzt die App den Standort nicht.

## Weitergabe

Der Entwickler erhält, speichert und verkauft keine Daten der Nutzerinnen und Nutzer.

## Löschen

Alle Daten der App liegen auf Ihrem Gerät. Sie löschen sie über die Android-Einstellungen
(Apps → QC.HTML → Speicher → Daten löschen) oder durch Deinstallieren. „Fernzugriff abschalten“
in der App löscht ID und Schlüssel.

## Kinder

Die App richtet sich nicht an Kinder.

## Quelltext

Die App ist freie Software (GPL-3.0). Was sie tut, lässt sich im Quelltext nachlesen:
https://github.com/BadSmiley0815/QC-Client

## Kontakt

Über die im Google-Play-Eintrag der App angegebene E-Mail-Adresse des Entwicklers oder über
https://github.com/BadSmiley0815/QC-Client/issues

## Änderungen

Ändert sich das Verhalten der App, wird diese Erklärung angepasst; der Stand steht oben.
