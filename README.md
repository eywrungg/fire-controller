# PyroWatch - Fire Controller

A React Native and Expo companion app for an ESP32-based fire detection and water-hose control system. Built with TypeScript and Expo Router, with automatic monitoring and a dedicated manual-control workspace.

## App screens

Real captures of the running web preview. The controller is offline in these images; no live sensor readings or hardware connection are simulated.

| Automatic monitoring | Manual controls |
| --- | --- |
| ![PyroWatch automatic monitoring screen](assets/screenshots/pyrowatch-auto.png) | ![PyroWatch manual controller screen](assets/screenshots/pyrowatch-manual.png) |

## Features

- Automatic mode with a radar-style sensor view and hose/sensor angles.
- Temperature, humidity, gas, pump, and connection status readouts.
- Manual hose positioning, pump controls, emergency stop, and alarm silencing.
- Fire-event history with detection and clearance timestamps.
- Configurable ESP32 address, saved on the device with AsyncStorage.
- Neutral light and dark themes with high-contrast status colors and accessible header controls.

## Stack

React Native 0.81, React 19, Expo SDK 54, TypeScript, Expo Router, and AsyncStorage.

## Run locally

Install Node.js, then:

```sh
npm ci
npm start
```

Open the project with Expo Go or a development build on a device. For the browser preview:

```sh
npm run web
```

To build and run the Android project with the required Android toolchain:

```sh
npm run android
```

## Hardware connection

The default controller address is `http://192.168.4.1`. Open the settings control in the app to change the address. A compatible ESP32 and its firmware are required for real telemetry and actuation. ESP32 firmware is not included in this repository.

The app polls `GET /status` and expects the `FireStatus` shape in `api/client.ts`. Mode, pump, servo, and alarm commands are also defined there. Opening the automatic or manual tab sends the corresponding mode command to the configured controller.

The browser preview is useful for inspecting the interface. A real connection from a browser also depends on the controller's network access and CORS configuration. The screenshots above show the disconnected interface.

## Check and export

```sh
npm run typecheck
npm run lint
npm run build:web
```

The web export is written to `dist/`. Native projects can be regenerated with Expo; generated native folders, dependencies, build output, local editor files, and environment files are excluded from Git.
