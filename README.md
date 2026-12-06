# Billio — Project Overview

A mobile application for scanning cash receipts, tracking spending, splitting bills and keeping loyalty cards.

---

## Download the APK

```
APK download link: https://expo.dev/accounts/dhristov95/projects/billio/builds/cc5c75b0-ca81-46b2-88ab-517217ea7702
```

**How to get it**

1. Download or click install and scan the QR code with your phone camera.
2. Tap the link that appears and wait for the download.
3. Click install or open **Files** → **Downloads** and tap the file.
4. If the phone asks, allow the install and tap **"Install anyway"**.


## 1. Project Overview

**Application Name:** Billio

**Application Category / Topic:** Finance — personal expense tracking, loyalty cards and bill splitting

**Main Purpose:**
Billio replaces the paper wallet full of cash receipts. The user photographs a receipt and the app reads the store, date, every item, price, discount and category automatically, so the purchase can be checked and saved in a few seconds. After that the user sees exactly how much was spent and for what, in any chosen period, and can split a bill between friends line by line. Loyalty cards (Lidl, Kaufland, petrol stations, sport chains…) live in the same place and are shown as a real scannable barcode at the checkout.

---

## 2. User Access & Permissions

### Guest (Not Authenticated)

An unauthenticated user sees only the **Welcome** screen. It shows the app logo, the tagline and four feature cards ("Снимаш бележката", "Виждаш къде отиват парите", "Делиш сметката с приятели", "Всички карти в телефона"), plus two actions:

- Available screens or actions:
  - "Създай безплатен профил" → Registration screen
  - "Вече имам профил" → Login screen
- No receipts, cards, statistics or profile data are reachable without an account.

### Authenticated User

- **Main sections / tabs (5 bottom tabs):**
  1. **Начало** — month spending, budget progress, search, list of recent purchases, "Сканирай" and "Ръчно" buttons
  2. **Статистика** — spending for a chosen period, categories, weekdays, top stores, most expensive items
  3. **Хора** — people and groups for bill splitting, with a per-person total
  4. **Карти** — loyalty card wallet
  5. **Профил** — avatar, personal data, budget and savings goals, achievements, sign out

- **Details screens:**
  - `ReceiptDetails` — one purchase: total, savings, item lines, "Кой колко дължи", attached photo
  - `CardDetails` — one loyalty card with a large barcode/QR on white background
  - `SplitBill` — assign each item line to one or more people and see who owes how much
  - `People` — manage people and groups
  - `ScanReceipt` / `ScanCard` — camera screens

- **Create / Edit / Delete actions:**
  - Receipts: create (photo scan, fiscal QR, or manual), edit any field and every item line, delete
  - Item lines: add, edit name/quantity/price/discount/category, remove
  - Loyalty cards: add by scanning or typing, edit, delete
  - People and groups: add, rename, change members, delete
  - Profile: edit name, avatar, city, phone, monthly budget, savings goal
  - Bill splitting: choose participants and assign lines

---

## 3. Authentication & Session Handling

### Authentication Flow

1. **When the app starts**, `AuthProvider` asks the Supabase client for the current session. If the network is unavailable, it falls back to the login saved on the phone (`readStoredSession()`). While this happens a loading screen is shown.
2. **Authentication status is checked** through `supabase.auth.getSession()` plus an `onAuthStateChange` subscription. `RootNavigator` reads `session` and `initializing` from the auth context and renders either the auth stack or the main tabs. An `AppState` listener starts/stops token auto-refresh when the app goes to the background/foreground.
3. **On successful login or registration** the session is stored and `onAuthStateChange` fires, so the navigator switches to the main tabs automatically — no manual redirect. Registration creates the profile row through a database trigger (`handle_new_user`).
4. **On logout** the user taps "Изход от профила" in the Profile tab, confirms in an alert, and `signOut({ scope: 'local' })` is called. A `manualSignOut` ref marks this as a real sign-out, the session state is cleared and the app returns to the Welcome screen. Any other session loss (for example no internet) is _not_ treated as a sign-out — the app keeps the saved login instead.

