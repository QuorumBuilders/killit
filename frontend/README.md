# Killit frontend

One Expo application for web, Android and iOS. The initial route opens student
login or an existing student session. Forms and appearance controls render
without a backend; submitting a form requires the authentication API.

## Prerequisites

- Node.js 22.13+ in the 22 LTS line, or Node.js 24.3+ in the 24 LTS line. Node.js
  24 LTS is recommended. See `package.json` for the full supported engine range.
- npm (included with Node.js).
- A browser for web development.
- Expo Go on a physical Android/iOS device, or an Android SDK and configured
  emulator. The device's Expo Go version must support Expo SDK 58.
- macOS and Xcode are required to run a local iOS simulator. A physical iOS
  device can use Expo Go with the development server running on Windows.

## Install

Run commands from this directory, not the monorepo root:

```sh
cd frontend
npm ci
```

The application uses Expo SDK 58, React 19.3 and React Native 0.88. The lockfile
records the installed dependency versions. Use `npx expo install` when adding or
updating Expo/native dependencies so their versions match the SDK, and verify
with `npx expo install --check`.

On Windows PowerShell systems that block npm's `.ps1` shim, use `npm.cmd` and
`npx.cmd` in place of `npm` and `npx`.

## Environment

Copy `.env.example` to `.env` inside `frontend/`:

```sh
# macOS / Linux
cp .env.example .env
```

```powershell
# PowerShell
Copy-Item .env.example .env
```

Set `EXPO_PUBLIC_API_BASE_URL` to the backend's absolute HTTP(S) API base URL,
including its API prefix. Examples for a backend running on port 8000:

| Client | Example base URL |
| --- | --- |
| Browser on the backend computer | `http://localhost:8000/api/` |
| Android Studio emulator | `http://10.0.2.2:8000/api/` |
| Physical device on the same network | `http://<computer-LAN-IP>:8000/api/` |

The backend must listen on an address reachable by the client. Browser API
requests also require the backend to allow the frontend origin through CORS;
backend configuration is outside this frontend setup.

Leaving the value blank is supported. Missing or invalid values leave the API
client unconfigured without crashing the app; an attempted API request rejects
with an `ApiError` explaining the configuration requirement. Unreachable servers,
timeouts and HTTP errors also reject with an `ApiError`. Request cancellation is
preserved. A fresh guest launch makes no request. Restoring an expired access
token on native can call the refresh endpoint.

Expo loads `.env` files and inlines direct references such as
`process.env.EXPO_PUBLIC_API_BASE_URL`. Reload the app after changing values.
All `EXPO_PUBLIC_` values are visible in the client bundle: never put credentials
or secrets in them. Actual environment files are ignored by Git.

## Run web

```sh
npm run web
```

Open the local URL printed by Expo. `/login`, `/register`, `/verify-email`,
`/password-reset`, and `/password-reset/confirm` can be opened directly. The
offline foundation screens remain at `/foundation` and `/verify` behind the
student route guard.

To create a production web export:

```sh
npm run export:web
```

The static output is written to `dist/`.

## Run mobile

```sh
npm start
```

Scan the QR code with Expo Go on a device sharing the development computer's
network. For a configured Android emulator or connected Android device:

```sh
npm run android
```

For an iOS simulator on macOS:

```sh
npm run ios
```

Native dependencies use Expo's SDK-compatible versions. Reanimated 4 requires
`react-native-worklets`; its Babel plugin is configured by `babel-preset-expo`.
The app follows device appearance by default. The appearance selector on each
auth screen can override it. Only this preference is saved in AsyncStorage on
native and local storage on web.

## Student authentication

The wire contract comes from the Django account serializers and views on
`feat(backend)/account-and-auth`. The backend on this frontend branch only has
the scaffold: run the account backend and its migrations to exercise the flow.
Set `EXPO_PUBLIC_API_BASE_URL` to the API prefix **ending in `/api/`**, not `/api/v1/`.
Use HTTPS outside loopback development. A same-origin deployment needs no CORS
exception; a separate web origin must be allowed by the backend. Expose the
`Retry-After` header to that origin so the browser can read the server cooldown.

All operations are `POST` under `/api/v1/auth/`:

| Path | Request | Result |
| --- | --- | --- |
| `register/` | `first_name`, `last_name`, `email`, `password`, `password_confirmation` | `201`, `data.verification_required`; no session. Names are optional. |
| `verify-email/` | `email`, `otp` | Return to login; no session. |
| `resend-verification/` | `email` | Neutral response; 60-second per-address cooldown. A `429` uses `Retry-After` when supplied. |
| `login/` | `email`, `password` | `data.access` and `data.refresh`; enter `/home` only after session setup. |
| `password-reset/request/` | `email` | Continue to the code form without revealing account existence. |
| `password-reset/confirm/` | `email`, `otp`, `new_password`, `password_confirmation` | Return to login. |
| `token/refresh/` | `refresh` | Rotate and replace **both** tokens. |
| `logout/` | `refresh` | Revoke the current refresh token and clear the local session. |

