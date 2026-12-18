/* TURN-Fallback für Spieler ohne Direktverbindung (gleiche Zugangsdaten wie Pocket Peasants).
   Optional: im Menü eine TURN-API-URL (z. B. Cloudflare-Worker) eintragen. */
'use strict';
const TURN_CONFIG = {
  servers: [{
    urls: ['stun:stun.relay.metered.ca:80', 'turn:standard.relay.metered.ca:80', 'turn:standard.relay.metered.ca:80?transport=tcp', 'turn:standard.relay.metered.ca:443', 'turns:standard.relay.metered.ca:443?transport=tcp'],
    username: 'e084faa1be6656e0573d15ac', credential: 'U/NOr2hgyY3z41Tf'
  }]
};