### Session Persistence

- The session is stored in **Expo SecureStore** (encrypted, device-bound). Because SecureStore allows only ~2 KB per value, the token is split into 1800-character chunks (`key_0…key_n` + a counter) and reassembled on read.
- **Automatic login after restart:** on the next launch `getSession()` returns the stored session; if it cannot be refreshed offline, `readStoredSession()` reads the same SecureStore entry through the Supabase storage key, so the user stays logged in without internet.
- The user id used by every data call comes from the live session first and from the stored session second, which is what makes offline reads work.

---

## 4. Navigation Structure

### Root Navigation Logic

Navigation is split by a single condition in `RootNavigator`:

- `initializing` → full-screen `Loading`
- `session` exists → one screen, `Main` (the tab navigator)
- no session → native stack with `Welcome`, `Login`, `Register`

### Main Navigation

- **5 bottom tabs** (`createBottomTabNavigator`): Начало, Статистика, Хора, Карти, Профил.
- Each tab has an emoji icon inside a rounded pill that fills with a soft blue when active.
- The tab bar height is `62 + safe-area bottom inset`, so on phones with a gesture line or on-screen navigation buttons the tabs stay tappable.

### Nested Navigation

- **Yes — stacks inside tabs:**
  - `ReceiptsTab` → `ReceiptsStack` (native stack): `ReceiptsList`, `ReceiptDetails`, `ReceiptForm`, `SplitBill`, `People`, `ScanReceipt`
  - `CardsTab` → `CardsStack` (native stack): `CardsList`, `CardDetails`, `CardForm`, `ScanCard`
  - `StatsTab`, `PeopleTab`, `ProfileTab` are single screens with a normal header

---

## 5. List → Details Flow

### List / Overview Screen

- **Начало (receipts):** a `FlatList` of the user's purchases, newest first. Each row shows the category icon and colour, store name, date, item count, total and saved amount. Above the list is a header with the month total, budget progress bar, "Сканирай" / "Ръчно" buttons and a search box that filters by store name. Pull-to-refresh reloads the data.
- **Карти:** a stacked deck of loyalty cards (`LoyaltyCard`), each rendered as a real card with the brand colour.
- **Interaction:** tap a row/card, type in the search field, drag down to refresh, long-press a person in the "Хора" tab to delete them.

### Details Screen

- **Navigation is triggered** by `navigation.navigate('ReceiptDetails', { id: item.id })` from a list row, and `navigation.navigate('CardDetails', { id: item.id })` from a card.
- **Route parameters:** only the record `id`. The screen then loads the full object itself (`getReceipt(id)` / `getCard(id)`), so a details screen never depends on data passed through the navigator. `ReceiptDetails` additionally loads the attached photo URL and the split participants, and sets the header title to the store name.

---

## 6. Data Source & Backend

- **PostgreSQL** tables, all protected by row-level security so a user only ever sees their own rows:
  `receipts`, `receipt_items`, `loyalty_cards`, `profiles`, `split_people`, `split_groups`, `split_group_members`, `receipt_participants`
- **Storage:** a private `receipts` bucket; every photo is uploaded under a folder named with the owner's user id.
- **Auth:** email + password, with the session kept in SecureStore.
- **AI receipt reading:** a server route on the published web project (`POST /api/public/scan-receipt`) receives the photo as base64 together with the user's bearer token and returns store, date, time, total, discounts and item lines.
- **Offline layer on top:** every read is wrapped in `withCache` (last result saved in AsyncStorage), and every write goes through an offline queue that is flushed when the connection returns.

---

## 7. Data Operations (CRUD)

### Read (GET)

- `listReceipts()` — home list; `getReceipt(id)` — details; `receiptsInPeriod(from, to)` — statistics; `allTimeSummary()` — profile totals; `listCards()` / `getCard(id)` — wallet; `getProfile()` — profile; `listPeople()`, `listGroups()`, `getParticipants(id)`, `splitReceipts()` — splitting.
- Each read is cached per user id; on a network failure the cached copy is returned instead of an error.

