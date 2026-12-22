// Resolve `expo/config-plugins` — a re-export off the always-hoisted `expo` package. NOT
// `@expo/config-plugins` directly, which pnpm's strict layout can leave unresolvable and which
// breaks `eas update` config evaluation.
//
// The fallback matters whenever this package is LINKED rather than installed — a monorepo, or a
// worktree wired in with `link:`/`file:`. Node then resolves from this file's real location, which
// is outside the app's tree, and finds no `expo` at all. Falling back to the project root fixes
// that; the plain require stays first so a normally installed package resolves exactly as before.
const loadConfigPlugins = () => {
  try {
    return require('expo/config-plugins');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    return require(require.resolve('expo/config-plugins', { paths: [process.cwd()] }));
  }
};

const { withEntitlementsPlist, withPodfile } = loadConfigPlugins();

// CocoaPods trunk became read-only on 2026-12-02, so MeldSDK 0.13.0 and later are published to
// Meld's own specs repo. Declaring any source drops the implicit trunk one, so trunk goes back in
// for React Native, Primer and Stripe.
const MELD_SPECS = 'https://github.com/meldeng/Specs.git';
const TRUNK = 'https://cdn.cocoapods.org/';

const addMeldSpecsSource = (podfile) => {
  if (podfile.includes(MELD_SPECS)) return podfile;
  const hasTrunk = /^\s*source\s+['"](https:\/\/cdn\.cocoapods\.org\/?|https:\/\/github\.com\/CocoaPods\/Specs(\.git)?)['"]/m.test(podfile);
  const lines = [`source '${MELD_SPECS}'`, ...(hasTrunk ? [] : [`source '${TRUNK}'`])];
  return `${lines.join('\n')}\n${podfile}`;
};

const withMeldSpecsSource = (config) =>
  withPodfile(config, (cfg) => {
    cfg.modResults.contents = addMeldSpecsSource(cfg.modResults.contents);
    return cfg;
  });

/**
 * Expo config plugin for the Meld SDK on iOS.
 *
 * Adds Meld's CocoaPods specs repo to the Podfile, where MeldSDK is published now that trunk is
 * read-only. Every iOS app needs this, so add the plugin even without Apple Pay:
 *
 *   "plugins": ["@meldcrypto/react-native-sdk/plugin"]
 *
 * With merchant ids it also enables native Apple Pay.
 *
 * Adds the Apple Pay In-App Payments entitlement with your merchant id, so PassKit can present the
 * sheet and validate the merchant on-device.
 *
 * This is the one part of Apple Pay the SDK cannot do for you. An Apple merchant identifier belongs
 * to YOUR Apple team and has to be declared by YOUR build — the SDK ships the code that presents
 * the sheet, but the entitlement has to be in the app binary that runs it.
 *
 * Usage in app.json / app.config.js:
 *
 *   "plugins": [
 *     ["@meldcrypto/react-native-sdk/plugin", { "merchantId": "merchant.com.yourcompany.app" }]
 *   ]
 *
 * The merchant id MUST be:
 *   - registered in your Apple Developer account, with the Apple Pay capability enabled on the
 *     App ID, and
 *   - paired with a Payment Processing certificate issued from the CSR your Meld representative
 *     provides. The processor holds that private key and decrypts the token — never generate the
 *     payment processing key yourself, or no payment can be decrypted.
 *
 * Enabling the entitlement also drives the Apple Pay capability on the App ID; EAS managed
 * credentials picks it up at build time.
 *
 * Only needed for providers whose Apple Pay is presented natively. A provider-hosted surface runs
 * on the provider's own registered domain under their merchant id, and needs none of this.
 *
 * Pass one id per provider whose Apple Pay you present natively:
 *
 *     ["@meldcrypto/react-native-sdk/plugin", { "merchantIds": [
 *       "merchant.com.yourcompany.app",
 *       "merchant.com.yourcompany.app.otherprovider"
 *     ]}]
 */
const withMeldApplePay = (config, props = {}) => {
  // `merchantIds` (plural) because one app can need several. An Apple merchant id's tokens are
  // encrypted for exactly one Payment Processing Certificate, so an app offering native Apple Pay
  // through two providers with different processors needs one id per provider — the entitlement is
  // an array for precisely this reason. `merchantId` stays accepted so existing config keeps
  // working; passing both is fine and they are merged.
  const ids = [
    ...(Array.isArray(props.merchantIds) ? props.merchantIds : []),
    ...(props.merchantId ? [props.merchantId] : []),
  ]
    .map((id) => (typeof id === 'string' ? id.trim() : ''))
    .filter(Boolean);
  const merchantIds = [...new Set(ids)];

  config = withMeldSpecsSource(config);
  if (merchantIds.length === 0) return config;
  return withEntitlementsPlist(config, (cfg) => {
    // Merge rather than replace: another plugin may already have contributed an id, and dropping
    // it would silently disable that provider's sheet at runtime with no build-time signal.
    const existing = cfg.modResults['com.apple.developer.in-app-payments'];
    cfg.modResults['com.apple.developer.in-app-payments'] = [
      ...new Set([...(Array.isArray(existing) ? existing : []), ...merchantIds]),
    ];
    return cfg;
  });
};

module.exports = withMeldApplePay;
module.exports.addMeldSpecsSource = addMeldSpecsSource;
