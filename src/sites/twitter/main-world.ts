import {
  AD_ATTRIBUTE,
  SORT_ATTRIBUTE,
  TIMELINE_ATTRIBUTE
} from "./attributes.js";

interface Fiber {
  key: string | null;
  memoizedProps: unknown;
  return: Fiber | null;
}

// Posts, Home tabs and menu items carry what's read here within a few fibers
// of the DOM node; anything further up belongs to the surrounding list.
const MAX_FIBER_DEPTH = 12;

const SORTS = ["recent", "popular"];

let tagQueued = false;

function isFiber(value: unknown): value is Fiber {
  return value instanceof Object && "key" in value && "return" in value;
}

// The first value `read` finds, walking up from the element's own fiber.
function findUp<T>(element: Element, read: (fiber: Fiber) => T | undefined) {
  let fiber: unknown = Object.entries(element).find(([property]) =>
    property.startsWith("__reactFiber$")
  )?.[1];

  for (let depth = 0; depth < MAX_FIBER_DEPTH && isFiber(fiber); depth++) {
    const found = read(fiber);

    if (found !== undefined) {
      return found;
    }

    fiber = fiber.return;
  }

  return undefined;
}

// An ad's post has a `promotion` object; any other post has it empty.
function isAd(article: Element) {
  return (
    findUp(article, ({ memoizedProps }) =>
      memoizedProps instanceof Object && "promotion" in memoizedProps
        ? memoizedProps.promotion instanceof Object
        : undefined
    ) === true
  );
}

// Drop the ID so "tag:123" becomes "tag".
function getTabKind(tab: Element) {
  return findUp(tab, ({ key }) => key ?? undefined)?.replace(/[-:]\d.*$/, "");
}

// The Following tab holds its sort menu, whose value is the current sort.
function getTabSort(tab: Element) {
  return findUp(tab, ({ memoizedProps }) => {
    if (!(memoizedProps instanceof Object && "menu" in memoizedProps)) {
      return undefined;
    }

    const { menu } = memoizedProps;

    if (!(menu instanceof Object && "props" in menu)) {
      return undefined;
    }

    const { props } = menu;

    return props instanceof Object && "value" in props
      ? SORTS.find((sort) => sort === props.value)
      : undefined;
  });
}

// An item's own value is nearer than the menu's current one.
function getItemSort(item: Element) {
  return findUp(item, ({ memoizedProps }) =>
    memoizedProps instanceof Object && "value" in memoizedProps
      ? SORTS.find((sort) => sort === memoizedProps.value)
      : undefined
  );
}

function setAttribute(
  element: Element,
  attribute: string,
  value: string | undefined
) {
  if (value === undefined) {
    element.removeAttribute(attribute);
  } else if (element.getAttribute(attribute) !== value) {
    element.setAttribute(attribute, value);
  }
}

function tagAll() {
  tagQueued = false;

  // A quoted post is an article inside its post's own.
  for (const article of document.querySelectorAll(
    "main article:not(article article)"
  )) {
    setAttribute(article, AD_ATTRIBUTE, isAd(article) ? "" : undefined);
  }

  for (const tab of document.querySelectorAll(
    'main [role="tablist"] > [role="tab"]'
  )) {
    setAttribute(tab, TIMELINE_ATTRIBUTE, getTabKind(tab));

    if (tab.getAttribute("data-pinned-timeline") === "following") {
      setAttribute(tab, SORT_ATTRIBUTE, getTabSort(tab));
    }
  }

  for (const item of document.querySelectorAll(
    '[role="menu"] [role="menuitemradio"]'
  )) {
    setAttribute(item, SORT_ATTRIBUTE, getItemSort(item));
  }
}

new MutationObserver(() => {
  if (tagQueued) {
    return;
  }

  tagQueued = true;
  requestAnimationFrame(tagAll);
}).observe(document, { childList: true, subtree: true });
