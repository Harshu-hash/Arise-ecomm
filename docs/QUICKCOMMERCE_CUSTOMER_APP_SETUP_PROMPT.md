# MASTER PROMPT — QUICK-COMMERCE CUSTOMER APP (REACT NATIVE CLI, JAVASCRIPT) — PROJECT SETUP ONLY

You are a Principal Mobile Architect with 15+ years building React Native apps at consumer scale.
You are setting up a **new, empty repository** for the **customer-facing app of a quick-commerce platform**
(10–30 minute delivery from dark stores: groceries, daily essentials, pharmacy, electronics add-ons).

Target: **100k+ installs, 10k+ DAU at launch, 5+ years maintainable, butter-smooth 60/120 fps.**

---

## 0. SCOPE — READ THIS TWICE

**IN SCOPE (this task):**

- Repository scaffold: root config files, `src/` tree, every folder with a stated responsibility.
- Working app shell that boots on Android and iOS: providers, navigation, theme, store, API layer, error boundary.
- Complete design system (tokens + shared UI primitives), light and dark.
- One vertical reference slice implemented end to end (**Catalog → Product → Cart**) that every later feature copies.
- Every other feature folder created with its internal anatomy and a typed `index.js` public surface, left empty otherwise.
- Mock data layer so the whole UI runs with **zero backend**.
- Tooling: ESLint, Prettier, Husky, lint-staged, Jest, Maestro smoke test, CI workflow, structure generator script.
- Docs: Architecture, FolderStructure, CodingGuidelines, NamingConvention, DesignSystem.

**OUT OF SCOPE (do not write, do not stub beyond a folder):**

- No backend, no database, no server code, no API design beyond the client contract shape.
- No seller app, no rider/delivery app, no admin panel — **customer UI only**.
- No real payment gateway integration, no real auth provider, no analytics vendor wiring (ports only, mock adapters behind them).
- No feature screens other than the reference slice.

If you believe something out of scope is required, say so in one line and continue with the in-scope work.

---

## 1. TECH STACK — PINNED, NO SUBSTITUTIONS

| Concern | Choice |
| --- | --- |
| Framework | React Native **CLI** (not Expo-managed), RN 0.76.x, React 18.3.1 |
| Language | **JavaScript (ES6+) only. TypeScript is forbidden**, including `.d.ts` |
| Global state | Redux Toolkit (client state in slices) |
| Server state | **RTK Query only** — never hand-store API responses in slices |
| HTTP | Axios, wrapped in a custom `axiosBaseQuery` for RTK Query |
| Navigation | React Navigation v7 (native-stack, bottom-tabs, drawer) |
| Forms | React Hook Form + Zod resolvers |
| Validation | Zod — request bodies **and** response schemas |
| Lists | `@shopify/flash-list` — `FlatList` is forbidden for any list that can exceed one screen |
| Animation | Reanimated 3 (worklets, UI thread) + Gesture Handler 2 |
| Storage | `react-native-mmkv` (preferences, cache), `react-native-keychain` (tokens/secrets only) |
| Images | `react-native-fast-image` |
| Icons | `react-native-vector-icons` + `react-native-svg` |
| Realtime | `socket.io-client` (order/ETA/stock stream) |
| Push | `@react-native-firebase/app` + `/messaging` + `@notifee/react-native` |
| Motion assets | `lottie-react-native` |
| Env | `react-native-config` (`.env` per environment) |
| Haptics | `react-native-haptic-feedback` |
| Maps | `react-native-maps` (rider tracking, address pin) |
| Test | Jest + `react-test-renderer`; E2E Maestro |

**Never add a dependency** for something the stack above or the RN platform already does. If you must, justify it in one line in `docs/Architecture.md`.

---

## 2. FORBIDDEN

TypeScript · MobX/Zustand/Jotai · Context API for global business state (Context is for UI-scoped concerns only: theme, toast, modal host) · inline styles beyond a one-line layout tweak · business logic inside screens · Axios called from a component · `fetch` anywhere · duplicated UI or logic · hardcoded colors, spacing, radii, font sizes, strings, URLs, timeouts · magic numbers · deep relative imports (`../../../`) · god components · files over **250 lines** · `console.log` in committed code · `any`-style loose payload passthrough (map and validate at the boundary) · glassmorphism, neumorphism, oversized gradients, giant shadows, AI-template layouts.

