# Changelog – QC-Client

Alle Versionen, neueste oben. Ausführlich mit Bildern: [changelog.html](changelog.html).
Datum = Veröffentlichung auf GitHub; Versionen vor 0.5.5 entstanden vor dem Repo.

## 0.9.92 – Seite „Einstellungen“ für beide Ansichten
- **Neu:** Aus dem Blatt „System“ (Modern) und dem Aufklappmenü „System“ (Klassisch) ist eine gemeinsame Seite „Einstellungen“ geworden, gegliedert in **Darstellung** (Startseite, Ansicht, Stil Klassisch, Größe, Sprache, Animation, Energiefluss), **Klassisch am Handy** (Zeilen, Rollen, lange Namen, Linien, Quer – nur in der Ansicht „Klassisch“ sichtbar; Tipp schaltet wie bisher weiter), **Verbindung und Daten** (Gira-Addins, Werte, Kamera-Proxy, Fernzugriff) und **Diagnose** (Protokoll anzeigen/kopieren), darunter „Abmelden“. Am Handy füllt die Seite den Bildschirm und rollt, am großen Bildschirm bleibt sie ein Blatt in der Mitte.
- **Geändert:** In „Klassisch“ öffnet „System“ jetzt diese Seite; das bisherige Aufklappmenü erscheint nicht mehr. Seine Einträge „Stil wechseln“, „Zufallswerte“ und „Ansicht: Modern“ stehen auf der Seite als „Stil Klassisch“, „Werte“ und „Ansicht“.
- Die Zurück-Geste der App (v0.9.91) schließt die Seite.
- **Geprüft:** am nachgebauten HomeServer im Browser (9 neue Prüfungen, die zwei zum alten Aufklappmenü aus v0.9.89 entfallen). Am echten Handy noch nicht ausprobiert.

## 0.9.91 – Rückmeldung des ersten Testers: Zurück-Geste, Neuverbinden, Zählerfarbe, Animation
- **Neu – Zurück-Geste in der App:** Die Seite bietet der Android-Hülle `window.qcBack()` an (die Hülle ruft es ab Stand a12 bei „Zurück“ bzw. der Wischgeste vom Rand zuerst auf). Reihenfolge: offenen Dialog, System-Menü, Log, aufgeklappte Zeile, Plugin- oder Webseiten-Ansicht schließen; sonst eine Ebene zurück; im Hauptmenü und auf der Anmeldeseite meldet die Seite „nichts zu tun“ – dann schließt die Hülle die App.
- **Behoben – Neuverbinden nach App-Wechsel:** Kam man aus einer anderen App zurück, konnte es sehr lange dauern, bis wieder Werte kamen (ein Tester maß rund 80 s). Vermutete Ursache, am echten Gerät nicht belegt: Das Gerät kappt den Socket im Hintergrund still, die Seite hält ihn weiter für offen und merkt es erst, wenn das Betriebssystem aufgibt. Jetzt schickt die Seite bei der Rückkehr ein Lebenszeichen (`80||`) und verbindet still neu, wenn 3 s lang nichts zurückkommt. Scheitert der erste Versuch nach der Rückkehr noch vor der Anmeldung, folgt einmal ein zweiter nach 3 s statt der Wartezeit von 90 s. Zusätzlich: kommt im Vordergrund 100 s lang gar nichts vom HS, wird neu verbunden. Für die Hülle gibt es dazu `window.qcResume()`.
- **Behoben – „Anmeldung nicht bestätigt (Passwort geändert?) – neuer Versuch in 90 s“ bei offener App:** Die Meldung entsteht, wenn nach einem Verbindungsabbruch der neue Socket zwar aufgeht, der HS aber 10 s lang keine Anmeldebestätigung schickt. Warum der HS in dem Fall nicht bestätigt, ist nicht belegt (das Protokoll unter System zeigt Code und Dauer des Abbruchs davor). Lief die Verbindung mit denselben Zugangsdaten in dieser Sitzung schon, wiederholt der Client jetzt zweimal zügig (nach 5 s und 15 s) mit dem Text „Verbindung wird neu aufgebaut“; erst danach wartet er 90 s, dann ohne den irreführenden Hinweis auf das Passwort. Mehr schnelle Versuche gibt es bewusst nicht: Bei wirklich geändertem Passwort könnten sie die Sperre des HS auslösen. Geht der Socket in 10 s gar nicht erst auf, heißt es jetzt „HomeServer nicht erreichbar“ mit neuem Versuch nach 5 s. Mit eingerichtetem Fernzugriff: Läuft die Verbindung direkt und verfehlt die Netzprobe ihre 1,2 s (nach einer Pause braucht der HS für eine neue https-Verbindung leicht länger), folgt eine zweite Probe mit 2,5 s, bevor der Client zum Fernzugriff wechselt.
- **Behoben – Zählerfarbe:** In der Ansicht „Modern“ zeigten Menükacheln den Zähler immer in der Akzentfarbe (grün), auch wenn im Experten z. B. Rot eingestellt war. Jetzt gilt die eingestellte Farbe wie in „Klassisch“. Offen: In „Klassisch“ war die Farbe schon umgesetzt; ob der Tester „Klassisch“ oder „Modern“ meinte, ist nicht bekannt.
- **Neu – Animation beim Wechsel der Ebene:** kurzer, dezenter Übergang (0,18 s; hinein von rechts, zurück von links) in „Modern“ und „Klassisch“. Abschaltbar unter System → „Animation beim Seitenwechsel“ bzw. im klassischen System-Menü „Animation: ein/aus“; die Wahl wird gemerkt. Bei „Bewegung reduzieren“ im System entfällt er von selbst.
- **Nicht umgesetzt – Browser-Plugin:** Der Client kennt diese Plugin-Klasse nicht, und im vorliegenden Projekt kommt sie nicht vor. Ohne die Einstellungsdatei eines solchen Plugins (Klasse und Feldnamen) wird nichts geraten.
- **Geprüft:** am nachgebauten HomeServer im Browser (11 neue Prüfungen). Am echten Handy und HomeServer noch nicht ausprobiert – insbesondere, ob der echte HS das Lebenszeichen wie in `docs/protokoll.md` beschrieben mit `81` beantwortet und ob die 80 s damit verschwinden. Die Zurück-Geste wirkt erst mit der Hülle a12.

## 0.9.90 – Klassisch am Handy: zweizeilige Zeilen über die ganze Breite
- **Geändert:** In der Stufe „zweizeilig“ (System → „Zeilen am Handy“, Hochformat) stehen die Felder jetzt vergrößert über die ganze Breite statt nur in den linken zwei Dritteln: ohne drittes Feld 1,75-fach bis zur Uhr, mit drittem Feld 1,3-fach in drei Spalten. Dadurch sind auch Werte und Tastentexte („50 %“, „Soll/Ist“, „EIN/AUS“) entsprechend größer. Die Zeilen sind dafür höher (112 bzw. 94 statt 80); „einzeilig“ und „groß“ bleiben, wie sie waren.
- **Geändert:** In der Stufe „einzeilig“ sind Werte und Tastentexte der Felder größer (bis 16 statt meist 12 px; übereinander stehende 15 px). Passt ein größerer Text nicht in die feste Breite der Vorlage, wird er schrittweise kleiner, notfalls bleibt die Größe der Vorlage. Symbole der Vorlagen bleiben, wie sie sind.
- **Behoben:** Unter der Leiste „Menü · Plugins · Favoriten · System“ blieb am Handy ein schwarzer Rest (bis knapp eine Zeile hoch), weil die Liste nur in ganzen Zeilen wuchs. Die Liste reicht jetzt bis an die Leisten, die untere Leiste schließt mit dem Bildschirm ab.
- Anlass: ein Bildschirmfoto vom Handy (0.9.89 in der App).
- **Geprüft:** am nachgebauten HomeServer im Browser in Handygröße (3 neue Prüfungen, 3 angepasst). Am echten Handy noch nicht ausprobiert – ob der Streifen dort ganz weg ist, zeigt erst das Gerät.

## 0.9.89 – Klassisch: System-Menü läuft nicht mehr aus dem Bild
- **Behoben:** Seit dem Sprach-Eintrag (0.9.87) war das System-Menü der Ansicht „Klassisch“ so lang, dass es bei breiterer Schrift oben aus dem Bild lief – der oberste Eintrag „Ansicht: Modern“ war dann nicht mehr erreichbar. Das Menü ist jetzt nie höher als die Bühne und rollt, wenn es nicht passt; die Einträge sind etwas flacher.
- Aufgefallen ist es am Testlauf auf GitHub (Linux, andere Schrift) direkt nach dem Hochladen der 0.9.88; unter Windows passte das Menü gerade noch. Die Tests melden gescheiterte Prüfungen auf GitHub jetzt zusätzlich als Anmerkung am Lauf.
- **Geprüft:** am nachgebauten HomeServer im Browser mit künstlich breiterer Schrift (2 neue Prüfungen). An einem echten Gerät nicht ausprobiert.

## 0.9.88 – Demo ohne HomeServer
- **Neu:** Auf der Anmeldeseite gibt es den Knopf **„Demo ansehen“** (englisch „View demo“). Er zeigt eine eingebaute, frei erfundene Visu – ohne HomeServer, ohne Zugangsdaten, ohne Netz. Dieselbe Demo startet auch über die Adresse mit `?demo=1` (für die Android-Hülle, bevor ein HomeServer eingerichtet ist).
- **Was die Demo zeigt:** Menü, Räume mit Licht, Dimmer, Rollladen, Heizung und Szenen, dazu die Plugins Wertanzeige, Diagramm, Balkendiagramme, Meldungsarchiv, Musik, Ressourcen, Energiefluss und Meldeanlage – in „Modern“ und „Klassisch“. Bedienung wird wie vom HomeServer zurückgemeldet, einige Werte bewegen sich. Nicht enthalten: Kameras, eingebettete Webseiten, Add-ins.
- **Kennzeichnung und Rückweg:** Oben steht „Demo · Werte simuliert ✕“; ein Tipp darauf oder „Demo beenden“ im Blatt „System“ bzw. im System-Menü führt zurück zur Anmeldung. In der Demo wird nichts auf dem Gerät gespeichert und nichts gesendet.
- Die Demo-Visu ist selbst erfunden (wie `test/demo_*`), sie enthält keine Dateien oder Auszüge von Gira; die Zeilen in „Klassisch“ stammen aus eigenen Minimal-Vorlagen und sehen deshalb schlichter aus als an einem echten HomeServer.
- **Geprüft:** im Browser ohne jedes Netz (14 neue Prüfungen: Start über Knopf und Adresse, kein Abruf und kein WebSocket, Bedienung mit Rückmeldung, Plugins, Klassisch, Beenden). In der Android-App und am Handy nicht ausprobiert.

## 0.9.87 – Englische Beschriftung, umschaltbar
- **Neu:** Die Oberfläche gibt es auf Deutsch und Englisch. Umschalten ohne Neuladen: in „Modern“ im Blatt „System“ („Sprache · Language“), in „Klassisch“ im System-Menü („Sprache: Deutsch“ / „Language: English“), auf der Anmeldeseite unten rechts. Die Wahl wird je Gerät gemerkt.
- **Voreinstellung:** Ohne eigene Wahl richtet sich die Sprache nach dem Gerät – Gerätesprache Deutsch → Deutsch, jede andere → Englisch.
- **Was übersetzt wird:** die eigenen Texte des Clients (Anmeldung, Menüs, Dialoge, Meldungen, Plugins, Zeitschaltuhr, Meldeanlage, Kamera, Wetter). Datum, Uhrzeit und Wochentage folgen der Sprache.
- **Was deutsch bleibt:** alles, was der HomeServer liefert – Namen von Räumen, Funktionen, Plugins und Kameras sowie die Texte der Vorlagen (z. B. Zustandstexte in „Klassisch“). Lautet ein solcher Text genau wie ein Text des Clients (z. B. „Aus“), erscheint er in Englisch mit übersetzt; Namen von Funktionen, Räumen und Kameras sind davon ausgenommen. Ebenfalls deutsch: Protokoll und Diagnose (für Rückfragen), Zahlen mit Dezimalkomma, die Willkommen-Seite der Android-Hülle.
- **Geprüft:** am nachgebauten HomeServer im Browser (10 neue Prüfungen: Gerätesprache, Umschalten in beiden Ansichten und auf der Anmeldung, zusammengesetzte Texte, Namen aus dem Projekt bleiben). Die Texte sind von der KI übersetzt und nicht von einem Muttersprachler gegengelesen; nicht jeder Dialog wurde in Englisch angesehen. Am echten HomeServer und am Handy nicht ausprobiert.

