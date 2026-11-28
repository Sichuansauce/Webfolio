# Apple Music listening observer

The website cannot directly observe an iPad's Music app. The Mac fallback observes this Mac's Music app once a minute, only while actually playing. Paused/stopped playback leaves the previous timestamp untouched. This is an observed listening time, with up to about a minute of collection delay; it is not a history import from iCloud or from the iPad.

`sync.py` uses the installed Music app's scripting dictionary. Some non-library streaming tracks may not expose their metadata through AppleScript; they are skipped rather than fabricated. Matching catalog links use Apple's search endpoint; unmatched songs link to Apple Music search.

`install.py` installs the per-user `chatgpt.webfolio.music-sync` LaunchAgent and stores the configuration in macOS Keychain. The configuration keys are `site`, `ingestToken`, and (for the existing private Site) `siteToken`. No token belongs in source or browser code. The server's `MUSIC_INGEST_TOKEN` must match. Reconfigure the Keychain item if the platform service token changes.

The webpage reads `/api/music` every 60 seconds while visible, refreshes the displayed elapsed time every 15 seconds, and caps it at `60min ago`. Before any actual playback is captured (or if loading fails) it links to Loyle Carner & Jordan Rakei’s “Ottolenghi” and displays the owner-requested static fallback: `Listened to Ottolenghi 60min ago`. This fallback time is display copy, not a captured playback timestamp.

To stop: `launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/chatgpt.webfolio.music-sync.plist`. To remove permanently, remove that plist and the `chatgpt.webfolio.music-sync` Keychain item. Logs are local in `.local/`.

The device observer is prepared but not installed: the owner is changing Apple Music accounts and requested interface completion first.