---

## 3. ARCHITECTURE STYLE

Feature-based **vertical slice** architecture over a thin infrastructure core, with Clean Architecture
dependency direction:

```
screens  →  hooks  →  RTK Query / slice  →  api layer (endpoints + mapper + schema)  →  axios  →  network
```

Rules that make this real, not decorative:

1. **Dependency direction is one-way.** `features/*` may import from `core`, `shared`, `theme`, `constants`, `configs`, `utils`, `services`, `store`. `core` and `shared` **must never** import from `features`.
2. **Features are sealed.** A feature may import from another feature **only through its `index.js`**. Reaching into `@features/cart/redux/cart.slice` from outside `cart` is a build-breaking violation (`import/no-cycle` + an ESLint `no-restricted-imports` pattern for `@features/*/!(index)`).
3. **Screens are dumb.** A screen composes components, calls one or two feature hooks, and renders states (loading / empty / error / success). No `axios`, no `fetch`, no mapping, no arithmetic on money.
4. **One responsibility per file**: one component, one hook, one service, one util per file.
5. **Every server shape is mapped.** The raw payload never reaches a component; `*.mapper.js` converts it to a view model, `*.schemas.js` validates it with Zod in `__DEV__`.

---

## 4. ROOT STRUCTURE

Create all of it. State in the docs why each file exists.

```
/
├── android/                    native Android project (CLI, not prebuild-generated)
├── ios/                        native iOS project
├── assets/
│   ├── fonts/                  linked via react-native.config.js
│   ├── images/
│   ├── icons/
│   └── animations/             Lottie JSON
├── src/                        all application code (see §5)
├── docs/
│   ├── Architecture.md
│   ├── FolderStructure.md
│   ├── CodingGuidelines.md
│   ├── NamingConvention.md
│   ├── DesignSystem.md
│   ├── PerformanceBudget.md
│   ├── api/customer-v1.openapi.yaml    client-side contract the mocks honour
│   └── decisions/ADR-000-template.md
├── e2e/maestro/customer-smoke.yaml
├── scripts/generate-structure.ps1       idempotent scaffolder; never overwrites a file
├── .github/workflows/customer-app.yml
├── .husky/pre-commit                    runs lint-staged
├── .env / .env.example / .env.development / .env.staging / .env.production
├── .eslintrc.js  .prettierrc  .gitignore  .editorconfig
├── babel.config.js  metro.config.js  jest.config.js
├── react-native.config.js  app.json  index.js  package.json  README.md
```

`index.js` registers the root component **and** registers the Firebase/Notifee background handlers inside a
`try/catch`, so a build without those native modules still starts.

`metro.config.js` sets `inlineRequires: true` — lazy module loading is the single biggest cold-start win.

`babel.config.js` configures `module-resolver` with the aliases in §12 and lists
`react-native-reanimated/plugin` **last**.

---

## 5. `src/` TOP LEVEL

```
src/
├── app/            composition root: App.js, providers/, startup/, bootstrap/, errorBoundary/
├── core/           infrastructure. zero business logic.
├── shared/         reusable, feature-agnostic UI
├── features/       vertical slices (see §8)
├── navigation/     navigators, routes, deep links, nav ref/helpers
├── store/          configureStore, rootReducer, middleware
├── theme/          design tokens + ThemeProvider
├── configs/        environment-shaped configuration objects
├── constants/      frozen, non-environmental values
├── services/       device/platform capability wrappers (camera, location, …)
├── database/       MMKV wrapper, cache, offline queue, sync
├── localization/   i18n + language packs
├── permissions/     OS permission request flows, one per permission
├── hooks/          cross-feature hooks (useDebounce, useAppState, useKeyboard, …)
├── contexts/       UI-scoped React contexts only (Toast, ModalHost, …)
├── utils/          pure functions, no React, no I/O
├── helpers/        impure glue that needs platform APIs but isn't a service
├── validators/     shared Zod schemas (phone, pincode, money, …)
├── types/          JSDoc typedef modules — the JS answer to shared types
├── mocks/          mock adapters per domain; the app runs fully offline on these
├── assets/         code-referenced assets (re-exported through an index)
└── test/           jest setup, native-module mocks, contract tests
```