Successful responses use `{ success, message, data }`; failures use
`{ success, message, errors }`. The Axios client preserves field messages,
throttling headers, network failures and timeouts. Forms never send a role.
Codes remain strings, including leading zeroes. Email handoff and cooldowns
live in the guest route group, not URLs or persistent storage.

Native stores a single token pair in Expo SecureStore. Web keeps the pair in
the active provider's memory: a page reload or new tab requires login. Neither
passwords nor codes are persisted. Auth mutations are not retried, paused for
later replay, or persisted. The client uses JWT expiration only to schedule
renewal; Django remains authoritative. If renewal fails, the app closes the
session. If remote logout fails, it clears the device session and reports that
server revocation could not be confirmed. `/student` is a protected redirect to `/home`.

Google is deliberately disabled on login and registration. This project has no
platform OAuth client IDs, redirect configuration, or Google sign-in SDK. To
enable it, configure supported clients and their server-side allowlist, obtain
a Google **ID token**, and exchange it via `google/` (`id_token`). Never accept a
client-supplied Google profile as authentication. No Google SDK is installed.

## Authenticated shell

- Main routes: `/home`, `/practice`, `/playit` (PLAY!T), `/courses`, `/resources`, and `/history`.
  Desktop web puts all six in the sidebar. Mobile and narrow web put the first
  five in the bottom bar and History in the secondary menu. On both layouts,
  open Menu to access the institution selector.
- Account: `/settings` contains the existing appearance picker; `/profile` reads
  `GET /api/v1/auth/me/` and saves names with `PATCH /api/v1/auth/me/`. Email and
  verification status are read-only. Logout is an action, not a separate page.
- Login and registration send signed-in users to Home. Email verification and
  both password-reset routes remain accessible. With the existing in-memory web
  session, reloading a protected route sends the browser to Login rather than
  persisting tokens in browser storage. Account queries are cleared on logout,
  failed refresh, and session replacement.

### Institution settings contract gap

The shell exposes FUTA (Federal University of Technology, Akure) as the global
MVP context. It is a default, not a saved setting. The secondary menu explains that
switching is unavailable; it makes no retrieval or save request and stores no
institution preference locally. The backend has neither a catalog of selectable
institutions nor account settings, and `PATCH /api/v1/auth/me/` accepts names only.

To enable switching, the backend needs a catalog of active institutions with
stable IDs, codes, and display names (including FUTA, excluding examinations
such as JAMB). It must persist a selected institution reference in each user's
settings and document authenticated operations to list available choices, read
the current user's settings, and update that user's selection. The write must
validate availability server-side and return the confirmed selection; the read
must define how an unset or retired selection is represented so the app can fall
back to FUTA. No settings endpoint or request format is assumed by this shell.

## Checks and tests

```sh
npm run typecheck
npm test
npx expo install --check
npx expo-doctor
```

`npm run test:watch` runs Jest in watch mode. Tests use `jest-expo` and React Native
Testing Library 14, which matches Expo Router 58's async testing API. They cover
navigation, auth form submissions and failures, OTP cooldowns, and session
transitions. The styling suite compiles the real Tailwind configuration and
checks rendered controls in light, dark and system modes. Jest uses an Axios
adapter and mocked native storage, not live accounts or platform keychains.

### Authentication verification — November 29, 2026

| Check | Result |
| --- | --- |
| TypeScript / Jest | Strict typecheck passed; 37 tests passed in 8 suites. Auth form tests use the real Axios client with a mocked transport; storage and device appearance are simulated. |
| Live web → Django | The exported app called all six auth endpoints, rotated a JWT pair and logged out against the account backend with disposable PostgreSQL 17 and an in-memory email inbox. A wrong code returned a field error. After a real `429`, the cooldown ended and the replacement code verified successfully. The reset password worked on the next login. No production database, SMTP service or Google account was used. |
| Rendered web themes | All five forms passed in Edge at 320px and 430px: manual light/dark, system light/dark and changes while open. Manual appearance survived navigation and a page reload. Checked field/placeholder colors, OTP focus, touch targets and horizontal overflow; inspected rendered screenshots. |
| Native components | Rendered all five routes with compiled NativeWind styles. Checked errors, visibility controls, loading indicators, keyboard-appearance props, OS appearance events and preference restoration after remount. |
| Bundles | Web static pages and iOS/Android Hermes bundles exported. An export initially omitted the client scripts and stylesheet; `app/+html.tsx` now forwards Expo's head/body assets while keeping the pre-paint theme script. |

The OTP field's focus color contrasts with its surface at 17.04:1 in light and
9.06:1 in dark. The ordinary input border measures 4.65:1 and 4.68:1,
respectively. The web appearance radios now expose their checked state, and
empty inputs no longer inherit the preflight stylesheet's gray text color.