## 0.9.86 – Anmeldung: Port des HomeServers wird übernommen
- **Korrigiert:** Läuft der HomeServer nicht auf Port 443 (z. B. `https://<HS>:8443/…`), stand im Feld „HomeServer“ der Anmeldung nur der Name ohne Port; die Anmeldung ging dann an Port 443 und schlug fehl. Jetzt wird die Adresse der Seite samt Port vorbelegt, auch für den Zertifikats-Link. Eine gemerkte oder selbst eingetragene Adresse bleibt unverändert.
- **Korrigiert:** Kamera-Adressen auf dem HomeServer gelten auch dann als „eigener HomeServer“, wenn er mit Port eingetragen ist.
- **Geprüft:** am nachgebauten HomeServer im Browser (2 neue Prüfungen, Seite auf Port 8443). Der Fehler fiel im Android-Emulator gegen einen nachgebauten HomeServer auf Port 8443 auf. An einem echten HomeServer mit anderem Port nicht ausprobiert.

## 0.9.85 – Klassisch am Handy quer: links Funktionen, rechts Plugins
- **Neu, System → „Quer am Handy“ mit drei Stufen** (Tippen schaltet weiter, wird gemerkt): **2 Fenster** – links Funktionen, rechts Plugins. **1 Fenster, 2 Spalten** – Menü-Kacheln in vier Spalten, Funktionszeilen und Raumlisten in zwei Spalten nebeneinander (gelesen wie Text: 1 2 / 3 4), Plugins als eigene Seite über „Plugins“. **1 Fenster, volle Breite** – eine Funktion je Zeile über die ganze Breite: Name links, die Felder der Vorlage in festen Spalten in der rechten Hälfte, ganz rechts die Zeitschaltuhr als eigene Spalte (grün = aktiv, rot = aus, Tipp öffnet die Uhr). In dieser Stufe sind die Zeilen immer einzeilig; ein Tipp auf den Namen öffnet „Alle Einstellungen“.
- **Neu:** Liegt das Handy quer, zeigt die Ansicht „Klassisch“ zwei Spalten über die ganze Breite: links Menü und Funktionen (rollbar wie hochkant), rechts ein Plugin mit den Pfeilen zum Blättern; wischen geht dort auch. Bisher stand der Hochkant-Aufbau schmal in der Mitte, mit schwarzen Rändern links und rechts.
- Die Kopfzeile ist quer nur eine Zeile hoch (Titel links, Datum, Uhrzeit und Temperaturen rechts), damit mehr Zeilen in die geringe Höhe passen. „Plugins“ in der Leiste unten entfällt quer, weil die Plugins immer zu sehen sind.
- Ein quer gehaltenes Handy, das 900 Punkte oder breiter ist, bekam bisher die Tablet-Ansicht stark verkleinert; es zählt jetzt als Handy. Hochkant, Tablet und PC bleiben unverändert.
- **Geprüft:** am nachgebauten HomeServer im Browser mit 860 × 410 Punkten (17 neue Prüfungen). Am echten Handy (Android, App a10) hat Roman die Stufe „1 Fenster, volle Breite“ bestätigt; die beiden anderen Stufen hat er dort benutzt, ein Protokoll oder eine eigene Prüfung davon liegt nicht vor.

## 0.9.84 – Fernzugriff über den Gira S1 direkt im Browser eintragen
- **Neu:** Der Dialog „Fernzugriff über Gira S1“ (Willkommen-Seite und Blatt „System“) hat den Knopf „Hier verwenden“: Fernzugriffs-ID und Authentifizierungsschlüssel gelten dann für diese Seite – auch für eine lokal geöffnete `qc.html`. Antwortet der HomeServer nicht direkt (kurze Probe), verbindet die Seite über den Gira S1; zu Hause bleibt es bei der direkten Verbindung. Der Wechsel geschieht ohne Neuladen, das Zeichen in der Kopfzeile zeigt den Weg. Bisher ging das nur in der Android-App; im Browser gab es nur die Adresse zum Kopieren (die bleibt).
- **Ablage des Schlüssels:** Ohne Haken „auf diesem Gerät merken“ nur für den Tab (bis er geschlossen wird). Mit Haken liegt er unverschlüsselt im Speicher dieses Browsers, wie das gemerkte Passwort – auf fremden oder geteilten Rechnern nicht ankreuzen. „Entfernen“ im Dialog löscht ihn. Im Protokoll und in der Diagnose steht er nie.
- Lässt der Fernzugriff Abrufe von einer fremden Seite nicht zu (dann käme zwar die Verbindung, aber kein Projekt), sagt der Client das und bietet an, sich über den Fernzugriff vom HomeServer laden zu lassen (`/opt/hs-client/qc.html` muss dort liegen).
- Geprüft am nachgebauten HomeServer (Tests). **Am echten Gira S1 nicht ausprobiert:** Offen ist vor allem, ob der Fernzugriff Abrufe und den WebSocket von einer lokal geöffneten Datei annimmt – das zeigt erst ein Versuch dort. Ist das Zertifikat des HomeServers im Browser noch nicht bestätigt, hält die Probe ihn für nicht erreichbar und nimmt auch zu Hause den Weg über den S1.

## 0.9.83 – Android-App: Seiten, die das Einbetten verbieten, als eigene Seite
- **Neu:** Verbietet eine eingebettete Webseite das Einbetten (z. B. Home Assistant mit `X-Frame-Options`), zeigt die Android-App (Hülle a9) sie als eigene Seite über der Visu, mit „zurück“. Der Client merkt sich die Adresse und öffnet sie beim nächsten Mal gleich so; an der Stelle der Einbettung stehen ein Hinweis und der Knopf „Seite öffnen“.
- **Neu:** Ist die Anmeldung gemerkt, zeigt der Start statt der Anmeldeseite mit Adresse und Benutzer eine Verbindungs-Anzeige: Die vier Felder des App-Symbols pulsieren reihum, darunter „Verbinde …“. Schlägt die Verbindung fehl, dauert sie länger als 8 Sekunden oder tippt man darauf, erscheint die Anmeldeseite wie bisher. Die Android-App (Hülle a9) zeigt dasselbe Bild schon davor.
- Zur Einbettung im Browser: Dort kann der Client die Sperre der fremden Seite nicht erkennen und nicht umgehen.
- Geprüft: Client am nachgebauten HomeServer mit nachgestellter App; die App startet im Emulator ohne Absturz. Ob die App die Sperre wirklich meldet und die eigene Seite sauber öffnet, ist weder im Emulator noch am echten Gerät ausprobiert.

## 0.9.82 – „Klassisch“ am Handy: Szenen-Tasten mittig zwischen den Linien
- **Behoben:** In einzeiligen Zeilen saßen die Tasten der Szenen-Vorlage (z. B. Ein / Aus / Hand / Auto) nicht mittig zwischen den Trennlinien – rechts von jeder Taste war mehr Abstand als links. Die Tasten schließen jetzt ohne Zwischenraum an, die Linie steht genau in der Mitte.
- Geprüft am nachgebauten HomeServer; am echten Handy noch nicht ausprobiert.

## 0.9.81 – „Klassisch“ am Handy: durch die Plugins wischen
- **Neu:** Auf der Plugin-Seite blättert ein waagerechter Wisch zum nächsten (nach links) bzw. vorigen Plugin (nach rechts); die Pfeile oben bleiben. Auf Diagrammen blättert es nicht, dort zeigt der Finger weiter den Wert; ebenso nicht in Eingabefeldern und Reglern.
- Geprüft am nachgebauten HomeServer mit nachgestellten Berührungen; am echten Handy noch nicht ausprobiert.

## 0.9.80 – „Klassisch“ am Handy: Linien vor den Feldern einstellbar
- **Neu:** System → „Linien am Handy“: aus, dezent (Voreinstellung) oder deutlich. Gilt für die senkrechten Linien vor den Feldern der einzeiligen Zeilen; die Linie zwischen EIN und AUS kommt aus der Vorlage und bleibt.
- Geprüft am nachgebauten HomeServer; am echten Handy noch nicht ausprobiert.

## 0.9.79 – „Klassisch“: Zustandstext mittig, Linien vor den Feldern
- **Geändert:** Steht in einem Feld nur ein Text auf einer Fläche (z. B. „AUS“ beim Dimmer), sitzt er im Stil „Modern“ jetzt mittig statt am oberen Rand. Der Stil „Gira“ behält die Lage aus der Vorlage.
- **Neu:** Einzeilig am Handy steht vor jedem Feld eine dezente senkrechte Linie, so dass Name, Tasten und Zustand auch ohne farbige Tasten klar getrennt sind (Name | EIN | AUS | Zustand).
- Geprüft am nachgebauten HomeServer; am echten Handy noch nicht ausprobiert.

## 0.9.78 – „Klassisch“ am Handy: einzeilige Zeilen größer, Wahl für lange Namen
- **Geändert:** Einzeilige Zeilen sind höher (56 statt 40), der Name steht in 22 statt 16 px, das Symbol davor ist 44 statt 30 groß. Die Felder aus den Vorlagen bleiben in ihrer Größe (zwei Felder plus größerer Name passen sonst nicht in die Breite); groß werden sie weiter durch Tipp auf den Namen.
- **Neu:** System → „Lange Namen“: abschneiden (mit …), Lauftext (pendelt hin und her) oder kleiner (kleinere Schrift bis 14 px, danach zwei Zeilen). Das greift je Zeile und nur dort, wo der Name nicht passt; alle anderen Zeilen behalten die große Schrift. Voreingestellt ist „kleiner“.
- Geprüft am nachgebauten HomeServer bei Handy-Breite; am echten Handy noch nicht ausprobiert.

## 0.9.77 – „Klassisch“ am Handy: Rollen bleibt bei neuen Werten erhalten
- **Behoben:** Kam während des Rollens ein neuer Wert vom HomeServer, wurde die Liste am Rollbereich vorbei neu gezeichnet: Die Pfeile unten verschwanden und die Liste ließ sich nicht mehr bewegen. Jetzt füllt auch diese Aktualisierung nur den Inhalt des Rollbereichs; Stand und Leiste bleiben. Aufgefallen am echten Handy (0.9.76), nachgestellt und geprüft am nachgebauten HomeServer.

## 0.9.76 – „Klassisch“ am Handy: Liste rollt frei, Stufe „groß“
- **Neu:** In „Klassisch“ am Handy rollt die Liste frei unter dem Finger (Menü, Raumlisten, Funktionsseiten), statt zeilenweise zu blättern. Die Pfeile der Leiste rollen weich weiter. Wer das Einrasten mag: System → „Rollen am Handy: rastend“ – dann bleibt die Liste immer an einer Zeile stehen.
- **Neu:** „Zeilen am Handy“ hat eine dritte Stufe „groß“: Name oben in großer Schrift, darunter die Felder 1 und 2 doppelt so groß nebeneinander; ein drittes Feld (Wert, Soll/Ist) steht doppelt groß in einer eigenen Zeile darunter. Gedacht für die Bedienung mit dem Daumen. Kopfzeile und Leisten bleiben, wie sie sind.
- **Neu:** Einzeilig am Handy: Ein Tipp auf den Namen klappt genau diese Funktion groß auf (Name oben, Felder doppelt so groß, dazu die Uhr-Taste und „⋯“ für „Alle Einstellungen“); noch ein Tipp klappt sie wieder zu. Die anderen Zeilen bleiben einzeilig.
- **Geändert:** Einzeilig zeigt eine Funktion mit Zeitschaltuhr statt der Uhr-Taste eine Mini-Uhr in der Ecke rechts oben: grün = Uhr aktiv, rot = aus. Die Felder rücken dafür an den rechten Rand, der Name bekommt mehr Platz.
- Auf den Tasten einer Zeile setzt das Rollen weiterhin nicht an (sie schalten wie im QuadClient beim Berühren). Am großen Bildschirm bleibt das Blättern unverändert.
- Geprüft am nachgebauten HomeServer im Browser bei Handy-Breite. Am echten Gerät nicht ausprobiert.