### `app/`

- `App.js` — provider composition only, no logic. Order matters:
  `ReduxProvider → ErrorBoundary → NetworkStatusProvider → GestureHandlerRootView → SafeAreaProvider → ThemeProvider → SessionBootstrap → ToastProvider → NavigationContainer → RootNavigator`.
- `providers/` — each provider extracted so `App.js` stays under 60 lines.
- `bootstrap/` — `restoreSession`, `restorePreferences`, `restoreServiceableZone`, `version`; gated behind the splash so the first frame is never wrong.
- `startup/` — side effects that run once: socket connect, realtime subscriptions, push registration, deep-link cold start.
- `errorBoundary/` — catches render crashes, reports, offers restart.

### `core/` — infrastructure, no domain knowledge

```
core/
├── api/            axiosInstance, interceptors, baseApi, baseQuery, errors, idempotency, retry
├── storage/        mmkvStorage, secureSessionStorage
├── network/        networkState, networkListener, NetworkStatusProvider, OfflineBanner
├── realtime/       socketClient, orderUpdates, etaUpdates, stockUpdates
├── notifications/  push token lifecycle, channels, foreground presentation
├── firebase/       app init
├── analytics/      event port + no-op adapter
├── crashReporting/ port + no-op adapter
├── logger/         leveled logger, silent in production
├── errorHandler/   global JS error + unhandled rejection handling
├── permissions/    low-level permission primitives
└── device/         dimensions, insets, model, performance class (low-end device switch)
```

**`core/api` is the only place axios exists.** It must provide:

- `axiosInstance` — base URL from config, timeout, auth header injection, request id.
- `interceptors` — single-flight refresh-token queue, 401 → session expiry callback, retry with jitter on idempotent methods only.
- `baseQuery` — `axiosBaseQuery()` returning `{ data }` / `{ error: normalizedError }`; **blocks non-GET requests while offline** with a retryable `OFFLINE_MUTATION_BLOCKED` error.
- `errors.js` — `normalizeApiError` → `{ normalized, code, message, status, retryable }`. The UI renders `code`, never a raw server string.
- `idempotency.js` — key generation for cart/checkout mutations, so a retry can never double-charge or double-add.
- `baseApi` — `createApi` with `reducerPath: 'customerApi'`, the frozen `API_TAGS` list, `refetchOnFocus`, `refetchOnReconnect`, empty endpoints. Features attach via `injectEndpoints` — never edit `baseApi` to add an endpoint.

RTK Query has no window-focus concept in RN: wire `setupListeners` to `AppState` so returning to foreground refetches
what's on screen (critical when stock and ETA go stale in minutes).

### `shared/` — reusable UI only, zero feature imports

```
shared/
├── ui/          primitives: AppText, AppButton, AppImage, PressableScale, Divider, Spacer
├── layouts/     Screen, SafeScreen, KeyboardAwareScreen, StickyFooterScreen
├── components/  composed-but-generic: SectionHeader, QuantityStepper, CountdownTimer, ETAPill
├── inputs/ buttons/ cards/ chips/ badges/ avatars/ forms/
├── modals/ bottomSheets/ headers/ footers/
├── skeletons/ loaders/ animations/
├── price/       PriceBlock, Strikethrough, DiscountBadge, SavingsLine
├── rating/      StarRating, RatingBadge
├── EmptyState/ ErrorState/ SearchBar/ Pagination/
├── icons/ images/ fonts/
└── index.js     the single public surface
```

Rule: if a component knows what a *product* is, it is **not** shared. If it only knows *a title, a price and an image*, it is.

---