Still to verify on hardware: OS keyboard appearance and scrolling with the
keyboard open, secure storage across native process restarts, and native OTP
autofill. There was no Android device/AVD or iOS simulator on this Windows host.
Production mail delivery and cross-origin deployment were not tested. The online
`expo install --check` also flagged newer compatible versions of four previously
pinned packages (`expo`, `expo-router`, `expo-splash-screen`, `jest-expo`); this
feature does not upgrade the existing Expo foundation.

## Brand assets

`assets/3x/` and `assets/SVG/` hold the same four wordmark variants in their
original formats. The auth header uses the navy/orange PNG on the light theme
and the white/orange PNG on the dark theme, following the existing appearance
preference. The navy/outlined and white variants are retained for future use.

Native launch screens pair `assets/2x/splash-screen-light.png` (white) and
`assets/2x/splash-screen-dark.png` (navy) with the OS appearance at process
launch, before the app can read a saved preference. The Expo splash plugin fits
the full composition on iOS using its legacy fullscreen option. Android's OS
launch screen shows the same portrait artwork inset in its centered icon area;
it cannot use that artwork as a full-screen backdrop.

The supplied art contains no dedicated favicon or Android/iOS launcher icon.
Those settings are unchanged rather than substituting a wordmark or splash.

## Organization

```text
frontend/
  app/                    Expo Router public auth flows and protected shell routes
  assets/                 Original wordmark and splash artwork
  components/             App providers and shared screen container
  features/auth/          Forms, auth screens, API contract, session and token storage
  features/profile/       Authenticated profile reads and name editing
  features/shell/         Shared layout, navigation and institution context
  hooks/                  Shared hooks (reserved)
  services/               Axios client and consistent API errors
  constants/              Environment configuration
  types/                  Shared environment declarations
  utils/                  HTTP(S) API URL validation
  tests/                  Navigation, API, environment and form tests
  app.json                Expo platform and Router configuration
  babel.config.js         Expo and NativeWind presets
  metro.config.js         Expo Metro with NativeWind
  tailwind.config.js      NativeWind v4 / Tailwind CSS v3 configuration
  global.css              Tailwind directives imported by the root layout
  nativewind-env.d.ts      NativeWind React Native type extensions
  tsconfig.json           Strict TypeScript and @/ path alias
  jest.config.js          jest-expo configuration
  .env.example            Public configuration template
  package.json
  package-lock.json
```

Reserved directories contain only `.gitkeep` files. Application dependencies,
configuration and code stay inside `frontend/`; backend communication uses APIs.

`AppProviders` creates one QueryClient per mounted application and retains it
across renders. Queries have a 30-second stale time and one retry; auth mutations
disable retries and offline queuing. Server state belongs in TanStack Query, and client
state uses React state/Context. No extra state library is installed.

NativeWind 4.2.7 uses Tailwind CSS 3, the `nativewind/babel` **preset**, and
`withNativeWind` around Expo's Metro configuration. Do not mix this configuration
with NativeWind v5 / Tailwind CSS 4 instructions. Auth controls use the established
semantic palette and bundle only the Sora and DM Sans faces they use via `expo-font`.

Current setup references:

- [Expo Router installation](https://docs.expo.dev/router/installation/)
- [Expo Router testing](https://docs.expo.dev/router/reference/testing/)
- [Expo environment variables](https://docs.expo.dev/guides/environment-variables/)
- [NativeWind v4 installation](https://www.nativewind.dev/docs/getting-started/installation)

## Historical foundation verification

Verified on November 21, 2026, using Windows, Node.js 24.14.1 and npm 11.11.0:

| Executed check | Result |
| --- | --- |
| `npm install` | Dependencies installed and lockfile created |
| `npx expo install expo-system-ui` | SDK-compatible native dependency installed |
| `npm run typecheck` | Passed with strict TypeScript |
| `npm test` | 19 tests passed across 5 suites |
| `npx expo install --check` | Dependencies match the SDK |
| `npx expo-doctor --verbose` | 20/20 checks passed; an initial network failure cleared on retry |
| `npm run web -- --localhost --port 8081 --clear` | Server started; `/` and `/verify` returned HTTP 200 and rendered both screens |
| `npx expo export --platform all` | Web static pages/CSS and Android/iOS Hermes bundles exported successfully |

The exported HTML contains both navigation links, and the web stylesheet contains
the NativeWind typography, background and responsive width utilities used by the
screens. The verification development server was stopped after its checks.

Android and iOS **device startup** was not verified: `adb devices -l` reported no
connected devices and `emulator -list-avds` listed no configured emulators. A
local iOS simulator is unavailable on Windows. Successful native bundle export
does not substitute for device testing.

Automatic approval review rejected the headless Edge launch with "blocked by
policy" and supplied no further reason. Browser rendering and visual inspection
were unverified in that earlier run; the authentication verification above
includes a browser run of the exported screens.

`npm audit` reports 22 moderate advisories in the Expo/Jest dependency tree, with
no high or critical advisories. SDK-compatible versions are retained; the
suggested automated remedies would downgrade Expo or Jest. Review compatible
upstream fixes as they become available.
