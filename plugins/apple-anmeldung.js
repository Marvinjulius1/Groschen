const { withEntitlementsPlist } = require('expo/config-plugins');

/**
 * Expo fügt die Berechtigung "Mit Apple anmelden" automatisch hinzu, sobald das Paket installiert ist.
 * Mit einem kostenlosen Apple-Konto lässt sich die App dann nicht aufs iPhone bringen.
 * Deshalb bleibt sie weg, bis in app.json unter "ios" steht: "usesAppleSignIn": true
 */
module.exports = (config) =>
  withEntitlementsPlist(config, (c) => {
    if (!c.ios?.usesAppleSignIn) delete c.modResults['com.apple.developer.applesignin'];
    return c;
  });
