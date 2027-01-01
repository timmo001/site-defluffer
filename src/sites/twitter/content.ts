import {
  applyStorageChanges,
  decodeSettings,
  getDefaultSettings,
  TWITTER_SETTINGS,
  type SettingsFor
} from "../../settings.js";
import { registerExtensionToggle } from "../../toggle-extension.js";
import {
  NARROW_SCROLLBAR_CLASS,
  WINDOW_SCROLLBAR_STYLES
} from "../window-scrollbar.js";
import {
  AD_ATTRIBUTE,
  SORT_ATTRIBUTE,
  TIMELINE_ATTRIBUTE
} from "./attributes.js";

type Settings = SettingsFor<typeof TWITTER_SETTINGS>;

const DEFAULT_SETTINGS = getDefaultSettings(TWITTER_SETTINGS);

const [
  SITE_ENABLED,
  FILL_WIDTH,
  HIDE_SIDEBAR,
  COMPACT_NAV,
  MEDIA_SIZE,
  OPEN_FOLLOWING,
  SORT_RECENT,
  HIDE_SPORTS_TABS,
  HIDE_COMPOSER,
  HIDE_ADS,
  HIDE_WHO_TO_FOLLOW,
  HIDE_DISCOVER_MORE,
  HIDE_EXPLORE_FOR_YOU,
  HIDE_SEARCH_PROMPTS,
  HIDE_WHATS_HAPPENING,
  HIDE_NEWS,
  HIDE_PREMIUM,
  HIDE_GROK,
  HIDE_CHAT_DRAWER,
  HIDE_NAV_EXTRAS,
  HIDE_VIEWS,
  NARROW_SCROLLBARS
] = TWITTER_SETTINGS;

registerExtensionToggle(SITE_ENABLED);

const STYLE_ID = "site-defluffer-twitter-style";

// Give up on a tab or menu Twitter hasn't rendered by then.
const WAIT_TIMEOUT_MS = 3000;

const CLASSES = {
  fillWidth: "site-defluffer-twitter-fill-width",
  hideSidebar: "site-defluffer-twitter-hide-sidebar",
  compactNav: "site-defluffer-twitter-compact-nav",
  fitMedia: "site-defluffer-twitter-fit-media",
  hideSportsTabs: "site-defluffer-twitter-hide-sports-tabs",
  hideComposer: "site-defluffer-twitter-hide-composer",
  hideAds: "site-defluffer-twitter-hide-ads",
  hideWhoToFollow: "site-defluffer-twitter-hide-who-to-follow",
  hideDiscoverMore: "site-defluffer-twitter-hide-discover-more",
  hideExploreForYou: "site-defluffer-twitter-hide-explore-for-you",
  hideSearchPrompts: "site-defluffer-twitter-hide-search-prompts",
  hideWhatsHappening: "site-defluffer-twitter-hide-whats-happening",
  hideNews: "site-defluffer-twitter-hide-news",
  hidePremium: "site-defluffer-twitter-hide-premium",
  hideGrok: "site-defluffer-twitter-hide-grok",
  hideChatDrawer: "site-defluffer-twitter-hide-chat-drawer",
  hideNavExtras: "site-defluffer-twitter-hide-nav-extras",
  hideViews: "site-defluffer-twitter-hide-views",
  homePage: "site-defluffer-twitter-home-page",
  explorePage: "site-defluffer-twitter-explore-page",
  pickingSort: "site-defluffer-twitter-picking-sort"
};

const CLASS_SETTINGS = [
  [CLASSES.fillWidth, FILL_WIDTH],
  [CLASSES.hideSidebar, HIDE_SIDEBAR],
  [CLASSES.compactNav, COMPACT_NAV],
  [CLASSES.hideSportsTabs, HIDE_SPORTS_TABS],
  [CLASSES.hideComposer, HIDE_COMPOSER],
  [CLASSES.hideAds, HIDE_ADS],
  [CLASSES.hideWhoToFollow, HIDE_WHO_TO_FOLLOW],
  [CLASSES.hideDiscoverMore, HIDE_DISCOVER_MORE],
  [CLASSES.hideExploreForYou, HIDE_EXPLORE_FOR_YOU],
  [CLASSES.hideSearchPrompts, HIDE_SEARCH_PROMPTS],
  [CLASSES.hideWhatsHappening, HIDE_WHATS_HAPPENING],
  [CLASSES.hideNews, HIDE_NEWS],
  [CLASSES.hidePremium, HIDE_PREMIUM],
  [CLASSES.hideGrok, HIDE_GROK],
  [CLASSES.hideChatDrawer, HIDE_CHAT_DRAWER],
  [CLASSES.hideNavExtras, HIDE_NAV_EXTRAS],
  [CLASSES.hideViews, HIDE_VIEWS],
  [NARROW_SCROLLBAR_CLASS, NARROW_SCROLLBARS]
] as const;

