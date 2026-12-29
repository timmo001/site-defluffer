import { VIDEO_PORT, type VideoReport } from "./report-video.js";

// timmo001/dotfiles' dot links extension, its ID fixed by its manifest key.
// `externally_connectable` in the manifest names the same one.
const DOT_LINKS_ID = "gpoammoojdfocbjjmlkoklijfiflmpic";

// A page that reloads or navigates is usually back within this
const GONE_MS = 2000;

interface VideoRequest {
  readonly tabs: readonly number[];
}

export interface TabVideo extends Partial<VideoReport> {
  readonly tab: number;
  readonly video: VideoReport["video"];
}

/** Asks the tabs dot links names, and only those, where their video is. */
function relay(dotLinks: chrome.runtime.Port) {
  const tabs = new Map<number, chrome.runtime.Port>();
  const gone = new Map<number, ReturnType<typeof setTimeout>>();

  const send = (message: TabVideo) => {
    dotLinks.postMessage(message);
  };

  const connect = (tab: number) => {
    const port = chrome.tabs.connect(tab, { name: VIDEO_PORT, frameId: 0 });

    tabs.set(tab, port);

    port.onMessage.addListener((report: VideoReport) => {
      clearTimeout(gone.get(tab));
      send({ tab, ...report });
    });
    port.onDisconnect.addListener(() => {
      // Read, so a tab on another site isn't reported as an error
      console.debug(chrome.runtime.lastError?.message);
      tabs.delete(tab);
      clearTimeout(gone.get(tab));
      gone.set(
        tab,
        setTimeout(() => {
          send({ tab, video: null });
        }, GONE_MS)
      );
    });
  };

  const drop = (tab: number) => {
    tabs.get(tab)?.disconnect();
    tabs.delete(tab);
    clearTimeout(gone.get(tab));
    gone.delete(tab);
  };

  // Sent again from time to time, which reconnects a page that has reloaded
  dotLinks.onMessage.addListener(({ tabs: wanted }: VideoRequest) => {
    for (const tab of [...tabs.keys(), ...gone.keys()]) {
      if (!wanted.includes(tab)) {
        drop(tab);
      }
    }

    for (const tab of wanted) {
      if (!tabs.has(tab)) {
        connect(tab);
      }
    }
  });

  dotLinks.onDisconnect.addListener(() => {
    for (const tab of [...tabs.keys(), ...gone.keys()]) {
      drop(tab);
    }
  });
}

export function relayVideo() {
  chrome.runtime.onConnectExternal.addListener((port) => {
    if (port.sender?.id === DOT_LINKS_ID) {
      relay(port);
    } else {
      port.disconnect();
    }
  });
}