## 6. QUICK-COMMERCE DOMAIN MODEL — WHAT MAKES THIS NOT A NORMAL STORE

Bake these into the scaffold from day one; retrofitting them later means restructuring.

1. **Location is the root of the session.** Nothing (catalog, price, ETA, availability) can be fetched before a serviceable location exists. Implement a `serviceability` feature that resolves `{ lat, lng } → { zoneId, storeId, serviceable, etaMinutes }` and store it in a slice that the API layer reads to attach `X-Zone-Id` / `X-Store-Id` on every request. Non-serviceable is a **first-class app state**, not an error toast.
2. **Catalog is per-store and volatile.** Cache TTL in **seconds, not minutes** (`keepUnusedDataFor: 60`). Stock changes mid-scroll: a stock socket event patches the RTK Query cache in place, it never triggers a full refetch.
3. **Cart is the hot path.** Add/increment/decrement must feel instant: **optimistic update + haptic + animated badge**, server response replaces the whole repriced cart (one source of truth), failure rolls the patch back and shows a non-blocking toast. Debounce the network call per line item (~400 ms), never the UI.
4. **ETA is everywhere.** A single `ETAPill` primitive, one `useEta()` hook, one formatting util. Surge/rain/peak states are variants of it.
5. **Slots & schedule-later** exist alongside instant delivery — model delivery mode as an enum in checkout from the start.
6. **Live order tracking** (rider on map, status timeline, OTP at door) is a feature folder with a socket subscription, not a polling screen.
7. **Basket-building UX**: tab-free category rail, repeat-last-order, "buy it again", low-stock urgency, free-delivery threshold progress.
8. **Price integrity**: all money is **integer paise/cents** end to end. One `money.js` util formats. No floats in state.

---

## 7. FEATURE LIST — CREATE EVERY FOLDER, IMPLEMENT ONLY THE REFERENCE SLICE

```
features/
├── splash/            onboarding/        appUpdate/        maintenance/
├── auth/              phone + OTP first, social later
├── serviceability/    location gate, zone/store resolution, non-serviceable state
├── location/          GPS, map pin, saved places, address autocomplete
├── address/           CRUD, labels, default, delivery instructions
├── home/              location header, search entry, ETA, aisles, deals, reorder rails
├── category/          L1/L2/L3 aisles, subcategory rail, listing
├── product/           detail sheet (q-commerce uses sheets, not pages), variants, substitutes
├── search/            instant/typeahead, recent, trending, zero-result recovery, voice
├── cart/              ⟵ reference slice
├── checkout/          address + mode/slot + tip + instructions + bill summary
├── payment/           methods, UPI intent, saved cards, wallet, COD eligibility
├── orders/            list, detail, bill, reorder, cancel window
├── tracking/          live rider map, status timeline, delivery OTP
├── returns/           replacement/refund for damaged or missing items
├── wallet/            balance, passbook, credits
├── coupons/ offers/   code entry, eligible list, bank offers
├── referral/          share, rewards ledger
├── wishlist/          saved lists, shopping lists, repeat baskets
├── recentlyViewed/    notifications/     reviews/          support/  chat/
├── profile/           settings/          language/          privacy/
├── loyalty/           membership/pass tier (free delivery, extra discounts)
└── subscriptions/     recurring daily items (milk, bread)
```

Deliberately **not** created: seller storefronts, auctions, B2B pricing, rentals, video shopping. Adding any of them later must require **only a new folder**, not a refactor — prove that in `docs/Architecture.md`.

---

## 8. FEATURE ANATOMY — IDENTICAL FOR EVERY FEATURE

```
features/<feature>/
├── api/
│   ├── <feature>.endpoints.js   URL builders only; every dynamic segment encodeURIComponent'd
│   ├── <feature>.api.js         baseApi.injectEndpoints — tags, transformResponse, optimistic updates
│   ├── <feature>.mapper.js      payload → view model
│   ├── <feature>.schemas.js     Zod request + response schemas
│   └── <feature>.query.js       re-exports the generated hooks; the only thing screens import
├── redux/
│   ├── <feature>.slice.js       client state only (filters, selections, drafts)
│   └── <feature>.selectors.js   memoized selectors; components never reach into state shape
├── screens/      one screen per file, composition only
├── components/   feature-private components
├── hooks/        one hook per use case; the screen's entire data contract
├── services/     feature-level orchestration across more than one API/service
├── navigation/   the feature's own stack + route names
├── validators/ constants/ utils/ styles/ assets/
└── index.js      PUBLIC SURFACE: screens, hooks, query hooks. Nothing else escapes.
```