// The app's three columns. Its sidebar is the `aside` beside `main`.
const FRAME = "[data-app-frame]";

const NAV = "[data-app-frame-nav]";

const HOME_TABS = 'main [role="tablist"]';

const FOLLOWING_TAB = `${HOME_TABS} > [data-pinned-timeline="following"]`;

// Grok and Chat are round buttons that open as windows docked bottom right.
const DOCK_WINDOW = '[data-slot="xds-dock-window"]';

const GROK_ICON = '[data-icon^="icon-logo-grok"]';

// A post's single photo or video, sized by an inline aspect ratio. Several are
// a carousel instead, sized by an inline bottom padding.
const CAROUSEL = 'div:has(> div[style*="padding-bottom"])';

const MEDIA_BOX = `main article :is(div[style*="aspect-ratio"]:not(div[style*="aspect-ratio"] *, ${CAROUSEL} *), ${CAROUSEL})`;

// Width over height of each media box, read from its inline style so CSS can
// cap its width to keep the height within the window.
const MEDIA_RATIO_PROPERTY = "--site-defluffer-twitter-media-ratio";

// Share of the window height media can take for each size.
const MEDIA_SCALE_PROPERTY = "--site-defluffer-twitter-media-scale";

const MEDIA_SCALES = {
  window: "1",
  large: "0.75",
  medium: "0.5"
};

// Room left above and below fitted media for the post's name and actions.
const MEDIA_WINDOW_MARGIN = "160px";

