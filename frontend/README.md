# Killit frontend

One Expo application for web, Android and iOS. The initial routes are technical
verification screens; they do not require a backend and do not implement product
features.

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
preserved. No request is made while opening the initial screens.

Expo loads `.env` files and inlines direct references such as
`process.env.EXPO_PUBLIC_API_BASE_URL`. Reload the app after changing values.
All `EXPO_PUBLIC_` values are visible in the client bundle: never put credentials
or secrets in them. Actual environment files are ignored by Git.

## Run web

```sh
npm run web
```

Open the local URL printed by Expo. The home screen links to `/verify`, and the
verification screen links back to `/`. Both routes can also be opened directly.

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
The verification screens use a fixed light appearance; `expo-system-ui` supports
this configuration on Android.

## Checks and tests

```sh
npm run typecheck
npm test
npx expo install --check
npx expo-doctor
```

`npm run test:watch` runs Jest in watch mode. Tests use `jest-expo` and React Native
Testing Library 14, which matches Expo Router 58's async testing API. They cover
navigation, direct route startup with providers, environment validation, API
failure handling and the React Hook Form/Zod resolver integration. The styling
test compiles the actual Tailwind configuration and checks NativeWind styles on
the rendered home screen. CSS imports are mocked in Jest, so device/browser
visual checks remain useful in addition to these automated tests.

## Organization

```text
frontend/
  app/                    Expo Router layouts and minimal routes
  assets/                 Static assets (reserved)
  components/             App providers and shared screen container
  features/               Product features (reserved; none created)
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
across renders. Queries have a 30-second stale time and one retry; mutations use
TanStack Query's defaults. Server state belongs in TanStack Query, and client
state uses React state/Context. No extra state library is installed.

NativeWind 4.2.7 uses Tailwind CSS 3, the `nativewind/babel` **preset**, and
`withNativeWind` around Expo's Metro configuration. Do not mix this configuration
with NativeWind v5 / Tailwind CSS 4 instructions. React Hook Form, Zod and
`@hookform/resolvers` are installed and their integration is tested, without
adding application forms or form abstractions.

Current setup references:

- [Expo Router installation](https://docs.expo.dev/router/installation/)
- [Expo Router testing](https://docs.expo.dev/router/reference/testing/)
- [Expo environment variables](https://docs.expo.dev/guides/environment-variables/)
- [NativeWind v4 installation](https://www.nativewind.dev/docs/getting-started/installation)

## Foundation verification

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
remain unverified; web startup, server rendering and export were checked.

`npm audit` reports 22 moderate advisories in the Expo/Jest dependency tree, with
no high or critical advisories. SDK-compatible versions are retained; the
suggested automated remedies would downgrade Expo or Jest. Review compatible
upstream fixes as they become available.
