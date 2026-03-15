# Pangea-Kid / ASCII Terminal Android Apps

A suite of bare-minimal Android apps built with **React Native (Expo)**, styled with a classic **ASCII / DOS terminal** aesthetic.

```
╔══════════════════════════════════════════╗
║         PANGEA TERMINAL SUITE            ║
║         React Native  |  Expo 52         ║
╚══════════════════════════════════════════╝
```

---

## Apps

| App | Description | Status |
|-----|-------------|--------|
| [ascii-calc](#ascii-calc)         | Calculator                   | Complete |
| [ascii-clock](#ascii-clock)       | Clock / Timer / Stopwatch / Alarms | Complete |
| [ascii-notes](#ascii-notes)       | Text editor with file list   | Complete |
| [ascii-tasks](#ascii-tasks)       | To-do list with priorities   | Complete |
| [ascii-files](#ascii-files)       | File system explorer + viewer| Complete |
| [ascii-sysmon](#ascii-sysmon)     | System monitor (battery, storage, network) | Complete |
| [ascii-messenger](#ascii-messenger) | Local messenger UI         | Complete |
| [ascii-contacts](#ascii-contacts) | Device contacts viewer       | Complete |
| [ascii-stocks](#ascii-stocks)     | Stock / ETF / crypto portfolio tracker | Complete |

---

## Design Theme

All apps share the same visual language:

- **Background:** `#0C0C0C` (near-black)
- **Primary text:** `#00FF41` (phosphor green)
- **Accent:** `#FFB000` (amber)
- **Danger:** `#FF3333` (red)
- **Font:** System monospace (`monospace` on Android, `Courier New` on iOS)
- **Borders:** Unicode box-drawing characters (`╔ ═ ╗ ║ ╠ ╚`)

Example header style used across all apps:
```
╔══════════════════════╗
║    ASCII  CALC  v1   ║
╚══════════════════════╝
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- [Expo CLI](https://docs.expo.dev/get-started/installation/): `npm install -g expo-cli`
- [EAS CLI](https://docs.expo.dev/eas/) (for building APKs): `npm install -g eas-cli`
- Android device or emulator

### Run any app (development)

```bash
cd ascii-calc          # or any other app directory
npm install
npx expo start --android
```

### Build APK

```bash
cd ascii-calc
eas build --platform android --profile preview
```

> First time: run `eas login` and `eas build:configure`

---

## Apps Reference

### ascii-calc

Standard calculator with no external dependencies.

**Features:**
- Full arithmetic (+, -, ×, ÷)
- Expression display
- DEL, +/−, %
- Color-inverted press feedback

```
╔══════════════════════╗
║    ASCII  CALC  v1   ║
╠══════════════════════╣
║  expression          ║
║            00000     ║
╠══════════════════════╣
║ AC  +/-  %   /  ║
║  7   8   9   x  ║
║  4   5   6   -  ║
║  1   2   3   +  ║
║ DEL  0   .   =  ║
╚══════════════════════╝
```

---

### ascii-clock

Four tabs: Clock, Timer, Stopwatch, Alarms.

**Dependencies:** `@react-navigation/bottom-tabs`, `expo-notifications`, `@react-native-async-storage/async-storage`

**Features:**
- Live clock with seconds progress bar
- Countdown timer with visual bar
- Stopwatch with lap times (60fps via `requestAnimationFrame`)
- Alarms list with on/off toggle, persisted in AsyncStorage

---

### ascii-notes

Simple text editor with persistent notes list.

**Dependencies:** `@react-navigation/native-stack`, `@react-native-async-storage/async-storage`

**Features:**
- Notes list sorted by last modified
- Full-screen editor with title + body
- Word / character / line count
- Search/filter
- Long-press to delete

---

### ascii-tasks

To-do list with priority levels.

**Dependencies:** `@react-native-async-storage/async-storage`

**Features:**
- Three priority levels: `LOW` (green) / `MED` (amber) / `HI` (red)
- Filter: ALL / OPEN / DONE
- Tap checkbox to complete, press [+] to add
- "Clear Done" bulk action

---

### ascii-files

File system browser starting at app's document directory.

**Dependencies:** `expo-file-system`, `expo-document-picker`, `expo-sharing`

**Features:**
- Navigate directories recursively
- File icons by type (`[DIR]`, `[TXT]`, `[IMG]`, etc.)
- View text files inline with horizontal scroll
- Share / delete files via long-press
- Import files from device via document picker

> **Note:** On Android, apps are sandboxed. The explorer shows the app's own `documentDirectory`. For broader filesystem access, enable `READ_EXTERNAL_STORAGE` and use `StorageAccessFramework`.

---

### ascii-sysmon

Live system statistics dashboard.

**Dependencies:** `expo-battery`, `expo-device`, `expo-network`, `expo-file-system`

**Features:**
- Device model, brand, OS version, SDK, CPU arch
- Battery level with ASCII bar + charging state
- Storage (free / total) with usage bar
- Network status, type, IP address
- Auto-refreshes every 5 seconds

---

### ascii-messenger

Local conversation messenger (no backend — stores messages in AsyncStorage).

**Dependencies:** `@react-navigation/native-stack`, `@react-native-async-storage/async-storage`

**Features:**
- Conversation list with preview + timestamp
- Chat screen with sent/received bubble layout
- Create new conversations
- Offline-only — to add real messaging: swap storage with WebSocket / Firebase / SMS API

---

### ascii-contacts

Reads device contacts using `expo-contacts`.

**Dependencies:** `expo-contacts`, `@react-navigation/native-stack`

**Features:**
- Alphabetically grouped contact list
- Search/filter
- Detail view: phones, emails, address, birthday, notes
- Tap phone → opens dialer; tap email → opens mail app

> Requires `Contacts` permission grant on first launch.

---

## Project Structure (each app)

```
ascii-<name>/
├── App.tsx               # Entry point
├── app.json              # Expo config (name, package, permissions)
├── package.json          # Dependencies
├── tsconfig.json
└── src/
    ├── screens/          # Screen components
    ├── navigation/       # Tab / stack navigators (if needed)
    └── utils/            # Storage helpers (if needed)
```

---

## Tech Stack

| Tool | Version | Purpose |
|------|---------|---------|
| React Native | 0.76 | Core framework |
| Expo SDK | 52 | Tooling + device APIs |
| TypeScript | 5.3 | Type safety |
| React Navigation | 6 | Navigation |
| AsyncStorage | 1.23 | Local persistence |
| expo-battery | 7 | Battery info |
| expo-device | 7 | Device info |
| expo-file-system | 17 | Filesystem access |
| expo-contacts | 14 | Device contacts |

---

## Contributing / Extending

Each app is designed to be copied into its own repo:

```bash
# Copy an app to a new repo
cp -r ascii-calc ~/my-projects/ascii-calc
cd ~/my-projects/ascii-calc
git init && git add . && git commit -m "init"
```

To connect apps (e.g., deep-link from Contacts into Messenger), use [Expo Linking](https://docs.expo.dev/guides/linking/) with custom URL schemes.

---

---

### ascii-stocks

Live stock portfolio tracker. No account, no API key — powered by Yahoo Finance's public endpoint.

**Dependencies:** `@react-native-async-storage/async-storage`

**Features:**
- Add any stock, ETF, or crypto by ticker + number of shares (e.g. `AAPL` / `10`)
- Shows live price, day change, day change %, and position value per holding
- Portfolio total value + total day gain/loss at the top
- Market state indicator: OPEN / PRE-MARKET / AFTER-HOURS / CLOSED
- Auto-refreshes every 60 seconds
- Validates ticker against Yahoo Finance before saving (instant error if symbol not found)
- Long-press any row to remove it
- Supports: US stocks, ETFs, international stocks, crypto (e.g. `BTC-USD`), indices

```
╔══════════════════════════════╗
║      ASCII  STOCKS  v1       ║
╠══════════════════════════════╣
║ PORTFOLIO VALUE   $12,450.00 ║
║ DAY GAIN/LOSS       +$84.22  ║
║ [OPEN]   UPD: 14:32:07       ║
╠══════════════════════════════╣
║ TICKER / NAME    PRICE|CHG%  ║
╠══════════════════════════════╣
║ AAPL            $189.30      ║
║ 10 shares       +0.84%       ║
║                 $1,893.00    ║
╟──────────────────────────────╢
║ BTC-USD         $67,420.10   ║
║ 0.1 shares      +1.23%       ║
╚══════════════════════════════╝
```

> **Data source:** Yahoo Finance public API (`query1.finance.yahoo.com`). Free, no key required. Prices delayed ~15 min during market hours for most exchanges.

---

*Built with the Pangea Terminal Suite — keeping it minimal, keeping it green.*