### Create (POST)

- **Receipt:** "Сканирай" → photo → AI reads it → the form is pre-filled → the user checks/edits → "Запиши покупката". Or "Ръчно" for a blank form, or a fiscal QR scan that pre-fills store number, date, time and total.
- **Card:** "Сканирай" the barcode with the camera, or "Ръчно" and type the number.
- **Person / group:** type a name in the "Хора" tab or on the split screen.
- Ids are generated on the phone (`uuid()`), which is what allows a record to be created offline.

### Update / Delete (Mutation)

- **Both are implemented.** Receipts and cards are saved with `upsert` (create + update in one call); item lines are replaced on every save; people, groups and split assignments are updated or deleted.
- **UI update after the change:** the screen calls `navigation.goBack()` / `popToTop()` and the list reloads on focus (`useFocusEffect`). When the change was made offline, the cached list is patched in place (`patchCache`) so the new or removed item appears immediately, and the queued operation is sent later by `flushQueue()` — on app start, when the app returns to the foreground, and every 30 seconds.

---

## 8. Forms & Validation

### Forms Used

1. **Login** — email, password
2. **Registration** — full name, email, password, repeat password
3. **Receipt form** (create/edit) — store, date, time, main category, paid by card, item lines (name, quantity, unit price, discount, category, assigned people), split participants, notes, photo
4. **Card form** (create/edit) — store/chain, card name, code, code type, colour, notes
5. **Profile edit** — avatar, name, city, phone, monthly budget, savings goal
6. **Person / group forms** — person name, group name + member selection
7. **Search fields** — receipts by store, cards by brand

### Validation Rules

- **Email (login and registration):** required, must match `^[^\s@]+@[^\s@]+\.[^\s@]+$` — "Невалиден имейл".
- **Password (registration):** required, minimum 6 characters, must contain at least one digit, must contain at least one letter — three separate messages.
- **Repeat password:** required and must equal the password field — "Паролите не съвпадат".
- **Full name:** required, minimum 2 characters.
- **Store (receipt):** required, minimum 2 and maximum 60 characters.
- **Item line:** name required; quantity must be a number greater than 0; price required and not negative.
- **Total (when there are no item lines):** must be a number greater than 0 — "Въведете сума или добавете артикули".
- **Card code:** required, minimum 4 characters, only Latin letters/digits/symbols (`^[\x20-\x7E]+$`).
- **Card name:** optional, maximum 40 characters (the store name is used when it is empty).
- **Profile phone:** optional, but if filled it must match `^[+\d\s-]{6,20}$`; name must be at least 2 characters.

Every error is shown under its field in red, and a failed save shows an alert with the server message.

---

## 9. Native Device Features

**Used native features:** Camera / Image Picker, barcode & QR scanning, screen brightness, sharing, on-screen capture, secure storage, local storage, native date picker, keyboard handling.

**Usage description:**

- **Camera / Image Picker (`expo-camera`, `expo-image-picker`)** — used in `ScanReceiptScreen`, `ScanCardScreen` and the receipt form. The user photographs a receipt (or picks it from the gallery); the image is sent to the AI reader, which returns the item lines. The same camera scans the fiscal QR code at the bottom of a Bulgarian receipt (`50163145*0012345*2026-11-09*19:25:10*23.45`) and the barcode of a loyalty card (`ean13`, `code128`, `code39`, `upc_a`, `qr`, `pdf417`, `datamatrix`). Permission is requested before use and a clear "Нужен е достъп до камерата" screen with a "Разреши" button appears when it is denied.
- **Screen brightness (`expo-brightness`)** — on the card details screen the brightness is set to maximum so the cashier can scan the code, and the previous value is restored when the screen is left.
- **On-screen capture + sharing (`react-native-view-shot`, `expo-sharing`, React Native `Share`)** — the whole receipt (store, date, total, savings, every line, "Кой колко дължи") is rendered to a PNG and opened in the system share sheet (Viber, WhatsApp, gallery), or shared as plain text.
- **Secure storage (`expo-secure-store`)** — keeps the auth session encrypted on the device.
- **Local storage (`@react-native-async-storage/async-storage`)** — holds the read cache and the offline write queue.
- **Native date picker (`@react-native-community/datetimepicker`)** — for the purchase date and the custom statistics period, with `maximumDate` set to today.
- **Keyboard controller (`react-native-keyboard-controller`)** — every form scrolls so the focused field stays above the keyboard.

