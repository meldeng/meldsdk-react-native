# MeldSDK — React Native example (iOS + Android)

A React Native app that runs the full flow on **both platforms**: live quote (**You pay** /
**You receive**) → editable wallet → **Buy** → the customer's requirements with `Meld.ensureReady` →
mount the Mercuryo widget with `<MeldWidget>`, with
a status banner + event log and auto-close on a terminal outcome. Same flow and events as the
native [iOS](https://github.com/meldeng/meldsdk-ios/tree/main/Example),
[Android](https://github.com/meldeng/meldsdk-android/tree/main/example), and web examples.

This example consumes the **published** packages — `@meldcrypto/react-native-sdk` from npm, with
its native deps `MeldSDK` (CocoaPods trunk) and `io.meld:meldsdk` (Maven Central) — so it doubles as
a release smoke test of the full stack.

> ⚠️ **POC:** the app creates the order by calling Meld **directly**, so the API key sits in the
> app. A real app creates the order on its backend — the SDK never sees the key.

## 1. Credentials

Secrets live in a gitignored `.env` (via `react-native-dotenv`):

```bash
cp .env.example .env      # then edit .env:
#   MELD_API_KEY=...       your sandbox/QA BASIC key
#   MELD_CUSTOMER_ID=...   a customer with APPROVED Sumsub KYC
#   MELD_API_HOST=api-qa.meld.io   (host only; default is api-sb.meld.io)
#   MELD_DEMO_THEME=1      optional: a deliberately loud `theme` on the Banxa card form
```

`.env` is read at **bundle time**, so after editing it restart Metro with a clean cache
(`npm start --reset-cache`).

## 2. Install

```bash
npm install            # installs RN deps + @meldcrypto/react-native-sdk from npm
```

## 3. Run

**Start Metro in its own terminal and leave it running**, then build/launch from a second terminal.
(Starting Metro yourself is the reliable way to avoid the *"No script URL provided"* / *"Unable to
resolve module"* red screen — that just means the app launched with no packager.)

```bash
npm start              # terminal 1 — wait for "Dev server ready" on http://localhost:8081
```

### iOS

Needs Xcode + CocoaPods. `MeldSDK` resolves by name from CocoaPods trunk. One-time pod install,
then run:

```bash
cd ios && USE_FRAMEWORKS=static pod install && cd ..
npm run ios            # terminal 2
```

Why the flag: `USE_FRAMEWORKS=static` is required because `MeldSDK` is a Swift pod. The wrapper's
legacy Paper view/module runs on the New Architecture via RN's interop layer (the RN 0.85 default),
so no new-arch flag is needed.

### Android

Needs the Android SDK. The native `io.meld:meldsdk` resolves from Maven Central — nothing to build
locally:

```bash
npm run android        # terminal 2
```

KYC uses the camera; the app requests the `CAMERA` permission on first launch.

## Notes

- **Requirements:** before creating the order, **Buy** mints a requirements session for the
  selected provider and runs `Meld.ensureReady` (`src/requirements.ts`): an alert for a provider's
  terms and, on iOS, a prompt per field a step needs. Android has no text prompt, so those steps
  come back as `ACTION_REQUIRED` in the error line. The order is created only on `READY` or
  `UNDETERMINED`; an account without requirements sessions skips the check.

- **Settlement is the webhook, not a client event.** Treat `completed` / `onPaymentSubmitted` as
  UX hints; mark the order paid only on Meld's `TRANSACTION_STATUS_CHANGED` webhook to your backend.
- **Mercuryo prerequisites:** the customer needs APPROVED Sumsub KYC; KYC uses the camera (a real
  device, not a simulator/emulator); the order's `clientIpAddress` must match the device's egress IP.
- **New Architecture:** the wrapper's legacy Paper view/module runs via RN's interop layer (the
  RN 0.85 default on both platforms) — no extra configuration needed.
