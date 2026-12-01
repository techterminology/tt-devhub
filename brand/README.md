# `brand/`: logo and icon source files

| File | Use |
|---|---|
| `icon.png` | Square app icon (source for `public/icon-*.png`, `apple-touch-icon.png`, `favicon-32.png`) |
| `logo.png` | Full logo for dark backgrounds |
| `logolight.png` | Full logo for light backgrounds (the portal is light-theme) |

The web app does not load these files directly. It uses the resized copies in [`../public/`](../public/README.md).
Ask the owner before changing the app icon. Installed phone apps cache it, so a change shows up for every user.