---

## 10. Typical User Flow

1. The user opens the app, registers with name, email and password (or logs in), and lands on **Начало**.
2. Back from the shop they tap **Сканирай**, photograph the receipt and wait a few seconds; Billio fills in the store, date, every article, price, discount and category. They tap a line to fix one price, see the warning if the sum does not match the printed total, and press **Запиши покупката**.
3. They open **Статистика**, choose "Този месец" and see the total, the average per receipt, the money saved from discounts, the split by category, the busiest weekdays and the top stores.
4. On the receipt they tap **Раздели сметката**, pick the people (or a group such as "Съквартиранти"), assign a few lines to one person and the rest to everyone, then press **Сподели** or **Снимка** to send the bill to the group chat.
5. At the checkout they open **Карти**, tap the Lidl card, the screen brightens and the barcode is shown for scanning.

---

## 11. Error & Edge Case Handling

- **Authentication errors:** a wrong password is translated to "Грешен имейл или парола." and shown under the form; a missing session in a data call throws "Не сте влезли в профила си."; a lost token for the AI call asks the user to sign in again. A session loss caused by no internet is _not_ treated as a sign-out — the saved login is restored instead.
- **Network / data errors:** reads fall back to the last cached copy, so the app still opens offline; writes are queued on the phone and retried automatically, and the UI is updated optimistically in the meantime. A failed save shows an alert with the real message; a failed load shows an `ErrorView` with a retry button. The Supabase client gives up after 10 seconds so a weak signal falls back quickly instead of hanging.
- **Empty or missing data states:** the receipts list shows "Още няма покупки" (or "Няма съвпадения" when a search returns nothing), the wallet shows "Портфейлът е празен", statistics show "Няма покупки за периода", the people tab shows "Още няма хора". A receipt without item lines shows "Няма въведени артикули." and its total is split equally between the participants.
- **AI reading failures:** if the photo cannot be read, the user gets an alert with the reason and two choices — "Ръчно" (open a blank form with the photo already attached) or "Нова снимка".
- **Data consistency:** when the sum of the read lines differs from the printed total by more than 0.05 €, the form warns which amount was printed and asks the user to check a line or a discount. Dates in the future are rejected by the picker, and a scanned date that is not a valid `YYYY-MM-DD` is replaced with today.
- **Permissions:** camera and photo-library permissions are requested before use, with a message pointing to the phone settings when they are denied.

---

## Run the app locally

1. Install **Node.js LTS** and the **Expo Go** app on the phone.
2. Unzip the project and open a terminal in its folder.
3. Create `.env` as a copy of `.env.example`. For receipt-photo reading set `EXPO_PUBLIC_API_URL`.
4. Run `npm install` in terminal.
5. Run `npx expo start` in terminal.
6. Scan the QR code with Expo Go (Android).

Changes in `.env` need a restart: `npx expo start -c`.

## Project structure

src/
  components/   UI kit, Barcode (EAN-13 / Code 128 / QR), LoyaltyCard, Avatar, SplitPeople
  context/      AuthContext (session, sign in / sign up / sign out)
  lib/          supabase client, api.js (CRUD + AI reading), cache.js, offline.js, exportBill.js
  navigation/   RootNavigator (auth stack + 5 tabs + nested stacks)
  screens/      auth, receipts, stats, cards, split, profile
  theme.js      blue palette, shadows, per-person colours
  utils/        categories, brands, formatting, fiscal QR parsing, split math
assets/         icon, adaptive icon, splash, favicon
supabase/schema.sql   database schema and RLS policies
eas.json        build profiles