## 0.9.75 – „Klassisch“ am Handy: Zeilen ein- oder zweizeilig, Uhr größer
- **Neu:** In „Klassisch“ am Handy lassen sich die Funktionszeilen einzeilig stellen (System → „Zeilen am Handy“): Name – Bedienung – Uhr stehen dann in einer 40 hohen Zeile, es passen doppelt so viele Zeilen auf die Seite. Das Symbol ist dabei kleiner, lange Namen brechen auf zwei Zeilen um. Voreinstellung bleibt zweizeilig; die Wahl wird gemerkt.
- **Geändert:** Das Uhr-Symbol der Zeitschaltuhr ist am Handy so groß wie das Status-Symbol (24 statt 18 px).
- Geprüft am nachgebauten HomeServer im Browser bei Handy-Breite. Am echten Gerät nicht ausprobiert.

## 0.9.74 – „Klassisch“: Wischen blättert, Uhr am Handy schmaler
- **Neu:** In „Klassisch“ blättert Wischen: Finger auf der Liste hoch oder runter ziehen bewegt sie zeilenweise, so weit der Finger wandert – dieselbe Wirkung wie die Pfeile. Auf den Tasten einer Zeile (EIN/AUS, Jalousie …) blättert Wischen nicht, weil diese wie im QuadClient schon beim Berühren schalten; dort also auf dem Namen oder der freien Fläche ansetzen.
- **Geändert:** In „Klassisch“ am Handy belegt das Uhr-Symbol der Zeitschaltuhr nur noch einen schmalen Streifen am rechten Rand der Zeile (44 statt 110 breit, gut ein Drittel). Am großen Bildschirm bleibt es in der dritten Spalte.
- Geprüft am nachgebauten HomeServer im Browser bei Handy-Breite. Am echten Gerät nicht ausprobiert.

## 0.9.73 – Android-App: Wechsel zwischen lokal und Fernzugriff ohne Neuladen
- **Neu:** In der Android-App (Hülle ab a8) bleibt die Seite stehen, wenn das Handy das WLAN verlässt oder betritt: Der Client prüft, ob der HomeServer im Netz antwortet, und verbindet still direkt oder über den Fernzugriff neu. Das Zeichen in der Kopfzeile (Haus/Wolke) wechselt mit; ein Hinweis erscheint erst, wenn es länger als 4 Sekunden dauert.
- Bricht die Verbindung ab, prüft der Client in der App zuerst still den Weg, bevor „Verbindung unterbrochen“ erscheint.
- Rückfall: Lässt der Fernzugriff Abrufe von der Adresse des HomeServers aus nicht zu, lädt die App die Seite wie bisher über den Fernzugriff (dann wieder mit Neuladen beim Wechsel, aber auf derselben Seite).
- Geprüft am nachgebauten HomeServer im Browser. Am echten Gerät (Pixel 9, ise Remote Access) hat der Nutzer am 24.12.2026 bestätigt, dass der Wechsel klappt; ob dabei der Weg ohne Neuladen oder der Rückfall griff, ist nicht aus einem Protokoll belegt.

## 0.9.72 – Uhr-Symbol dezenter
- **Geändert:** In „Klassisch“ ist das Uhr-Symbol der Zeitschaltuhr in der dritten Spalte kleiner (18 statt 26 px), dünner gezeichnet und bei „Uhr aus“ gedämpft rot statt kräftig rot. Grün = aktiv, rot = aus bleibt; die Tippfläche ist so groß wie bisher. In „Modern“ war das Symbol schon klein und grau und bleibt unverändert.
- Anleitung: In `android/README.md` steht jetzt Schritt für Schritt, wo im Gira Geräteportal der Authentifizierungsschlüssel für den Fernzugriff zu finden ist – und dass der Aktivierungscode nicht gemeint ist.
- Tests: Der Wetter-Test „7 Tage ab Heute“ schlug kurz nach Mitternacht fehl, weil der nachgebaute Wetterdienst die Tage in UTC statt in Ortszeit bildete. Der Fehler lag im Test, nicht im Client.
- Geprüft am nachgebauten HomeServer im Browser (Bild angesehen). Am echten Gerät nicht ausprobiert.

## 0.9.71 – Nach dem Neuladen da weitermachen, wo man war
- **Neu:** Lädt die Seite neu, öffnet der Client wieder dieselbe Seite an derselben Stelle statt der Startseite: Seite, Blätter-Stand und Verlauf („zurück“) der klassischen Ansicht, das offene Plugin am Handy und die Rollposition in „Modern“. Das gilt, solange der Stand höchstens 30 Minuten alt ist; danach gilt wie bisher die eingestellte Startseite.
- Anlass: In der Android-App lädt die Seite neu, wenn sie zwischen „direkt im Netz“ und „Fernzugriff“ wechselt (WLAN verlassen oder betreten). Danach stand man jedes Mal im Menü.
- Das Protokoll nennt bei „getrennt“ jetzt, nach wie vielen Sekunden die Verbindung abbrach – damit lässt sich belegen, ob ein Abbruch nach festem Leerlauf kommt. Einen solchen Abbruch über den Fernzugriff hat bisher niemand beobachtet; die Aufnahme zeigte nur den Wechsel der Verbindung.
- Geprüft am nachgebauten HomeServer im Browser. Am echten Gerät nicht ausprobiert.

## 0.9.70 – Fernzugriff sichtbar einrichten
- **Neu:** „Fernzugriff über Gira S1 …“ steht jetzt als Knopf auf der Willkommen-Seite unter „Verbinden“ und weiter im Blatt „System“. Im Browser bildet er wie bisher die Adresse für unterwegs, jetzt auch schon vor der Anmeldung.
- **Neu:** In der Android-App (Hülle a3) öffnet derselbe Knopf die eigene Seite „Fernzugriff über Gira S1“ der App; sie ist außerdem Schritt 2 der Einrichtung – siehe [`android/CHANGELOG.md`](android/CHANGELOG.md).
- **Neu:** Ein kleines Zeichen in der Kopfzeile beider Ansichten zeigt den Weg der Verbindung: Haus = direkt im Netz, Wolke (grün) = über den Gira S1. In „Modern“ öffnet ein Tipp darauf das Blatt „System“.
- **Neu (Android-App):** Die Anmeldung muss nur noch einmal eingegeben werden – sie und die Einstellungen gelten für beide Wege, direkt im Netz und über den Fernzugriff. Das gemerkte Passwort wird nicht mehr verworfen, wenn der HomeServer bei einem Fehlversuch gar nicht erreichbar war (Funkloch, Fernzugriff lehnt ab).
- **Neu:** Scheitert die Anmeldung über den Fernzugriff, nennt die Diagnose jetzt den Status der Abrufe mit und ohne Schlüssel und – in der Android-App – die Antwort auf den WebSocket-Aufbau in vier Varianten (ohne/mit Origin, mit Kompression, über Port 80 des HomeServers). Anlass: Am ersten echten Gira S1 lud die Seite, der WebSocket brach aber mit Code 1006 ab. Die Diagnose zeigte dort: Der Fernzugriff lehnt schon den einfachen Abruf mit HTTP 401 ab, also den Schlüssel – die App sagt das jetzt im Klartext und nennt grob die Form des Schlüssels (nie den Schlüssel). Eingetragen war der Aktivierungscode statt des Authentifizierungsschlüssels (Geräteportal → Applikationszugänge → „…“ beim Zugang). Schlüssel, Anmeldung und Adressen stehen nicht in der Diagnose.
- Geprüft am nachgebauten HomeServer im Browser; die Seite der App und der Knopf auf der Willkommen-Seite zusätzlich im Android-Emulator. **Am echten Gerät bestätigt (Bildschirmfoto des Nutzers, 24.12.2026):** Android-App auf einem Pixel 9 im Mobilfunknetz, Fernzugriff über ein ise „SMART CONNECT KNX Remote Access“ – Anmeldung klappt, das Menü der Visu lädt, das Zeichen zeigt die Wolke. Nicht ausprobiert: Schalten und Werte über den Fernzugriff, Kamerabilder, Plugins, der Wechsel zwischen lokal und Fernzugriff im laufenden Betrieb, ein Gira S1 selbst.

