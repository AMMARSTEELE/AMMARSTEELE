# Meniscus

A glass desktop for Windows 11: a dock instead of the taskbar, a menu bar, search, a control center, an app launcher and desktop widgets.

## Install

Open the latest passing **Windows build** under the Actions tab, download **Meniscus-Setup**, unzip it and run `Meniscus-Setup.exe`. It is not code-signed, so Windows may warn you first.

## Use

| | |
|---|---|
| Alt + Space | Search apps, files, sums and the web (Ctrl + Space if another app has Alt + Space) |
| Ctrl + Alt + T | Show or hide the real taskbar, for tray icons |
| Ctrl + Alt + M | Step through the modes |
| Ctrl + Alt + Q | Quit and put the taskbar back |
| Right-click a Dock icon | Keep, remove, pick or close windows |
| Drag a widget | Move it. Right-click to remove it |

If the taskbar is ever missing, run `MeniscusHelper.exe --restore` from `%LOCALAPPDATA%\Programs\meniscus\resources\bin`, or start Meniscus and quit it.

## Modes

| | |
|---|---|
| Focus | Leaves only the clock and a timer and hides the Dock until needed. The glass fills as the session goes on. |
| Gaming | Closes the widgets and turns off glass effects and animation. |
| Battery saver | Keeps everything on screen without effects or animation. Turns on by itself at 20%. |

Widgets also stop drawing whenever a maximised or full-screen window covers them, and panels are unloaded a minute after you close them.

## Limits

- The dock and menu bar appear on the main screen only.
- The glass bends your wallpaper, not the windows behind it.
- Unread counts and AirPods battery are not shown.
- Weather sends the city you type to open-meteo.com. Nothing else leaves the PC unless you search the web.

## Build

`npm ci`, then `npm run helper`, `npm start`, `npm test` or `npm run dist`. Off Windows, `npm start` shows a preview with made-up apps.