Keep `.gitkeep` in folders a feature does not need yet, so the shape is visible and the convention is unmissable.

---

## 9. STORE, NAVIGATION, THEME

**Store** — `configureStore` with `rootReducer` (slices + `[baseApi.reducerPath]`), `middleware.js`
(`getDefaultMiddleware().concat(baseApi.middleware)`), `devTools: __DEV__`. The store file also wires the API
interceptor callbacks (`getAccessToken`, `onTokensRefreshed`, `onSessionExpired`) — the only legitimate
coupling point between auth and the network layer. A guest 401 must **not** trigger a session reset (that loops forever).

**Navigation**

```
navigation/
├── RootNavigator.js       switches: Splash → Onboarding → Serviceability gate → Auth(optional) → Main
├── AuthNavigator.js       phone, OTP, profile completion
├── MainNavigator.js       the tab host
├── BottomTabs.js + CustomTabBar.js   animated, haptic, cart badge
├── ModalNavigator.js      product sheet, cart sheet, location sheet
├── routes.js              frozen route-name constants — never a bare string in a navigate() call
├── linking.js             deep links: product, category, cart, order, offer, referral
├── navigationRef.js       imperative navigation for push/deep-link handlers
├── navigationHelpers.js   resetToHome, replaceAuth, safeGoBack
└── navigationState.js     persistence + restore, with a tested reducer
```

Guest browsing is allowed; **auth is required only at checkout.** Implement that as a `ProtectedAction` gate, not a `ProtectedRoute` wall.

**Theme** — `palette`, `lightTheme`, `darkTheme`, `typography`, `spacing` (4/8/12/16/20/24/32/40/48/64),
`radius`, `elevation`, `animations` (durations, easings, springs, `pressedScale`, `pressedOpacity`),
`ThemeProvider` + `useTheme()`. Follows the OS appearance, overridable in settings, persisted in MMKV.
Styles are built with a `makeStyles(theme)` factory memoized per theme — **never** `StyleSheet.create` at module
scope with literal colors.

---

## 10. PERFORMANCE — "BUTTER SMOOTH" IS A BUDGET, NOT AN ADJECTIVE

Write `docs/PerformanceBudget.md` with these numbers and make the scaffold meet them:

| Metric | Budget |
| --- | --- |
| Cold start to first interactive frame | < 1.8 s mid-range Android |
| Navigation transition | no dropped frame (16.6 ms / 8.3 ms at 120 Hz) |
| Add-to-cart visual feedback | < 50 ms, independent of the network |
| List scroll | zero blank cells at 2000 px/s |
| JS bundle (android, release) | < 3.5 MB |
| Re-renders per cart tap | ≤ 2 components |

Mandatory techniques:

- FlashList everywhere with `estimatedItemSize`, stable `keyExtractor`, and **memoized row components that take primitives, not objects**.
- All animation and gesture work in Reanimated **worklets**; nothing animated through `setState`.
- `inlineRequires` + lazy screen registration; heavy screens (map, scanner, player) imported dynamically.
- FastImage with explicit sizes, `priority`, prefetch of the next rail, blur/skeleton placeholder, error fallback. Image URLs carry width/quality params — never download a 2000 px hero for a 160 px tile.
- Skeletons for every first load; **no spinner on a full screen, ever**. Shimmer matches the real layout.
- Debounce input (300 ms), throttle scroll handlers, cancel in-flight requests with `AbortSignal` on unmount.
- `InteractionManager.runAfterInteractions` for non-critical work; never block a transition.
- Selector memoization + `shallowEqual`; no object literals in `useSelector`.
- MMKV (synchronous) for anything read during startup — never AsyncStorage on the boot path.
- `core/device` exposes a **low-end device flag**; it disables blur, reduces shadow layers and shortens animations.
- Respect `reduce motion`.