const STYLES = `
${WINDOW_SCROLLBAR_STYLES}
html.${CLASSES.fillWidth} ${FRAME} {
  max-width: none !important;
  --x-main-column-width: 100% !important;
}

html.${CLASSES.fillWidth} main,
html.${CLASSES.fillWidth} main * {
  --x-timeline-max-width: none !important;
}

/* The sidebar shares a grid with the timeline: keep the width X gives it,
   which grows with the page's own width at X's 1280px breakpoint. */
@media (width >= 1024px) {
  html.${CLASSES.fillWidth}:not(.${CLASSES.hideSidebar}) ${FRAME} div:has(> main):has(> aside) {
    grid-template-columns: minmax(0, 1fr) min(352px, calc(100% - 600px)) !important;
  }
}

@media (width >= 1280px) {
  html.${CLASSES.fillWidth}:not(.${CLASSES.hideSidebar}) ${FRAME} div:has(> main):has(> aside) {
    grid-template-columns: minmax(0, 1fr) min(424px, calc(100% - 600px)) !important;
  }
}

html.${CLASSES.hideSidebar} ${FRAME} aside {
  display: none !important;
}

html.${CLASSES.compactNav} ${NAV},
html.${CLASSES.compactNav} ${NAV} * {
  --x-sidebar-expanded: 0 !important;
  --x-sidebar-reveal: 0 !important;
}

/* Take the nav's saved width off the page, or the sidebar would grow into it.
   Below 1280px X has already collapsed the nav. */
@media (width >= 1280px) {
  html.${CLASSES.compactNav}:not(.${CLASSES.fillWidth}) ${FRAME}:has(aside) {
    max-width: 1096px !important;
  }
}

html.${CLASSES.fitMedia} ${MEDIA_BOX} {
  max-width: min(var(--single-media-max-width, 100%), calc((100svh - ${MEDIA_WINDOW_MARGIN}) * var(${MEDIA_SCALE_PROPERTY}) * var(${MEDIA_RATIO_PROPERTY}, 100))) !important;
}

html.${CLASSES.hideSportsTabs} ${HOME_TABS} > [${TIMELINE_ATTRIBUTE}="tag"] {
  display: none !important;
}

html.${CLASSES.hideComposer}.${CLASSES.homePage} main [data-media-upload-dropzone]:has([data-composer]) {
  display: none !important;
}

/* A row goes only when every post in it is an ad. Quoted posts don't count. */
html.${CLASSES.hideAds} li[data-key^="promoted-tweet-"],
html.${CLASSES.hideAds} li[data-key]:has(article[${AD_ATTRIBUTE}]):not(:has(article:not([${AD_ATTRIBUTE}], article article))) {
  display: none !important;
}

html.${CLASSES.hideWhoToFollow} li[data-key^="who-to-follow-"],
html.${CLASSES.hideWhoToFollow} aside section:has(a[href^="/i/connect_people"]) {
  display: none !important;
}

html.${CLASSES.hideDiscoverMore} li[data-key^="tweetdetailrelatedtweets-"] {
  display: none !important;
}

html.${CLASSES.hideExploreForYou}.${CLASSES.explorePage} li[data-key^="tweet-"] {
  display: none !important;
}

html.${CLASSES.hideSearchPrompts} li[data-key^="relevanceprompt-"] {
  display: none !important;
}

html.${CLASSES.hideWhatsHappening} aside section:has(a[href*="src=trend_click"]) {
  display: none !important;
}

html.${CLASSES.hideNews} aside section:has(a[href^="/i/trending/"]) {
  display: none !important;
}

/* The Grok Bot card sells Premium, so either setting hides it. */
html:is(.${CLASSES.hidePremium}, .${CLASSES.hideGrok}) aside [role="complementary"]:has(a[href^="/i/premium_sign_up"]) {
  display: none !important;
}

html.${CLASSES.hidePremium} aside section:has(a[href^="/i/premium"]),
html.${CLASSES.hidePremium} ${NAV} a:is([href^="/i/premium"], [href^="/i/verified"]),
html.${CLASSES.hidePremium} [role="menu"] a:is([href^="/i/premium"], [href^="/i/verified"]),
html.${CLASSES.hidePremium} main a[href*="/creator-subscriptions/subscribe"],
html.${CLASSES.hidePremium} main div:has(> a[href^="/i/premium_sign_up"]):not(article *) {
  display: none !important;
}

html.${CLASSES.hideGrok} ${NAV} a[href="/i/grok"],
html.${CLASSES.hideGrok} [role="menu"] a[href="/i/grok"],
html.${CLASSES.hideGrok} main article a[href="/i/grok"],
html.${CLASSES.hideGrok} main button:has(${GROK_ICON}),
html.${CLASSES.hideGrok} ${DOCK_WINDOW}:has(${GROK_ICON}) {
  display: none !important;
}

html.${CLASSES.hideChatDrawer} ${DOCK_WINDOW}:has([data-icon^="icon-chat"]):not(:has(${GROK_ICON})) {
  display: none !important;
}

html.${CLASSES.hideNavExtras} ${NAV} a:is([href="/i/calls"], [href^="/i/jf/creators"]),
html.${CLASSES.hideNavExtras} [role="menu"] a:is([href*="ads.x.com"], [href*="ads.twitter.com"]) {
  display: none !important;
}

/* The open post's date line, with the dot before the view count. */
html.${CLASSES.hideViews} main article a[href$="/analytics"],
html.${CLASSES.hideViews} main article span[aria-hidden="true"]:has(+ a[href$="/analytics"]) {
  display: none !important;
}

html.${CLASSES.pickingSort} [role="menu"] {
  opacity: 0 !important;
}
`;

const state: Settings = { ...DEFAULT_SETTINGS };

let observer: MutationObserver | null = null;

let updateQueued = false;

// X reopens the last Home tab picked, so only steer the first set of tabs:
// picking For you or Popular later should stick.
let homeTabsHandled = false;

