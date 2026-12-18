# Turmsturm – Koop-Deckbuilder (privater Prototyp)

Handy-Web-App (Android & iPhone) für eine private Freundesrunde. Läuft komplett im Browser, Multiplayer per WebRTC (wie Pocket Peasants).

**Die App enthält keine fremden Inhalte:** keine Bilder, keine Kartennamen, keine Kartentexte. Im Code stehen nur Spielmechaniken (Zahlen/Regeln) mit neutralen IDs. Die Originalbilder lädt jeder Spieler selbst über ☰ → „Bilder importieren“ direkt aus dem öffentlichen TTS-Workshop-Mod (ID 3687082014) von Steam auf sein Gerät.

## Stand (Akt 1 komplett, 18.12.2026)
- Gaben des Herzens (20), Spielplan mit Kampf/Elite/Ereignis/Händler/Schatz/Rast/Boss (vorerst generiert, Original-Plan folgt)
- 75 Relikte + 27 Boss-Relikte, 32 Tränke (3 Plätze, A4: 2), 18 Flüche/Status, 38 farblose Karten (+Verbesserungen)
- 17 Ereignisse + 7 ab Ascension 3, Händler (3 Relikte, 3 Tränke, je Spieler 3 Karten + 1 farblose, 1× Entfernen)
- Ascension 0–13 (für Akt 1 wirksam: 1,2,3,4,5,7,8,9,10,12), Schlüssel (Rubin/Saphir/Smaragd) werden schon vergeben
- Marker: Stärke, Schwäche, Verwundbar, Block, Gift (Gift wirkt am Rundenende), Grafiken per Import
- Kartenpreise beim Händler (3/6, farblos 4) und Entfernen (3, A8: 4) sind geschätzt
- Vereinfacht (markiert): einzelne Relikte/Tränke/Ereignisse mit Mehrfachauslösern

## Stand (Prototyp 1)
- Held: Schleim-Boss (Starterdeck, 47 Belohnungskarten, 11 seltene Karten, alle Verbesserungen)
- Akt 1: 16 Begegnungen, 3 Elites, 3 Bosse, alle Beschwörungen; Karte mit Kampf/Elite/Rast/Boss
- Regeln: Würfel pro Runde, Reihen, Block (max. 10), Stärke, Schwäche, Verwundbar, Behalten, Verbannen, Benommen/Fluch
- Noch nicht: Relikte, Tränke, Händler, Ereignisse, andere Helden, Akt 2–4
- Nicht umgesetzte Schleim-Seltenheiten (zu komplex für P1): 38_00, 38_03, 38_10, 38_14, 38_15

## Veröffentlichen
Ordnerinhalt in ein GitHub-Repo legen → Settings → Pages → Branch `main` / root. Das Repo enthält nichts Geschütztes.
Empfohlen statt öffentlichem Link: Cloudflare Pages + Cloudflare Access (nur freigeschaltete E-Mail-Adressen).
`robots: noindex` ist gesetzt. Link nicht öffentlich posten.

## Multiplayer
Host: Passwort festlegen → „Raum erstellen“ → Code + Passwort an Freunde. Falsches Passwort = keine Verbindung.
TURN-Fallback: `src/netconfig.js` (Metered) oder ☰ → TURN-API-URL.

## Mod-Update
Ändert Contention den Mod, kann sich der Download-Link ändern. Dann entweder `worker/steam-worker.js` als Cloudflare Worker anlegen und die URL im Menü eintragen, oder die `.bson`-Datei aus dem TTS-Ordner (`Dokumente\My Games\Tabletop Simulator\Mods\Workshop\`) über „Mod-Datei wählen“ laden. Karten werden über TTS-GUIDs zugeordnet und überstehen so normale Updates.