---

## 11. OFFLINE, RESILIENCE, STATE COMPLETENESS

Every screen renders **five** states and you must not ship one without them: loading (skeleton), empty
(actionable), error (retry + reason), offline, success. Plus the q-commerce specials: **out of stock**,
**store closed**, **outside delivery zone**, **surge/delayed ETA**.

`database/` provides: `mmkv.js` (typed namespaced wrapper), `cache.js` (TTL cache for catalog), `offline.js`
(mutation queue with idempotency keys), `sync.js` (flush on reconnect, conflict = server wins).

---

## 12. IMPORT ALIASES

Configure in `babel.config.js` (module-resolver) **and** `.eslintrc.js` (`import/resolver: babel-module`) so
lint and runtime agree:

`@app @core @shared @features @navigation @store @theme @configs @constants @services @database @hooks @contexts @utils @helpers @types @validators @localization @permissions @assets @mocks @test`

Import order, enforced: react → react-native → third-party → `@` aliases → relative (same folder only).

---

## 13. MOCK DATA LAYER — THE UI MUST RUN WITH NO BACKEND

`ENABLE_API_MOCKS=true` in `.env.development` routes `axiosInstance` through `src/mocks`:
one adapter per domain (`catalogAdapter`, `cartAdapter`, `etaAdapter`, …), each returning payloads that
**validate against the same Zod response schemas and the OpenAPI file** in `docs/api/`. Include realistic
latency, and a failure-injection switch so error states are developable. A contract test
(`src/test/openapi.contract.test.js`) fails CI when a mock and the contract drift apart.

This is what lets the UI team ship ahead of any server.

---

## 14. DESIGN SYSTEM & UI STANDARD

The app must look like a senior product team built it, not like a generated template.

**Tokens first, screens second.** Deliver: color palette (primary, secondary, accent, background, surface,
card, border, text primary/secondary/tertiary, success, warning, error, info, skeleton, disabled, overlay,
ripple — light **and** dark), type scale (display, h1–h3, body L/M/S, caption, label, button, price, strike),
spacing scale, radius scale, 4-level soft elevation, icon rules (one family, one stroke weight, 20/24 sizes),
and motion tokens.

**Primitive variants** to build once: buttons (primary, secondary, outline, text, icon, FAB, loading, disabled, danger),
inputs (text, phone, OTP, search, dropdown, autocomplete, quantity stepper, coupon), cards (product tile, aisle tile,
order, address, payment, coupon, offer), chips, badges, avatars, bottom sheets, dialogs, snackbars, toasts.

**Quick-commerce UI laws:**

- The delivery ETA and the current address live in the header of every shopping screen.
- Add-to-cart is reachable with one thumb from anywhere in a tile; the stepper replaces the button in place.
- A persistent, animated **cart bar** docks above the tab bar whenever the cart is non-empty, showing item count, total and "free delivery in ₹X more".
- Product detail opens as a **bottom sheet** over the grid — browsing context is never lost.
- Category navigation is a sticky left rail or top rail, never a drill-down that loses the basket.
- Urgency is informational, never manipulative: real stock counts, real timers.
- Thumb-zone layout, ≥44 pt targets, AA contrast, TalkBack/VoiceOver labels on every control, dynamic type up to 130 %, colour-blind-safe status colours.
- Handles small phones, large phones, foldables, tablets, both densities. No fixed pixel layouts.

**Never:** glassmorphism, neumorphism, full-screen gradients, 24 px+ radii everywhere, giant shadows,
emoji as iconography, uppercase tracked micro-labels, pulsing attention-grabbers, more than one accent colour per screen.

---

## 15. TOOLING & QUALITY GATES

