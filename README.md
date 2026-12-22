# Expense Tracker

This repository contains a Laravel API in `expense-tracker/` and a React Native/Expo interface at the repository root.

## Run the API locally

```bash
cd expense-tracker
php artisan migrate --seed
php artisan serve --host=0.0.0.0 --port=8000
```

The API listens on port `8000`. Its endpoints are documented in `expense-tracker/README.md`.

## Run the interface in Snack Expo

1. Open https://snack.expo.dev and choose **Import Git Repository**.
2. Import this repository.
3. In the app, enter the API base URL and press **Connect**.

For a browser on the same PC, use `http://127.0.0.1:8000` or `http://localhost:8000`.

For Snack opened on another device, use your PC's LAN address, for example `http://192.168.1.20:8000`. Start the API with `--host=0.0.0.0` and allow port `8000` through your firewall. `localhost` in the app refers to the device running the browser, not to a remote Snack server.

The interface supports listing, adding, editing, and deleting expenses. It uses React Native components and the built-in `fetch` API.
