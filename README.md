# Site Defluffer

Site Defluffer hides and compacts distracting interface elements on supported sites.

Press `Alt+Shift+T` on a supported site to enable or disable Site Defluffer for
that site without altering its individual settings.

## Supported sites

### Corridor Digital

- Hide the header and fill the page height in theatre mode, not the default
  or mini player.
- Use narrow scrollbars across Corridor Digital.

### Patreon

- Changes only apply on posts with a video.
- Hide the page header and sidebar. Both reappear after scrolling down.
- Resize post videos to fill the page width and height.
- Press `Alt+T` to temporarily toggle the header on the current page.

### Twitch

- Changes only apply on pages with the full player and chat layout.
- Hide extra sidebar and chat panels.
- Keep chat input controls on one line.

### Twitter

- Fill the window width so the timeline uses the free space, or hide the
  sidebar entirely. A compact icon nav frees up more room on wide windows.
- Choose a media size: fill the width, fit the window, or scale to ¾ or ½ of
  the window height so videos made for small screens don't blow up.
- Open Home on Following sorted by Recent when the page loads. Picking For you
  or Popular afterwards sticks until the next load.
- Hide the sports tabs pinned to Home, such as NFL and NBA, without touching
  your own communities and lists.
- Hide ads, Who to follow, Discover more under posts, suggested posts on
  Explore, search feedback prompts, What's happening, Today's News, Premium
  upsells, Grok, the floating Chat button, extra nav items and view counts.
  Each is a separate toggle.
- Use narrow scrollbars across Twitter.

### Viva+

- Changes only apply on video pages in the desktop layout.
- Hide the page header. It reappears after scrolling down.
- Resize the video player to fill the page height.
- Press `Alt+T` to temporarily toggle the header on the current page.
- Use narrow scrollbars across Viva+.

### YouTube

- Changes only apply on full watch players, not the mini-player.
- Hide the page header.
- Resize the watch player to fill the page height.
- Press `Alt+T` to temporarily toggle the header on the current page.

## Video position

[dot links](https://github.com/timmo001/dotfiles/tree/distro/arch-omarchy-quattro/chromium-extension),
and no other extension or page, can ask where the largest playing video is in a
tab on one of these sites, so `dot overlay copy` shows just the video. Nothing
is measured until it asks. A site you've turned off reports nothing, and videos
inside embedded frames aren't found.

## Install

1. Run `mise run build`.
2. Open `chrome://extensions` in Chromium.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select the `extension` directory.

## Add a site

Site-specific content scripts live under `src/sites/<site>/`. Add the site's
generated script path and URL match to `extension/manifest.json`, then group its
controls in the settings catalog.

## Develop

Install dependencies and run the full check with:

```sh
mise run check
```

TypeScript and popup CSS source live under `src/`. `pnpm build` generates the
extension assets; rebuild before reloading the unpacked extension in Chromium.

## Icons

Edit `extension/icons/icon.svg`, then regenerate the PNG sizes with:

```sh
./scripts/render-icons.sh
```