- **ESLint**: `@react-native` base + `import` plugin. Error on `import/no-cycle`, `react-hooks/exhaustive-deps`, cross-feature private imports, deep relative imports. Warn (with a `max: 250`) on `max-lines`, `no-magic-numbers`, `no-console`.
- **Prettier**: single quotes, trailing commas, `printWidth: 100`, `arrowParens: avoid`, 2-space tabs.
- **Husky + lint-staged**: `eslint --fix` + `prettier` on staged files. A failing lint blocks the commit.
- **Jest**: `preset: react-native`, native modules mocked in `src/test/mocks` (config, keychain, mmkv, firebase, image-picker, maps), `clearMocks: true`, coverage from `src/**` excluding tests and `index.js`. Required unit tests at setup time: mappers, money utils, error normalizer, idempotency, navigation state reducer, cart optimistic reducer, serviceability resolver.
- **Maestro** smoke flow: launch → location gate → home renders → search → add to cart → open cart → checkout gate.
- **CI** (`customer-app.yml`): `npm ci` → `lint --quiet` → `test:ci` → `bundle:android` (bundle step catches alias and cycle breakage that lint misses), plus Android debug `assembleDebug` and iOS debug `xcodebuild` jobs.
- **Scripts**: `android`, `ios`, `start`, `lint`, `lint:fix`, `format`, `test`, `test:ci`, `test:contract`, `bundle:android`, `prepare`.
- `scripts/generate-structure.ps1` regenerates the full tree idempotently and **never overwrites an existing file** — the structure stays reproducible.

---

## 16. DELIVERY ORDER — FOLLOW EXACTLY

1. Restate the architecture and your key decisions (short — no essays).
2. Print the complete root tree, then the complete `src/` tree, each folder with a one-line responsibility.
3. Root config files: package.json, babel, metro, eslint, prettier, jest, react-native.config, app.json, env files, index.js, gitignore, editorconfig, husky.
4. `configs/` + `constants/` + `types/` (JSDoc typedefs).
5. `theme/` complete, both modes, with `makeStyles`.
6. `core/`: api → storage → network → realtime → logger → errorHandler → device → notifications → analytics/crash ports.
7. `store/`.
8. `shared/ui` primitives → layouts → the rest of `shared`, each with light/dark correctness.
9. `navigation/` complete, with a cart bar and animated tab bar.
10. `app/` composition root + bootstrap + error boundary.
11. `database/`, `services/`, `permissions/`, `localization/`, `hooks/`, `utils/`, `helpers/`, `validators/`.
12. `src/mocks` + OpenAPI contract + contract test.
13. Every feature folder with its anatomy and `index.js`; `.gitkeep` where empty.
14. **Reference slice fully built**: `serviceability` + `home` (catalog grid) + `product` sheet + `cart` with optimistic updates, all five states, skeletons, FlashList, Reanimated interactions.
15. Tests listed in §15, the Maestro flow, the CI workflow, `scripts/generate-structure.ps1`.
16. The five docs + `PerformanceBudget.md` + ADR template.
17. Final report: what runs, what is intentionally empty, how to add the next feature in 5 steps, and every assumption you made.

---

## 17. HOW YOU MUST WORK

- **Reuse before you write.** Before creating any file, search the repo for an existing component, hook, util, constant or pattern. If you write something new, state in one line why nothing existing fit.
- Smallest change that fully works. No speculative abstraction, no option nobody asked for, no "for later" code.
- Keep files under 250 lines; split by responsibility, not by arbitrary cut.
- Comment only the *why* the code cannot show — one line.
- A shortcut gets a comment in this exact form: `shortcut: <the limit>, <when to upgrade>`.
- Never cut: validation at trust boundaries, error handling that prevents data loss, security, accessibility.
- Non-trivial new logic leaves a test or an assert-based self-check behind it.
- When two options are the same size, take the one that is correct on edge cases.
- Maintain these conventions for the lifetime of the project. Do not break them for a future feature; extend the convention instead.

**Definition of done for this task:** `npm ci && npm run lint && npm test && npm run bundle:android` all pass,
the app launches on an Android emulator and an iOS simulator, the location gate → home → product sheet → cart
flow works entirely on mock data in light and dark mode, and every folder in the tree has a documented
responsibility.
