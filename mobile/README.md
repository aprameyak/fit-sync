# FitSync Mobile

The FitSync iOS and Android app, built with Expo. It uses the same API and accounts as the website.

## Prerequisites

- Node.js 20
- The [Expo Go](https://expo.dev/go) app on your phone, or an iOS/Android simulator, to open the app during development

## Run

```
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `i`/`a` for a simulator.

The app talks to `https://fitsync.aprameyakannan.com` by default. To use a local server, set `EXPO_PUBLIC_API_URL`:

```
EXPO_PUBLIC_API_URL=http://192.168.1.10:3000 npx expo start
```

This is read in `mobile/src/config.ts`, which falls back to `https://fitsync.aprameyakannan.com` when the variable isn't set. Use your computer's LAN IP, not `localhost`, so a physical device on the same network can reach it.

## Activity level multipliers

BMR and TDEE calculations (`lib/fitness.ts`, shared with the web app) scale the base BMR by the activity level the user picks:

| Value | Label | Description | Multiplier |
|---|---|---|---|
| `sedentary` | Sedentary | Little or no exercise | 1.2 |
| `light` | Light | Exercise 1-3 days a week | 1.375 |
| `moderate` | Moderate | Exercise 3-5 days a week | 1.55 |
| `active` | Active | Exercise 6-7 days a week | 1.725 |
| `very_active` | Very active | Hard exercise or a physical job | 1.9 |