## 0.9.69 – Fernzugriff über den Gira S1
- **Neu:** Der Client läuft auch von unterwegs über einen Gira S1, mit der von Gira beschriebenen „Gira Remote Access API“ ([Beschreibung bei Gira](https://partner.gira.de/attachment/Gira_Remote_Access_API_4709_1655189031.pdf)). Wird die Seite über die Fernzugriffs-Adresse (`…httpaccess.net/…?sdaAKey=…`) geöffnet, erkennt der Client das und hängt den Authentifizierungsschlüssel an jeden Abruf und an den WebSocket. Die Adresse des HomeServers steht dann fest in der Anmeldung.
- **Neu:** Blatt „System“ → „Fernzugriff über Gira S1 …“ bildet aus Fernzugriffs-ID und Schlüssel die Adresse für unterwegs (verdeckt angezeigt, zum Kopieren). Gespeichert wird davon nichts.
- **Neu:** Android-App (Hülle a2): Fernzugriffs-ID und Schlüssel im Dialog „Adresse des HomeServers“. Antwortet der HomeServer im Netz nicht, verbindet die App über den S1 – siehe [`android/CHANGELOG.md`](android/CHANGELOG.md).
- Der Schlüssel ist ein Zugangsgeheimnis: Er steht laut Gira zwingend in der Adresse, wird vom Client aber nirgends gespeichert und im Protokoll unkenntlich gemacht.
- Kamerabilder von Geräten im Heimnetz werden im Fernzugriff auf deren Fernzugriffs-Adresse umgeschrieben (nicht bei Adressen mit Anmeldung). Gira-Addins laden über den Fernzugriff voraussichtlich nicht, weil sie weitere Dateien nachladen.
- Geprüft am nachgebauten HomeServer im Browser mit erfundener ID und erfundenem Schlüssel. **An einem echten Gira S1 noch nicht ausprobiert** – offen ist insbesondere, ob Anmeldung und WebSocket des HomeServers unverändert durch den Fernzugriff laufen.

## 0.9.68 – Energiefluss am Handy im Hochformat
- **Verbessert:** Auf schmalen Anzeigen (Handy, unter 500 px) zeichnet der Energiefluss (180-1 und 99-3) im Hochformat: PV oben, Speicher und Netz in der Mitte, Haus unten. Kreise und Schrift sind dadurch rund 1,7-mal so groß wie bisher, die Plugin-Seite der klassischen Ansicht ist deutlich besser gefüllt. Verbraucher am Haus stehen je drei links und rechts, weitere in Reihen darunter; die Kennzahlen stehen in zwei Spalten. Breite Anzeigen bleiben im Querformat wie bisher.
- **Korrigiert:** Lange Plugin-Titel in der Auswahlzeile der Handy-Plugin-Seite wurden ohne Auslassungspunkte abgeschnitten. Sie werden jetzt kleiner gesetzt und notfalls mit „…“ gekürzt.
- **Verbessert:** Bei einem Plugin, das der Client noch nicht kann, steht in der klassischen Ansicht jetzt der Plugin-Typ dabei.
- Geprüft am nachgebauten HomeServer im Browser (Chromium) in Handy-Breite, „Modern“ und „Klassisch“, verspielt und technisch, mit Zufallswerten. Am echten HomeServer und auf einem echten Handy noch nicht ausprobiert.

## 0.9.67 – Größe einstellbar
- **Neu:** Regler „Größe“ im Blatt „System“: −100 … +100 % in Zehnerschritten, 0 % ist die bisherige Größe. −100 % zeigt alles halb so groß, +100 % doppelt so groß (dazwischen gleichmäßig, +50 % ist rund 1,4-fach). Gedacht fürs Handy, wo Menüs und Knöpfe sonst fein ausfallen. Ein Tipp auf die Zahl stellt auf 0 % zurück; die Einstellung wird je Gerät gemerkt.
- **Geändert:** Die Größe gilt für Anmeldung, Ansicht „Modern“ und die Dialoge. Die Aufteilung richtet sich nach der vergrößerten Breite: Vergrößert wird die Kachelliste früher einspaltig, die Seitenleiste früher zum Aufklappen. „Klassisch“ füllt weiterhin das Fenster und ändert sich nicht.
- Geprüft am nachgebauten HomeServer im Browser (Chromium), auch in Handy-Breite. Am echten HomeServer und auf einem echten Handy noch nicht ausprobiert. Für ältere Android-WebViews (vor Chromium 128) rechnet der Client die Position des Fadenkreuzes in Diagrammen um – das ist ungeprüft.

## 0.9.66 – Neue Gestaltung: neutrales Grau mit Grün, Anmeldung, System-Blatt
- **Neu:** Ansicht „Modern“ in neutralen Grautönen mit grünem Akzent statt Orange, hell und dunkel; Kacheln, Felder und Knöpfe sind runder. Angelehnt an Giras neue Smart-Home-App, mit eigenen Symbolen und der Systemschrift. „Klassisch“ bleibt wie der QuadClient.
- **Neu:** Anmeldung als Willkommen-Seite: Felder lassen sich mit einem Tipp leeren, das Passwort lässt sich anzeigen und wieder verbergen, die Version steht unten links.
- **Geändert:** Die Einstellungen (Startseite, Ansicht, Stil, Addins, Werte, Energiefluss, Kamera-Proxy) stehen nicht mehr in der Seitenleiste, sondern im Blatt „System“, das der Knopf oben rechts öffnet – am Handy von unten. Protokoll anzeigen, Protokoll kopieren und Abmelden sind dorthin umgezogen.
- Nicht übernommen: „HomeServer suchen“, Fernzugriff und mehrere Profile.
- Geprüft am nachgebauten HomeServer. Am echten HomeServer noch nicht ausprobiert.

## 0.9.65 – Kacheltitel vollständig, Einstellungen in der Seitenleiste passen
- **Behoben:** In „Modern“ wurde der Titel einer Kachel nach zwei Zeilen mit „…“ abgeschnitten, auch wenn darunter Platz war. Jetzt bricht er vollständig um; die Kachel wächst bei Bedarf mit.
- **Behoben:** In der Seitenleiste ragten Auswahlfelder mit langem Text („Ressourcen, Energiefluss“, „Energiefluss“) rechts über den Rand. Sie bleiben jetzt innerhalb der Leiste.
- Geprüft am nachgebauten HomeServer. Am echten HomeServer noch nicht ausprobiert.

## 0.9.64 – Energiefluss: Kugeln teilen sich („Verspielt“), Uhr-Symbol grün
- **Neu:** Der Energiefluss hat zwei Darstellungen, wählbar in den Einstellungen („Energiefluss“) und im System-Menü der klassischen Ansicht, je Gerät gespeichert:
  - **Verspielt** (Vorgabe): Ein Tipp auf einen Kreis mit Zahl teilt ihn in kleine Kugeln – jede mit Wert, Name und eigener Flusslinie zum Haus. Verbraucher, die im Weg stehen, rücken nach außen; ein Tipp auf eine der Kugeln fügt den Kreis wieder zusammen. Am Haus stehen ab zwei Wallboxen bzw. zwei sonstigen Verbrauchern **Sammelkugeln** „Wallboxen“ (rechts) und „Verbraucher“ (links) mit Summe und Anzahl; ein Tipp teilt sie in die einzelnen.
  - **Technisch**: wie in 0.9.63 – ein Feld mit den Einzelwerten und der Summe, alle Verbraucher einzeln.
- An den Einstellungen des Plugins 99-3 ändert sich nichts; es bleibt bei höchstens acht Einzelwerten je Kreis (bis fünf stehen bequem nebeneinander).
- **Behoben:** In „Klassisch“ blieb das Uhr-Symbol in der dritten Spalte rot, obwohl die Zeitschaltuhr aktiv war. Jetzt ist es dann grün (rot = Uhr aus).
- Geprüft am nachgebauten HomeServer und mit Zufallswerten. Am echten HomeServer noch nicht ausprobiert.

## 0.9.63 – Energiefluss: Einzelwerte hinter einem Kreis
- **Neu (Wunsch aus dem Forum):** Hinter jedem der vier großen Kreise (PV-Anlage, Speicher, Netz, Haus) können **Einzelwerte** liegen – zum Beispiel drei Wechselrichter hinter „PV-Anlage“. Der Kreis zeigt weiter die Gesamtleistung aus seinem KO und trägt dann eine kleine Zahl mit der Anzahl; ein Tipp darauf blendet die Einzelwerte mit Name, Leistung und Summe ein, ein weiterer Tipp schließt sie. Höchstens acht je Kreis.
- Die Einzelwerte stehen in den Einstellungen des eigenen Plugins 99-3 als `<teil an="pv|bat|netz|haus" name tag="KO-ID"/>`; ohne Namen heißen sie „Wechselrichter n“, „Speicher n“, „Zähler n“ bzw. „Bereich n“. Die Verbraucher waren schon frei: gezeigt wird jeder mit KO, bis zu 17, mit eigenem Namen, Symbol und Anschlusspunkt.
- „Zufallswerte“ zeigt jetzt auch drei Beispiel-Wechselrichter und zwei Beispiel-Speicher, deren Werte zusammen die Leistung des Kreises ergeben.
- Geprüft am nachgebauten HomeServer und an einem echten HomeServer in der Ansicht „Klassisch“: eine Instanz des Plugins 99-3 (Repo QC-Plugins, Version 0.1.3) mit zwei Verbrauchern am Haus und zwei Einzelwerten hinter der PV-Anlage. Nicht geprüft: Ansicht „Modern“ und Handy-Breite am echten HomeServer, Einzelwerte hinter Speicher, Netz und Haus dort, der Windows-QuadClient.

## 0.9.62 – Klassische Ansicht am Handy größer
- **Verbessert:** Am Handy (unter 900 px Breite) ist die klassische Ansicht jetzt rund anderthalbmal so groß: Die Bühne ist 453 statt 680 breit. Dafür stehen Funktionszeilen zweizeilig – oben Symbol und Name über die ganze Breite, darunter die drei Felder der Vorlage nebeneinander; Szenentasten nutzen die ganze zweite Zeile. Pro Seite passen halb so viele Funktionszeilen, Raumlisten bleiben einzeilig. Das Menü hat weiter zwei Spalten, jetzt ohne CSS-zoom. Ab 900 px Breite ist nichts geändert.
- Beitrag der Android-Sitzung. Geprüft: Tests gegen den nachgebauten HomeServer und im Android-Emulator (412 × 708, Demo-Visu). Nicht geprüft: echtes Gerät, Vorlagen mit Zeitschaltuhr in der Zeile, Platzhalter „Vorlage fehlt“, Stil „Gira“, eingebettete Webseiten.
- `android/build.ps1`: zwei wahlfreie Parameter `-QcHtml` und `-OutDir` zum Ausprobieren einer anderen `qc.html`; ohne sie unverändert.

## 0.9.61 – Energiefluss: zusätzliche Verbraucher und Zufallswerte
- **Neu:** Der Energiefluss zeigt zusätzliche Verbraucher als kleine Kreise mit Symbol, Leistung und Name – gedacht für bis zu vier Wallboxen, Waschmaschine, Spülmaschine, Trockner und zehn sonstige (höchstens 17). Je Verbraucher wählbar: Name, eines von 16 eigenen Symbolen und der Anschlusspunkt (Haus als Vorgabe, sonst PV, Speicher oder Netz). Die Linie läuft vom Anschlusspunkt zum Verbraucher, bei negativem Wert zurück; ohne Leistung steht ein dünner Strich. Ab 10 kW in kW.
- Die Verbraucher kommen aus den Einstellungen eines **eigenen Plugins 99-3** (ID vorläufig): `<ko id tag>` für die zwölf Grundwerte, `<vb id name icon an tag>` je Verbraucher. Das Plugin 180-1 des Drittanbieters kennt keine Verbraucher. **Das Plugin 99-3 für QuadConfig und den Windows-QuadClient gibt es noch nicht** – bis dahin lassen sich die Verbraucher nur mit den Zufallswerten ansehen. Es gehört ins Repo QC-Plugins. Idee und Vorbild ist das Plugin „Energiefluss“ (180-1); dessen ursprünglicher Autor ist [johannesbonn](https://knx-user-forum.de/member/39809-johannesbonn) aus dem KNX-User-Forum. Aus seinem Paket ist nichts übernommen.
- **Neu:** Der Schalter „Zufallswerte“ (Seitenleiste bzw. System-Menü) gilt jetzt auch für den Energiefluss: alle 5 s neue, in sich stimmige Werte (Netz = PV − Haus ∓ Speicher), gekennzeichnet mit „ZUFALLSWERTE“. Hat die Instanz keine Verbraucher, zeigt der Test neun Beispiel-Verbraucher. Nur Anzeige, es wird nichts gesendet.
- Geprüft: Tests gegen den nachgebauten HomeServer mit erfundenen Einstellungen. Am echten HomeServer noch nicht ausprobiert.

## 0.9.60 – Energiefluss: Linien fließen wieder
- **Behoben:** Die Linien im Energiefluss standen still, wenn im Betriebssystem „Animationen reduzieren“ eingeschaltet ist (so auf dem Rechner, an dem es auffiel). Sie laufen jetzt immer in Flussrichtung – zum Haus hin, beim Laden des Speichers vom Haus weg –, weil die Richtung hier die Aussage ist.

## 0.9.59 – Energiefluss wie im QuadClient
- **Verbessert:** Der Energiefluss (180-1) sieht jetzt aus wie im QuadClient, belegt durch einen Mitschnitt: gefüllte Kreise mit farbigem Symbol, Titel, Wert, darunter „W“ (beim Speicher „W lädt“ / „W entlädt“) und eine Zusatzzeile; Linien nur noch zum Haus und nur, wenn etwas fließt; Fußzeile als eigener Balken mit „Eigenver.“, „Autarkie“, „Einspeisung“, „Netzbezug“ in Farbe und „Live“; kWh mit Punkt und einer Nachkommastelle.
- Vermutung: bei Einspeisung die Linie PV–Netz (so zeigt es das Vorschaubild des Plugins; im Mitschnitt kam keine Einspeisung vor). Symbole weiterhin eigene Zeichnungen.

## 0.9.58 – Plugin „Energiefluss“ (180-1)
- **Neu:** Das Zusatz-Plugin „Energiefluss“ (180-1, Smarthome Hammelrath) wird angezeigt: vier Kreise für PV-Anlage, Speicher, Netz und Haus mit Leistung in Watt, dazu PV-Energie und Verbrauch heute, Ladestand und Zustand des Speichers, in der Fußzeile Eigennutzung, Autarkie, Einspeisung und Netzbezug. Gestrichelte Linien laufen in Richtung des Energieflusses. In „Modern“ und „Klassisch“.
- Belegt aus der Beschreibung des Plugins: die zwölf KOs, Netz positiv = Einspeisung und negativ = Bezug, Speicher-Status 1 = laden, 2 = entladen, sonst Ruhe, die Anordnung der Kreise. Zeichnung und Symbole sind eigene.
- Belegt an einer echten Instanz: Die Einstellungen stehen als Attribute an `<settings>` (ein KO je Name, 0 = nicht belegt). Vermutung: wann welche Linie läuft. Die Anzeige selbst ist bisher nur am nachgebauten HomeServer mit erfundenen Werten geprüft.

## 0.9.57 – Zufallswerte: jede Zeile mit eigenem Wert
- **Behoben:** Hängen mehrere Zeilen oder Kacheln des Ressourcen-Plugins am selben KO, zeigten sie mit Zufallswerten alle dieselbe Zahl. Jetzt bekommt jede Zeile ihren eigenen Wert (am echten HomeServer aufgefallen, dort hängen die Test-Kacheln an einem gemeinsamen Test-KO).

## 0.9.56 – Ressourcen: Zufallswerte zum Ausprobieren
- **Neu:** Im Ressourcen-Plugin lassen sich Zufallswerte einschalten (Menü links: „Ressourcen → Zufallswerte“, in „Klassisch“ im System-Menü „Zufallswerte“). Alle 5 Sekunden bekommen Bilanz, Wertanzeige, Instrument und Diagramm-Kachel neue Werte – so sieht man ohne angeschlossene Zähler, was die Anzeige kann (Bezug/Einspeisung, Speicher, Zeiger, Farbstufen). Solange sie laufen, steht „Zufallswerte“ dabei.
- Nur Anzeige: Es wird nichts an den HomeServer gesendet, die echten Werte bleiben erhalten und andere Elemente zeigen sie weiter. Nicht gespeichert – nach dem Neuladen ist es wieder aus. Die Diagramm-Verläufe aus den Archiven bleiben echt.

## 0.9.55 – Meldeanlage und Alarmzentrale mit Symbolen
- **Verbessert:** Meldeanlage und Alarmzentrale in „Klassisch“ in der Anordnung des QuadClients: Titel oben links, Symbol unten links, rechts ein Zustandsfeld. Das Feld zeigt den Zustand als Symbol (Schild mit Haken = bereit, mit Schloss = scharf, durchgestrichen = nicht bereit, Warndreieck = Alarm) und ist zugleich der Knopf zum Scharf-/Unscharfschalten; Quittung und Überfall haben ihr eigenes Feld. Der Zustand steht zusätzlich als Text da. In „Modern“ steht ein Symbol vor jedem Kacheltitel.
- Die Symbole sind eigene Zeichnungen, keine des Herstellers.

## 0.9.54 – Scharfschalten und Quittieren mit PIN
- **Neu:** Meldeanlage und Alarmzentrale: Bereiche scharf und unscharf schalten und quittieren. Die PIN des QuadClients kann der Client nicht lesen (wo sie liegt, ist nicht bekannt); stattdessen legt man beim ersten Bedienen eine vierstellige PIN fest, die nur auf diesem Gerät gilt – gespeichert wird nur ein Hashwert im Browser. Die Quittung erscheint, solange ein Alarm ansteht.
- Belegt aus QuadConfig: Scharfschalt-Eingang 1 = scharf, 0 = unscharf. Vermutung: Quittung sendet 1. Am echten HomeServer mit internen Test-KOs ausprobiert; an einer echten Meldeanlage oder Alarmzentrale noch nicht – vor dem Einsatz dort bitte selbst prüfen.

## 0.9.53 – Überfall-Alarm als Halteknopf, Feuer-Kachel der Alarmzentrale
- **Neu:** Überfall-Alarm in Meldeanlage und Alarmzentrale: Der Knopf muss wie im QuadClient gedrückt gehalten werden, ein Balken läuft mit; erst danach wird gesendet, Loslassen bricht ab. Haltedauer (2 Sekunden) und gesendeter Wert (1) sind Vermutungen – bitte an der eigenen Anlage prüfen, bevor man sich darauf verlässt. Scharf-/Unscharfschalten und Quittieren gehen weiterhin nicht.
- **Verbessert:** Plugin KNX-Alarmzentrale: Die Kachel „Feuer-Alarm“ steht wie im QuadClient immer da (ohne Alarm: „Kein Alarm“); bei der Meldeanlage erscheint sie weiterhin nur bei Alarm.
- v0.9.52 und v0.9.53 am echten HomeServer angesehen: Balkendiagramme, Ressourcen, Meldeanlage und Alarmzentrale werden mit den Werten der Test-KOs angezeigt, beim Durchklicken wird nichts gesendet. Eine echte Meldeanlage oder Alarmzentrale war nicht angeschlossen.

## 0.9.52 – Alarmzentrale (Anzeige), Balkendiagramme und Meldeanlage in „Klassisch“ wie im QuadClient
- **Neu:** Plugin „KNX-Alarmzentrale“ (1-21) als Anzeige: Zustand der Sicherungsbereiche (auch „Unscharf nach Alarm“), Statusanzeige, Feuer-Alarm und empfangener Überfall-Alarm. Bedienen geht noch nicht; der Client sendet aus diesem Plugin nichts.
- **Verbessert:** Plugin Balkendiagramme in „Klassisch“: Kacheln im Raster aus den Einstellungen (z. B. eine Spalte × drei Zeilen je Seite), Titel oben links, Symbol unten links, Wert groß rechts bzw. bei zwei Reihen die Werteliste, unten die Blätterleiste. Bisher standen die Werte in drei schmalen Spalten ohne Symbol. Antippen öffnet wie bisher das Diagramm.
- **Verbessert:** Plugin Meldeanlage in „Klassisch“ im Aufbau des QuadClients: Kacheln in zwei Spalten, Zustand rechts, Melderliste und Ereignisspeicher als Unteransicht; nichts muss mehr gerollt werden. Die Symbole des Originals fehlen noch, der Zustand steht als Text. Weiterhin nur Anzeige.
- **Behoben:** Plugin Ressourcen in „Klassisch“: Ein langer Titel der Bilanz überdeckte die erste Zeile der Werteliste; die Liste beginnt jetzt unter dem Titel (am echten HomeServer aufgefallen).
- Vorlage waren Bildschirmfotos des QuadClients. Geprüft am nachgebauten HomeServer; an einem echten HomeServer noch nicht.

## 0.9.51 – Plugin „Meldeanlage“ (Anzeige)
- **Neu:** Plugin „Meldeanlage“ (1-15) als Anzeige: Zustand der Sicherungsbereiche (Scharfschaltbereit, Scharf, Alarm, Nicht bereit), Statusanzeige, Melderliste mit Anzahl fehlender oder offener Melder, Ereignisspeicher aus dem Meldungsarchiv; der Feuer-Alarm erscheint nur, solange er ansteht.
- **Bewusst noch nicht:** Scharf- und Unscharfschalten (mit PIN), Quittieren, Überfall-Alarm und Blättern in der Melderliste. Der Client sendet aus diesem Plugin nichts an den HomeServer.
- Die Felder sind aus den Einstellungen in QuadConfig und der Plugin-Beschreibung abgeleitet; die Rangfolge der Zustände (Alarm vor Scharf vor Scharfschaltbereit) ist eine Vermutung. Geprüft am nachgebauten HomeServer und mit einer Test-Einrichtung ohne echte Meldeanlage; an einer echten Anlage noch nicht.

## 0.9.50 – Gebäudestruktur im Menü, Wertanzeige wie im Original
- **Neu:** Menübefehl „Gebäudestruktur anzeigen“: zeigt alle Räume, mit „Strukturierte Liste“ erst die Gebäudeteile. An welcher Nummer der HomeServer diesen Befehl erkennt, ist nicht belegt – der Client erkennt ihn an seinen Angaben; ob das bei echten Projekten trifft, muss ein Test zeigen.
- **Verbessert:** Plugin Wertanzeige in „Klassisch“ wie im QuadClient: feste Kachelgröße, 2 Spalten × 3 Zeilen je Seite, darunter die Blätterleiste. Bisher wurden alle Kacheln auf eine Seite gestaucht, die Schrift wurde winzig. Lange Titel brechen neben der Werteliste um, statt sie zu überdecken; das Symbol ist größer.
- **Verbessert:** Tippt man einen ausgegrauten Menüpunkt an, steht der Grund im Protokoll (Plugin-Art, die der Client noch nicht kann; fehlendes Plugin; unbekannter Befehl) – damit lässt sich gezielt nachbessern.
- Gemeldet von einem Tester aus dem Forum – danke. Geprüft am nachgebauten HomeServer; an einem echten HomeServer noch nicht.

## 0.9.49 – Plugin „Ressourcen“
- **Neu:** Plugin **Ressourcen** (50-1): Bilanz mit Erzeugung, Netz (Bezug/Einspeisung) und Speicher, Zeigerinstrumente, Wertanzeigen und Balkendiagramme – in „Modern“ und im Quadranten der klassischen Ansicht. Beitrag von MarkX81 – danke!
- Bei der Bilanz ist der Aufbau der Einstellungen bekannt; Instrumente, Wertanzeigen und Diagramme liest der Client tolerant und schreibt die Rohdaten ins Protokoll, damit sich nachbessern lässt. Die Symbole kommen vom eigenen HomeServer.
- Die Tests prüfen das Plugin am nachgebauten HomeServer mit erfundenen Einstellungen; an einem echten HomeServer haben wir es selbst noch nicht geprüft.

## 0.9.48 – Tasten mit Schloss aufgeräumt
- **Verbessert:** In der klassischen Ansicht (Stil „Modern“) sitzt das Schloss-Abzeichen weiter in der oberen rechten Ecke der Taste, die Beschriftung rückt ein Stück nach links – beides überlappt nicht mehr.

## 0.9.47 – Raum- und Plugin-Sprung aus importierten Vorlagen
- **Behoben:** Importierte Navigations-Vorlagen (z. B. „Navigation mit Status“) springen jetzt in den Raum bzw. öffnen das Plugin, das in der Funktion eingestellt ist. Bisher erschien beim Antippen nur das Fenster mit allen Einstellungen.
- In „Modern“ zeigt die Kachel je Sprungziel einen Knopf mit dem Namen des Raums oder Plugins; in „Klassisch“ wirken die Tasten der Zeile wie im QuadClient.
- **Behoben:** Nach einem Update arbeitete der Client mit dem im Browser aufgehobenen Projektstand der alten Version weiter, bis das Projekt neu übertragen wurde. Dadurch wirkten der Raum- und Plugin-Sprung und die „Sichtbarkeit im Raum“ aus v0.9.45 zunächst nicht. Der aufgehobene Stand wird jetzt mit der neuen Version neu aufgebaut.
- **Verbessert:** Das Uhr-Symbol der Zeitschaltuhr steht in „Klassisch“ jetzt wie im QuadClient in der dritten Spalte der Zeile (rot = Uhr aus, grün = aktiv) statt neben dem Namen. Nur wenn die Vorlage die dritte Spalte selbst belegt, bleibt es neben dem Namen.
- **Neu:** Im Menü „System“ der klassischen Ansicht steht unten die Versionsnummer des Clients.
- Geprüft am nachgebauten HomeServer mit einer eigenen Test-Vorlage; die Vorlage „Navigation mit Status“ selbst (Statussymbol, PIN-Variante) an einem echten HomeServer noch nicht.

## 0.9.46 – Umlaute im Meldungsarchiv, Zeitschaltuhr in „Klassisch“ direkt erreichbar
- **Behoben:** Der Client erkennt die Zeichenkodierung der Dateien vom HomeServer (Angabe im XML-Kopf, sonst UTF-8 mit Ausweichen auf ISO-8859-1/Windows-1252). Damit stimmen Umlaute im Meldungsarchiv, wenn der HomeServer sie nicht in UTF-8 liefert.
- **Neu:** In der klassischen Ansicht steht bei Elementen mit Zeitschaltuhr ein Uhr-Symbol neben dem Namen (grün = Uhr aktiv). Antippen öffnet die Zeitschaltuhr; bisher ging das nur über den Namen und die Karte mit allen Einstellungen.
- Gemeldet von einem Tester aus dem Forum – danke. Geprüft am nachgebauten HomeServer; an einem echten HomeServer noch nicht – bei den Umlauten ist die Ursache (ISO-8859-1) eine Vermutung.

## 0.9.45 – Sichtbarkeit im Raum, Wertanzeige mit BOOLEAN und TEXT
- **Behoben:** „Sichtbarkeit im Raum (optional)“ aus dem Experten wird beachtet: Ein Element mit Sichtbarkeits-KO erscheint in Raum und Gewerk nur, solange das KO ungleich 0 ist (z. B. nur Lampen, die an sind) – in beiden Ansichten, sofort beim Wechsel des KOs. Bisher wurden immer alle Elemente gezeigt.
- **Behoben:** Plugin Wertanzeige: Beim Format BOOLEAN steht nur noch der passende Text aus der Einheit „wahr/unwahr“ (z. B. „ONLINE“ statt „1 ONLINE/OFFLINE“); beim Format TEXT der Text des KOs ohne Einheit.
- Gemeldet von einem Tester aus dem Forum – danke. Geprüft am nachgebauten HomeServer; an einem echten HomeServer mit solchen Einstellungen noch nicht.

## 0.9.44 – Kamera-Proxy auch in „Klassisch“ einstellbar
- **Neu:** Im Menü „System“ der klassischen Ansicht gibt es den Eintrag „Kamera-Proxy“ mit dem Zustand (aus / eingerichtet). Bisher musste man dafür nach „Modern“ wechseln.

## 0.9.43 – Eigenes Kamera-Plugin „RTSP/ONVIF/MJPG“ (99-2)
- **Neu:** Der Client zeigt das eigene Kamera-Plugin 99-2 aus dem Plugin-Projekt an – bisher stand dort „Dieses Plugin kann der Client noch nicht“. Anzeige und Bedienung wie beim Kamera-Plugin 0-2 (alle Kameras, Einzelansicht, klassische Ansicht).
- RTSP kann kein Browser abspielen: Der Client nimmt die Standbild-Adresse (bzw. den MJPEG-Strom). Verlangt die Kamera eine Anmeldung, läuft das Bild über den Kamera-Proxy (Logikbaustein 14783, Zuordnung über den Kameranamen); Benutzer und Passwort aus dem Plugin übernimmt der Client nicht.
- Das KO „Anzeigen“ einer Kamera schaltet wie im Windows-Plugin auf diese Kamera um.
- **Verbessert:** Kamera-Kacheln ohne Bild zeigen einen kurzen Hinweis; Antippen öffnet die Kamera mit der ganzen Erklärung (kein Proxy eingetragen, Proxy nicht erreichbar oder Kamera dort unbekannt). Gilt auch für das Kamera-Plugin 0-2.

![Kamera-Plugin 99-2](docs/img/kamera_99-2.png)
- Geprüft am nachgebauten HomeServer; an einem echten HomeServer noch nicht.

## 0.9.42 – Versuch: Gira-Addins im Client
- **Neu (Versuch, standardmäßig aus):** Ab Experte 4.13 liegen zu manchen Plugins „Addins“ auf dem HomeServer – die Webseiten, die Giras neuer HTML5-Client (G1 der 2. Generation) anzeigt. Mit dem Schalter „Gira-Addins“ in der Seitenleiste zeigt der Client für die **Wettervorhersage** (Plugin 1-3) dieses Addin im Plugin-Feld bzw. im Quadranten statt des eigenen Nachbaus. Der Client übergibt die Einstellungen der Instanz, meldet KO-Änderungen und setzt KOs, wenn das Addin bedient wird.
- Das Addin wird nur vom eigenen HomeServer geladen und läuft abgeschottet (kein Zugriff auf die Seite und ihren Speicher). Der Client bringt keine Gira-Dateien mit.
- Antwortet das Addin nicht oder fehlen seine Einstellungen, erscheint wieder das eigene Plugin.
- **Noch offen:** Einstellungen „für alle“ auf dem HomeServer speichern (lesen geht), Archivdaten für Diagramm-, Meldungs- und Kamera-Addin, weitere Addins. Geprüft am nachgebauten HomeServer mit einem eigenen Test-Addin und mit Giras Wetter-Addin im Testbrowser; an einem echten HomeServer mit Anmeldung noch nicht.

## 0.9.41 – Handy-Plugin-Seite auch auf älteren WebViews
- **Korrigiert:** Die Plugin-Seite der klassischen Ansicht auf dem Handy nutzt für die normale Schriftgröße jetzt eine Transformation statt CSS-`zoom`. Unter `zoom` rechnen ältere Android-WebViews (vor Chromium 128) Positionen anders, das Fadenkreuz in Diagrammen hätte dort neben dem Finger gesessen. Aussehen unverändert.
- README: Vorschaubild der neuen Plugin-Seite.

## 0.9.40 – Klassisch auf dem Handy: ein Plugin in voller Größe
- **Geändert:** Die Plugin-Seite der klassischen Ansicht zeigt auf dem Handy nur noch **ein** Plugin über die ganze Seite (nach dem Vorbild der Gira-App) statt zwei verkleinerter Quadranten. Eine Auswahlzeile „‹ Name ›“ blättert durch alle Plugins; der Titel nennt das Plugin. Der Inhalt nutzt die bewegliche Darstellung in normaler Schriftgröße (Diagramm, Kamera, Wetter … über die volle Breite).
- **Geändert:** Auf dem Handy läuft ein Plugin nur, solange die Plugin-Seite offen ist (Kamera-Ströme enden beim Wechsel zu Menü oder Liste).
- Auf Tablet und PC (ab 900 Pixel) bleibt es bei vier Quadranten.
- README: Vorschaubilder der Android-App.

## 0.9.39 – Anmeldung: klare Meldung und Diagnose
- **Neu:** Scheitert die Anmeldung, prüft der Client, ob der HomeServer überhaupt erreichbar ist, und sagt genauer, woran es liegt: Adresse/Zertifikat (HS nicht erreichbar), Anmeldung abgelehnt (Benutzer/Passwort, Benutzer ohne QuadClient, Sperre) oder keine Antwort.
- **Neu:** Unter der Meldung steht ein Diagnosetext mit Knopf „Diagnose kopieren“ – für Rückfragen. Er enthält Version, Art des Aufrufs, Ergebnis des HTTPS-Abrufs, Code und Dauer der WebSocket-Verbindung, Browser und die letzten Protokollzeilen, aber weder Adresse noch Benutzername oder Passwort.
- **Korrigiert:** Ein gemerktes Passwort wird nach einer gescheiterten Anmeldung verworfen. Bisher meldete sich die Seite bei jedem Neuladen von selbst wieder an und verlängerte so die Sperre des HS.

## 0.9.38 – Kamera bleibt stehen, Helligkeit passt
- **Korrigiert:** Das Kamerabild wurde immer wieder neu aufgebaut („0,0 Bilder/s“), wenn daneben ein Plugin mit oft sendenden KOs lief (Wetter 99-1 oder 1-3 mit Station, Wertanzeige 1-2). Ursache: Jedes Telegramm zeichnete alle Plugin-Anzeigeorte neu. Jetzt wird nur der Anzeigeort neu gezeichnet, dessen Plugin das KO benutzt; auch Bedienung in einem Plugin (Zeitraum, Archiv, Kamera wählen) lässt den anderen Quadranten in Ruhe.
- **Korrigiert:** Klassisch, Wetter 99-1: Die Helligkeit je Himmelsrichtung („N … · O … · S … · W … klx“) ragte über die Spalte „Jetzt“ hinaus. Lange Texte (über 24 Zeichen) stehen jetzt kleiner und in zwei Zeilen.

## 0.9.37 – Eigenes Wetter-Plugin 99-1
- **Neu:** Das eigene Plugin „Wetter“ (vorläufig 99-1, siehe [QC-Plugin](https://github.com/BadSmiley0815/QC-Plugin)) wird angezeigt – Anzeige wie beim Wetter 1-3 (Modern und Klassisch), aber Ort, Intervall, Einheiten und die KOs der Wetterstation kommen aus den Projektdaten der Instanz auf dem HS. Am Gerät wird nichts eingestellt (kein Zahnrad).
- **Neu:** „Jetzt“ nimmt Stationswerte vor Open-Meteo: Temperatur (mit „gemessen“), gefühlte Temperatur, Feuchte, Wind (Umrechnung m/s ↔ km/h nach Einstellung), Windrichtung, Regen ja/nein, Helligkeit (ein Wert in lx oder je Himmelsrichtung in klx), Luftdruck (Pa oder hPa). Ohne Ort: Hinweis „Kein Ort eingestellt – im Experten eintragen.“
- **Neu:** Die letzte Vorhersage bleibt mit Zeitstempel stehen, wenn Open-Meteo nicht erreichbar ist; gespeichert je Ort und Einheiten.
- Das Wetter-Plugin 1-3 mit seiner Einstellung je Gerät bleibt unverändert.

## 0.9.36 – Klassische Ansicht auf dem Handy
- **Neu:** Die klassische Ansicht läuft auch im schmalen Fenster (unter 900 Pixel Breite, also auf dem Handy): eine Spalte statt vier Quadranten. Menü und Listen nutzen die ganze Höhe (Menü in zwei Spalten mit größeren Kacheln, Listen mit so vielen Zeilen, wie passen); die beiden Plugin-Quadranten sind eine eigene Seite, erreichbar über „Plugins“ in der Leiste unten. Ein Plugin aus dem Menü öffnet direkt diese Seite.
- **Geändert:** Die Meldung „Die klassische Ansicht braucht ein breites Fenster“ entfällt. Auf Tablet und PC (ab 900 Pixel) bleibt es bei vier Quadranten; beim Drehen des Geräts wechselt die Aufteilung von selbst.

## 0.9.35 – Diagramme mit dem Finger abfahren
- **Korrigiert:** Auf dem Handy folgte das Fadenkreuz in Diagrammen (0-3) und Balkendiagrammen (1-16) dem Finger nicht – nur Antippen ging. Ursache: Das Neuzeichnen ersetzte das berührte Element, weitere Fingerbewegungen kamen nicht mehr an. Jetzt läuft das Fadenkreuz beim Ziehen mit.
- **Neu:** QC-Client als Android-App: kleine Hülle unter [`android/`](android/README.md), die `qc.html` mitbringt und das Zertifikat des HomeServers einmal bestätigen lässt. Eigene Änderungen der Hülle: [`android/CHANGELOG.md`](android/CHANGELOG.md).

## 0.9.34 – Wetterstation als Funktionsvorlage
- **Neu:** Das Wetter-Plugin nimmt „Jetzt“ auch aus Elementen mit der eigenen Funktionsvorlage „Wetterstation“ (vorläufig 99-4, siehe [QC-Funktionsvorlagen](https://github.com/BadSmiley0815/QC-Funktionsvorlagen)); sie hat Vorrang vor einer Wertanzeige.

## 0.9.33 – Wetter
- **Neu:** Plugin Wetter (1-3) als eigene Lösung statt des Gira-Diensts: Vorhersage für 7 Tage von Open-Meteo (Wetter-Symbol, Min/Max mit Temperaturbalken, Regenmenge und -wahrscheinlichkeit, Wind mit Richtungspfeil).
- **Neu:** „Jetzt“ mit den Werten einer Wetterstation: eine Wertanzeige (1-2) auf dem HS liefert die KOs, erkannt an der Bezeichnung (Temperatur, Wind, Windrichtung, Regen, Feuchte, Helligkeit, Luftdruck); ohne Station die Außentemperatur der Kopfzeile bzw. Open-Meteo.
- **Neu:** Ort je Gerät über Ortssuche oder Gerätestandort (Zahnrad); Intervall und Einheiten aus der Plugin-Einstellung des HS. Die Geräteportal-Kennung wird nicht verwendet.
- **Neu:** Klassisch: „Jetzt“ links, 4 Tage rechts, mit ◀ ▶ blättern. Offline bleibt die letzte Vorhersage mit Stand stehen.

## 0.9.32 – Popup-Feinschliff
- **Korrigiert:** Wertfelder in Popups zeigen die Bezeichnung nur noch, wenn das Layout dafür eine Zelle hat – wie im Original (bisher lag z. B. „Position Behang“ über dem Wert).
- **Geändert:** Stil „Modern“: Schieberegler in Popups schlank (schmale Spur, Griff als Pille) statt breiter Balken.
- **Geändert:** Antippen des Namens öffnet bei Gira-Vorlagen dasselbe Popup wie das Antippen des Werts (z. B. Dimmer) statt des Einstellungsfensters.
- **Neu:** Öffnet ein Gira-Popup noch das Einstellungsfenster, nennt das Protokoll den Grund (z. B. „Aktion „sc_learn““).

## 0.9.31 – Wertanzeige ohne Scrollen
- **Geändert:** Die Wertanzeige in der klassischen Ansicht teilt den Quadranten unter allen Kacheln auf (2 Spalten, Zeilenhöhe nach Anzahl); Schrift, Wert und Symbol passen sich an – kein Scrollen mehr.

## 0.9.30 – Symbole der Plugins
- **Korrigiert:** Die Kacheln der Wertanzeige (Plugin 1-2) zeigten keine Symbole. Plugin-Symbole liegen auf dem HS je Plugin unter `/quad/plugins/design_0/icons/<Plugin>_icons.xaml.zip` – der Client lädt sie jetzt von dort (z. B. `1-2_strom`, `1-2_zaehler`, `1-2_helligkeit`). Der Symbol-Zwischenspeicher wird dafür einmal neu aufgebaut.

## 0.9.29 – Live-Strom vom Client gelesen
- **Korrigiert:** Die Bilder/s-Messung bei Live-Strömen (Prüfung des angezeigten Bildes) war unzuverlässig: Der Browser liefert bei MJPEG-Bildern oft nur das erste Einzelbild an die Messung. Dadurch stand „0,0 Bilder/s“ bei flüssigem Bild, und der Wächter aus 0.9.27 verband alle 8 s unnötig neu.
- **Neu:** Live-Ströme über den HS (Kamera-Proxy) liest der Client jetzt selbst: Er holt den MJPEG-Strom, zerlegt ihn in Einzelbilder (Länge aus dem Teil-Kopf, sonst JPEG-Ende) und zeigt sie an. Bilder/s sind damit exakt; reißt der Strom ab, verbindet der Wächter nach 8 s neu. Ströme direkt von der Kamera (fremde Adresse) bleiben normale Bilder mit Anzeige „Live“ und ohne Wächter.

## 0.9.28 – Menü-LED
- **Geändert:** Stil „Modern“: Die Zustands-LED der Menü-Kacheln sitzt etwas höher, auf Höhe der Zähler, statt am unteren Rand der abgerundeten Kachel.

## 0.9.27 – Kamera-Ströme erholen sich selbst
- **Korrigiert:** Lief ein Live-Strom (Kamera-Proxy) länger, konnte er abreißen – Bild halb weiß, „0,0 Bilder/s“, und es tat sich nichts mehr. Ein Wächter verbindet jetzt neu, sobald 8 s lang kein neues Bild kommt (auch bei schnellen Endpunkt-Kameras); das Protokoll vermerkt es. Nach dem Wechsel aus dem Hintergrund startet der Wächter neu, statt sofort zu verbinden.

## 0.9.26 – Gira-Popups im Original-Stil
- **Neu:** Auch bei Gira-Vorlagen (Jalousie, Heizung, Dimmer, Szenen-Popup …) öffnet das Antippen eines Felds jetzt das Popup der Vorlage im Original-Stil (bzw. Stil „Modern“) statt des modernen Einstellungsfensters – sofern der Client alle Elemente und Aktionen des Popups beherrscht (Tasten, Wertfelder, Schieberegler, Texte, Symbole; Setzen, Umschalten, Schritt, Schließen, weiteres Popup). Popups mit Szene lernen/abrufen, Abläufen, Navigation oder PIN-Verwaltung öffnen vorerst weiter das Einstellungsfenster. Der Name einer Funktion öffnet weiterhin das Einstellungsfenster.
- **Geändert:** PIN-Abfrage vor solchen Popups und Aktionen direkt aus der Vorlage (PIN-KO), auch bei Gira-Vorlagen.

## 0.9.25 – Jalousie in der klassischen Ansicht
- **Korrigiert:** Die Pfeiltasten der Jalousie (1-107) reagierten in der klassischen Ansicht nicht. Die Vorlage legt die Tasten-Aktionen in eine Gruppe („nur ohne Sperre“), die der Client bei Klickflächen und Aktionen nicht durchsucht hat. Betrifft alle Vorlagen mit Aktionen in Gruppen.

## 0.9.24 – Mehr Symbole aus der QC-Visu
- **Korrigiert:** Symbole mit Linien, Polylinien/Polygonen oder ausführlich notierten Pfaden (PathFigure mit Segmenten, GeometryGroup, Ellipse-/Rechteck-/Liniengeometrie) konnte der Client nicht umsetzen und zeigte ein Ersatzsymbol (z. B. Haus statt Lineal beim Menüpunkt „Büro“, `mnu_btn_ico_techoffice`). Diese Formen werden jetzt gezeichnet; der Symbol-Zwischenspeicher wird dafür einmal neu aufgebaut.
- **Neu:** Das Protokoll nennt fehlende („nicht im Symbolsatz“) und nicht umsetzbare Symbole beim Namen.
- **Korrigiert:** Menü-LEDs zeigen die im Experten eingestellten Farben für Ein und Aus (`color_on`/`color_off`: rot, grün, blau, gelb, weiß, orange). Bisher war Aus immer grau – z. B. „Essplatz sperren“ (Aus = grün) war im Windows-QC grün, im Client grau. Zähler nehmen ihre eingestellte Farbe an.

## 0.9.23 – Szenen-Tasten gleichmäßig
- **Geändert:** Szene/Auslöser 1- bis 4-fach (1-109) verteilt die Tasten im Stil „Modern“ gleichmäßig über beide Felder: 1-fach über die ganze Breite, 2-fach halb/halb, 3-fach in Dritteln, 4-fach in Vierteln. Kurz/lang drücken (Szene abrufen, Lernen) wie in der Vorlage. Im Stil „Gira“ bleibt die Original-Aufteilung.
- **Korrigiert:** Die Trennlinien zwischen den Feldern fangen keine Klicks mehr ab.

## 0.9.22 – Bilder/s bei jeder Kamera
- **Neu:** Die Anzeige „Bilder/s“ steht jetzt an jedem Kamerabild – Einzelansicht, Mehrfachansicht und klassische Quadranten, bei Einzelbildern und MJPEG-Strömen (Kamera-Proxy). Ströme werden über eine Mini-Leinwand auf Bildwechsel geprüft; direkt eingebundene Kameras ohne Freigabe für fremde Seiten zeigen „Live“.

## 0.9.21 – Diagramm mit Maus, Wertanzeige im Original-Aufbau
- **Neu:** Diagramme in der klassischen Ansicht zeigen beim Überfahren mit der Maus (bzw. Antippen) eine Linie, Punkte auf den Kurven und ein Kästchen mit Zeitraum und allen Werten.
- **Neu:** Wertanzeige (Plugin 1-2) in der klassischen Ansicht wie im Windows-QC: Kacheln in zwei Spalten mit Titel, Symbol und großem Wert bzw. Werteliste – im Stil „Modern“ mit runden, plastischen Kacheln. Symbole der Kacheln werden aus dem Symbolsatz des HS geladen.

## 0.9.20 – Aktionen auf nicht verbundene Slots
- **Korrigiert:** Setzte eine Taste im Popup zusätzlich einen nicht verbundenen Slot (z. B. Frostschutz bei der Betriebsartenumschaltung 1-20), öffnete sich statt der Umschaltung das Einstellungsfenster. Solche Aktionen werden jetzt wie im Original übersprungen.

## 0.9.19 – Name antippen öffnet das Popup
- **Geändert:** Bei Funktionen, deren Popup der Client aus der Vorlage zeichnet (z. B. Betriebsartenumschaltung 1-20, importierte Vorlagen), öffnet das Antippen des Namens direkt das Popup statt erst das Einstellungsfenster mit „Bedienen“.

## 0.9.18 – Schloss im Kreis
- **Korrigiert:** Das Schloss-Symbol saß unter dem schwarzen Kreis statt darin (Symbol als Inline-Grafik auf der Textgrundlinie). Jetzt genau im Kreis; im Stil „Modern“ rückt das Abzeichen etwas ins abgerundete Feld.

## 0.9.17 – Menü-Kacheln
- **Korrigiert:** Die Menü-Kacheln der klassischen Ansicht hatten keinen Hintergrund mehr (nur leere Kacheln waren grau).
- **Geändert:** Stil „Modern“: Kacheln plastisch mit leichtem Verlauf, Lichtkante oben, Schatten und runden Ecken, geben beim Antippen nach; Zähler abgerundet; aktiver Eintrag der unteren Leiste mit grüner Kante.

## 0.9.16 – Klassisch im modernen Stil
- **Neu:** Stil „Modern“ für die klassische Ansicht (Standard): Aufbau und Raster wie beim Gira-QuadClient, Optik zeitgemäß – abgerundete Felder mit Abstand, Popups mit runden Ecken, Schatten, unscharfem Hintergrund und kurzer Einblendung, flache Knöpfe (aktiv grün gefüllt), feine grüne Linie unter der Überschrift, moderne Schrift mit gleich breiten Ziffern.
- **Neu:** Umschalter „Stil Klassisch: Modern / Gira“ in den Einstellungen bzw. „Stil wechseln“ im System-Menü der klassischen Ansicht.

## 0.9.15 – Popups näher am Windows-QC
- **Korrigiert:** „+“ und „−“ in Popups (`action_repeat`) reagierten nur bei langem Drücken; jetzt sofort beim Antippen, beim Halten mit Wiederholung. Schrittweite auch aus `def_value`.
- **Geändert:** Wertfelder wie im Original: Bezeichnung (`info`) oben links, Wert groß rechtsbündig mit kleiner Einheit, Rahmen aus dem Layout (`edit_2`/`edit_3`).
- **Geändert:** In „Klassisch“ öffnet das Popup im Maßstab der Ansicht über der Liste auf Höhe der angetippten Zeile; die Zeile bleibt markiert, solange Popup oder Einstellungsfenster offen sind.
- **Korrigiert:** Knöpfe ohne Aktion (reine Statusanzeige) werden nicht mehr abgeblendet.

## 0.9.14 – Abzeichen wie im Windows-QC
- **Geändert:** Schloss und Zweitfunktion (z. B. „AUTO“) sitzen wie im Windows-QuadClient in einem kleinen schwarzen Kreis oben rechts im Feld.

## 0.9.13 – Musiksteuerung: Taste „zurück“
- **Korrigiert:** Fehlt im Symbolsatz des HS ein „…_back“-Symbol (z. B. `tpl_pop_media_ico_skip_back` bei der Musiksteuerung 5-91), zeigt der Client das passende „…_forward“-Symbol gespiegelt statt einer leeren Taste.

## 0.9.12 – Vorlagen-Logik: umgekehrte Eingänge
- **Korrigiert:** In der Vorlagen-Logik wurde `inverse="true"` an einzelnen Eingängen (`<slot … inverse="true"/>`) nicht beachtet. Folgen u. a. bei der Betriebsartenumschaltung (1-20): Soll- und Ist-Anzeige übereinander, Popup ließ sich nicht öffnen (Freigabe „ändern ohne PIN“ immer aus). Betrifft alle Vorlagen mit solcher Logik.
- **Korrigiert:** Sichtbarkeit mit `visible_slot` + `from`/`to` am Element wird als Bereich geprüft.

## 0.9.11 – Schloss-Abzeichen
- **Geändert:** Das Schloss (PIN) und andere Abzeichen in den Feldern der Ansicht „Klassisch“ sitzen jetzt in einem kleinen runden, halbtransparenten Kreis statt auf einem harten grauen Quadrat.
- **Neu:** Das Protokoll zeigt, welches Popup bzw. Einstellungsfenster für welche Funktion geöffnet wird.

## 0.9.10 – Popups: Schieberegler, alle Knöpfe
- **Neu:** Schieberegler in Popups (waagrecht und senkrecht), Wert wird beim Loslassen gesendet.
- **Korrigiert:** Knöpfe und Wertfelder, die über `layout="grid1.F2-G2+pop_btn_1"` platziert sind, fehlten (z. B. „Ab“ und „−“ bei der Jalousie mit Lamelle).
- **Neu:** Popups mit `close_slot` schließen sich selbst (z. B. bei Sperre/Zwangsführung).
- **Korrigiert:** Vorlagendateien mit BOM werden gelesen.

## 0.9.9 – Popups: Lage wie im Original
- **Korrigiert:** Popup-Elemente mit `layout="grid3.A1-A2+pop_btn_list.bg"` (Raster + Layoutzelle) lagen alle oben links übereinander (z. B. Listenzeilen und Symbole der Musiksteuerung 5-91). Jetzt an der richtigen Stelle; Texte links/rechts nach der Layoutzelle, Knopf-Symbole und -Texte in den Zellen `icon3`/`text1`.

## 0.9.8 – Importierte Funktionsvorlagen
- **Neu:** Importierte (nicht von Gira stammende) Funktionsvorlagen: Der Client sucht ihre Beschreibung zusätzlich im public-Bereich des HS (`/quad/public/…/public_templates.xml`, `public_language.xml`, `public_design.xml`) und schreibt ins Protokoll, was er gefunden hat und welche Vorlagen fehlen.
- **Neu:** Popups dieser Vorlagen erscheinen im Original-Stil (Raster, Knöpfe mit Markierung des aktuellen Werts, Werteingabe, OK), auch mit PIN-Abfrage. Die moderne Kachel zeigt die Texte der Felder und einen Knopf „Bedienen“ statt „unknown“.
- **Geändert:** Fehlt die Beschreibung einer Vorlage, steht in der Zeile „Vorlage … fehlt“ statt „…“.

## 0.9.7 – Jalousien mit Lamelle bedienbar
- **Behoben:** Die QC-Vorlage „Jalousie mit Lamellenverstellung“ (1-123) wurde nicht erkannt: Kachel ohne Knöpfe, Status „unknown“. Jetzt mit Auf/Stopp/Ab, Position und zusätzlich einem Regler für die Lamelle.

## 0.9.6 – 2026-11-11 – Klare Meldung bei falschem Passwort
- **Behoben:** Bei falschem Benutzer oder Passwort blieb die Anmeldung auf „Verbinde …“ stehen, weil der HomeServer die Verbindung ohne Antwort offen lässt. Jetzt bricht der Client nach 10 Sekunden ab und meldet „Benutzername oder Passwort falsch?“.

## 0.9.5 – 2026-11-11 – Seitenleiste ausblendbar, Webseiten in voller Höhe
- **Neu:** Mit ☰ oben links lässt sich die Seitenleiste auch am großen Bildschirm aus- und einblenden; der Client merkt sich die Einstellung.
- **Behoben:** Webseiten aus dem Menü (Typ Webseite) sind mindestens so hoch wie der Bildschirm. Seiten, die sich nach der Fensterhöhe richten (z. B. Grundriss, Szenen-Seite), wurden vorher winzig dargestellt.

## 0.9.4 – 2026-11-10 – Eigene Symbole aus Funktionsvorlagen
- **Neu:** Symbole, die mit einer eigenen Funktionsvorlage (Symbolpaket .hsm) importiert wurden, lädt der Client wie der Windows-QC zusätzlich aus `/quad/public/design_0/public_icons.xaml.zip`.

## 0.9.3 – 2026-11-10 – Kameras über den Kamera-Proxy
- **Neu:** Einstellung „Kamera-Proxy“ links in der Navigation: Adresse des Logikbausteins 14783 und Schlüssel, nur auf diesem Gerät gespeichert, beim Speichern geprüft.
- **Neu:** Kameras, deren Name zum Namen im Baustein passt, laufen über den Proxy – Kameras mit Anmeldung und reine http-Kameras zeigen Standbilder und in der Einzelansicht den Live-Strom. Im Experten bleibt das Kamera-Plugin unverändert.

## 0.9.2 – 2026-11-10 – Kamera über den HS fast live
- **Neu:** Kameras, deren Bild über einen Endpunkt des HomeServers kommt, laufen in der Einzelansicht fast live: nächstes Bild, sobald das vorige da ist (höchstens 5 Bilder pro Sekunde), mit Anzeige der Bilder pro Sekunde.
- **Korrigiert:** Knopf „Kamera einmal öffnen und anmelden“ entfernt – die doppelte Anmeldung hat nicht zuverlässig funktioniert. Der Hinweis nennt jetzt den Weg über einen HS-Endpunkt.

## 0.9.1 – 2026-11-09 – Plugins im Original-Stil
- **Neu:** In der Ansicht „Klassisch“ sehen Diagramm (eine Grafik, zwei Achsen, Rot/Grün/Blau, Pfeilmarken, Zeitraum mit ◀ ▶), Sonos (Cover, Knopfreihe, Lautstärke) und Kameras (◀ Name ▶, Übersicht) aus wie im Windows-QuadClient.

## 0.9.0 – 2026-11-09 – Ansicht „Klassisch“
- **Neu:** Zweite Ansicht wie der Windows-QuadClient: Kopfzeile mit Datum, Uhrzeit, Außen-/Innentemperatur, Menü in drei Spalten mit Zählern, zwei Plugin-Quadranten mit Reitern, Leiste Menü/Favoriten/System. Umschaltbar, skaliert aufs Fenster.
- **Neu:** Raumzeilen werden aus den Vorlagen des HomeServers gezeichnet und bedient – genau wie im Original, auch eigene Funktionsvorlagen.
- **Noch offen:** Popups der Vorlagen (öffnen vorerst die moderne Kachel), Plugins im Original-Stil.

## 0.8.0 – 2026-11-09 – Originale Symbole
- **Neu:** Menü, Räume und Elemente zeigen die Symbole aus der QC-Visu. Der Client holt sie vom eigenen HomeServer, wandelt sie im Browser in Vektorgrafik um und merkt sie sich – passend zu Hell und Dunkel.
- **Neu:** Fehlt ein Symbol oder ist es nicht umwandelbar, bleibt das eigene Ersatzsymbol.

## 0.7.2 – 2026-11-09 – Kamera live
- **Neu:** Plugin Kamera: alle Kameras als Kacheln, Einzelansicht mit Livebild bzw. schneller Bildfolge, Schaltknöpfe (z. B. Licht) wie im Original.
- **Neu:** Ist eine Kamera im Browser nicht erreichbar (http, Anmeldung), erscheint ein verständlicher Hinweis statt eines kaputten Bildes.
- **Neu:** Kamera-Zugangsdaten aus der Visu werden nicht übernommen, Kamera-Adressen nie angezeigt oder ins Log geschrieben.

## 0.7.1 – 2026-11-09 – Balkendiagramme
- **Neu:** Plugin Balkendiagramme: Übersicht mit aktuellen Werten, je Eintrag 24 h, 7 Tage, 28 Tage, 52 Wochen; eine oder zwei Reihen, Statistik Min/Max/Mittel/Summe, Werte beim Darüberfahren. Regeln wie im Original-QuadClient.

## 0.7.0 – 2026-11-09 – Diagramme
- **Neu:** Plugin Diagramm: Stunde, Tag, Woche, 4 Wochen, Jahr – Blockgrößen, Startzeiten und Min/Mittel/Max genau wie im Original-QuadClient.
- **Neu:** Fadenkreuz mit allen Werten zum Zeitpunkt (Maus oder Finger), aktuelle Werte in der Legende, Lücken bei fehlenden Daten, Zeitachse auf runden Uhrzeiten.
- **Neu:** Zwei Einheiten (z. B. °C und %) als zwei Diagramme übereinander statt zweier Y-Achsen – besser lesbar.

## 0.6.3 – 2026-11-09 – Meldungsarchiv
- **Neu:** Plugin Meldungsarchiv: neueste Meldungen zuerst, mit Datum, mehrere Archive als Reiter, automatisches Nachladen wie eingestellt.
- **Neu:** Suche in den Meldungen – gibt es im Original nicht.

## 0.6.2 – 2026-11-09 – Kamera-Archiv
- **Neu:** Plugin Kamera-Archiv: neuestes Bild zuerst, vor/zurück blättern, Bild direkt aus der Zeitliste wählen, mehrere Kameras als Reiter. Abruf wie im Original-QuadClient.

## 0.6.1 – 2026-11-09 – Sonos
- **Neu:** Plugin Sonos: alle Player mit Titel, Interpret, Cover, Lautstärke; Abspielen/Pause, Stopp, Weiter/Zurück, Lauter/Leiser, Stumm, Zufall, Wiederholen, Gruppe. Sendewerte aus dem Original-Plugin ausgelesen statt geraten.
- **Neu:** Plugins sind jetzt Bausteine: ein neues Plugin ist ein zusätzlicher Eintrag, der Rest bleibt unberührt.

## 0.6.0 – 2026-11-09 – Erstes Plugin: Wertanzeige
- **Neu:** Menüpunkte, die ein Plugin aufrufen, werden erkannt. Die Wertanzeige (z. B. Zählerstände Bezug, Lieferung, PV) öffnet sich unter den Kacheln und aktualisiert sich live.
- **Neu:** Der Client lädt nur Einstellungen von Plugins, die er darstellen kann – Kamera-Einstellungen mit Zugangsdaten werden gar nicht erst abgerufen.
- **Noch offen:** Kamera, Diagramme, Archive, Sonos, Wetter.

## 0.5.6 – 2026-11-09 – Jetzt verbinden
- **Neu:** Knopf „Jetzt verbinden“ im Hinweis „Verbindung getrennt“ – kein Warten auf den Countdown mehr. Während einer Anmeldesperre heißt er „Trotzdem verbinden“ und warnt, dass ein Versuch die Sperre verlängern kann.

## 0.5.5 – 2026-11-09 – Bereit für GitHub
- **Korrigiert:** Keine feste HS-Adresse mehr voreingestellt.
- **Korrigiert:** Szenen mit mehreren Tasten ordnen sich als Raster an.
- **Neu:** Browser-Tests mit erfundener Demo-Visu, Protokoll-Notizen.

## 0.5.4 – Eingebettete Webseiten richtig vermessen
- **Korrigiert:** Höhe des Felds stimmt jetzt auch bei fest positionierten Seiten wie der alten HS-Visu 1366×768.

## 0.5.3 – Immer über https
- **Neu:** Aufruf über http:// leitet automatisch auf https:// um – gleiche Herkunft wie die HS-Seiten, Zwischenablage funktioniert, Anmeldung nicht doppelt.

## 0.5.2 – Feld passt sich dem Inhalt an
- **Neu:** Eingebettete Seiten vom HomeServer bekommen genau die Höhe ihres Inhalts; fremde Seiten bleiben bildschirmhoch.

## 0.5.1 – Webseiten im Menü eingebettet
- **Neu:** Webseiten aus dem Menü öffnen sich unter den Kacheln statt in einem neuen Tab.
- **Neu:** Leiste mit Name, „In neuem Tab öffnen“ und „Schließen“ – die Adresse wird nicht angezeigt.

## 0.5 – Das QC-Menü als Startseite
- **Neu:** Menü wie in der QuadConfig: Raum, Gewerk, Etage, Webseite, KO umschalten, Unterseiten, PlugIns-Seite.
- **Neu:** Jeder Benutzer sieht nur die Einträge seiner Benutzergruppe.
- **Neu:** Zähler-Badges und Ein/Aus-Farbe live.
- **Neu:** Startseite wählbar: Menü, Favoriten oder zuletzt geöffnet.
- **Offen:** „KO umschalten“ noch gegen das Original prüfen.

## 0.4.1 – Feinschliff
- **Korrigiert:** Uhr-Symbol überdeckt lange Namen nicht mehr.
- **Neu:** Dateiname ab jetzt qc.html.

## 0.4 – Alle Schaltuhren bearbeitbar
- **Neu:** Alte Schaltpunkte änderbar – der Client schreibt sie wie das Original ins aktuelle Format um.
- **Neu:** Neue Arten: Zufall (Uhrzeit + Spanne), Sonnenaufgang plus/minus Offset.
- **Offen:** „Sonnenuntergang minus“ noch nicht mitgeschnitten.

## 0.3.3 – Log kopieren
- **Neu:** Knopf „Log kopieren“ mit Version, HS-Adresse und Uhrzeit – ohne Passwort.

## 0.3.2 – Vorlagen gefunden
- **Korrigiert:** Fehler 403 behoben: Vorlagen kommen aus /quad/client/design_4/.

## 0.3.1 – Visu immer aktuell
- **Korrigiert:** Visu wird bei jeder Anmeldung mit dem HS abgeglichen – auch nach dem Übertragen mit gleicher Projekt-ID.
- **Neu:** Versionsnummer oben im Menü.

## 0.3 – Schaltuhren
- **Neu:** Uhr-Symbol auf jeder Kachel mit Schaltuhr; Uhr ein/aus.
- **Neu:** Schaltpunkte anlegen, ändern, löschen: Uhrzeit, Sonnenuntergang plus, Wochentage, Sondertage, Aktion aus der Vorlage.

## 0.2.2 – Neustart erkennen
- **Neu:** HS nicht erreichbar → neuer Versuch alle 5 s; Anmeldung abgelehnt → 90 s warten (Sperre nach Fehlversuch).

## 0.2.1 – Rückwärtszähler
- **Neu:** Zeigt die Sekunden bis zum nächsten Verbindungsversuch.

## 0.2 – Alle QC-Funktionen aus dem Testraum
- **Neu:** Taster in allen Varianten (Flanke 1/0, Impuls 1/0).
- **Neu:** Schalten mit PIN, Szene abrufen und speichern, Werteingabe, Müll.
- **Neu:** Prozentanzeige beim Ziehen, Weiß-Regler für RGB.
- **Korrigiert:** Dunkle Scrollbalken, Betriebsart-Tasten auf dem Handy.

## 0.1 – Der erste eigene QuadClient
- **Neu:** Anmeldung mit HS-Adresse, Benutzer, Passwort – Visu kommt vom HS.
- **Neu:** Live-Werte, Favoriten, Räume nach Etagen, Gewerke.
- **Neu:** Schalten, Dimmen, Rollo, Heizung, Tunable White, RGB, Anzeigen.
- **Neu:** Automatisch wiederverbinden.