async function waitFor<T>(find: () => T | null) {
  const deadline = performance.now() + WAIT_TIMEOUT_MS;

  for (;;) {
    const found = find();

    if (found !== null || performance.now() > deadline) {
      return found;
    }

    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

function getFollowingTab() {
  const tab = document.querySelector(FOLLOWING_TAB);

  return tab instanceof HTMLElement ? tab : null;
}

async function pickRecent(following: HTMLElement) {
  // The sort menu only opens from the Following tab once it's selected, and
  // the main-world script then marks the tab with its current sort.
  const ready = await waitFor(() =>
    following.isConnected &&
    following.getAttribute("aria-selected") === "true" &&
    following.getAttribute("aria-haspopup") === "menu" &&
    following.hasAttribute(SORT_ATTRIBUTE)
      ? following
      : null
  );

  if (!ready || ready.getAttribute(SORT_ATTRIBUTE) === "recent") {
    return;
  }

  document.documentElement.classList.add(CLASSES.pickingSort);

  try {
    following.click();

    const recent = await waitFor(() => {
      const item = document.querySelector(
        `[role="menu"] [role="menuitemradio"][${SORT_ATTRIBUTE}="recent"]`
      );

      return item instanceof HTMLElement ? item : null;
    });

    recent?.click();
  } finally {
    document.documentElement.classList.remove(CLASSES.pickingSort);
  }
}

function steerHomeTabs() {
  if (
    homeTabsHandled ||
    location.pathname !== "/home" ||
    !(state[OPEN_FOLLOWING.key] || state[SORT_RECENT.key])
  ) {
    return;
  }

  const following = getFollowingTab();

  if (!following) {
    return;
  }

  homeTabsHandled = true;

  if (
    state[OPEN_FOLLOWING.key] &&
    following.getAttribute("aria-selected") !== "true"
  ) {
    following.click();
  }

  if (
    state[SORT_RECENT.key] &&
    (state[OPEN_FOLLOWING.key] ||
      following.getAttribute("aria-selected") === "true")
  ) {
    void pickRecent(following);
  }
}

function applyPageClasses() {
  const root = document.documentElement;
  const enabled = state[SITE_ENABLED.key];

  root.classList.toggle(
    CLASSES.homePage,
    enabled && location.pathname === "/home"
  );
  root.classList.toggle(
    CLASSES.explorePage,
    enabled && location.pathname.startsWith("/explore")
  );
}

function getMediaRatio(box: HTMLElement) {
  const padding = box.querySelector(':scope > div[style*="padding-bottom"]');

  if (padding instanceof HTMLElement) {
    // Such as "68%" or "calc(88.8889% - 3.556px)".
    const percent = /([\d.]+)%/.exec(padding.style.paddingBottom)?.[1];

    return 100 / Number(percent);
  }

  // Such as "1.77778 / 1".
  const [width, height = "1"] = box.style.aspectRatio.split("/");

  return Number(width) / Number(height);
}

function readMediaRatios() {
  for (const box of document.querySelectorAll(MEDIA_BOX)) {
    if (!(box instanceof HTMLElement)) {
      continue;
    }

    const ratio = getMediaRatio(box);

    if (ratio > 0 && Number.isFinite(ratio)) {
      box.style.setProperty(MEDIA_RATIO_PROPERTY, String(ratio));
    }
  }
}

function update() {
  updateQueued = false;
  applyPageClasses();

  if (!state[SITE_ENABLED.key]) {
    return;
  }

  steerHomeTabs();

  if (state[MEDIA_SIZE.key] !== "fill") {
    readMediaRatios();
  }
}

function scheduleUpdate() {
  if (updateQueued) {
    return;
  }

  updateQueued = true;
  requestAnimationFrame(update);
}

function ensureStyle() {
  if (document.getElementById(STYLE_ID)) {
    return;
  }

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = STYLES;
  document.documentElement.appendChild(style);
}

function applySettings() {
  ensureStyle();

  const root = document.documentElement;
  const enabled = state[SITE_ENABLED.key];

  for (const [className, setting] of CLASS_SETTINGS) {
    root.classList.toggle(className, enabled && state[setting.key]);
  }

  const mediaSize = state[MEDIA_SIZE.key];

  root.classList.toggle(CLASSES.fitMedia, enabled && mediaSize !== "fill");

  if (!enabled || mediaSize === "fill") {
    root.style.removeProperty(MEDIA_SCALE_PROPERTY);
  } else {
    root.style.setProperty(MEDIA_SCALE_PROPERTY, MEDIA_SCALES[mediaSize]);
  }

  applyPageClasses();

  if (!enabled) {
    observer?.disconnect();
    observer = null;

    return;
  }

  if (!observer) {
    observer = new MutationObserver(scheduleUpdate);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  scheduleUpdate();
}

chrome.storage.local.get(DEFAULT_SETTINGS, (result) => {
  Object.assign(state, decodeSettings(TWITTER_SETTINGS, result));
  applySettings();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") {
    return;
  }

  const nextState = applyStorageChanges(TWITTER_SETTINGS, state, changes);

  if (!nextState) {
    return;
  }

  Object.assign(state, nextState);
  applySettings();
});
