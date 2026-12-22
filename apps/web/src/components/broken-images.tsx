"use client";

import { useEffect } from "react";

const hide = (img: HTMLImageElement) => { img.style.visibility = "hidden"; };

/** Shows the plain background of the frame in place of the browser's broken picture icon. */
export function BrokenImages() {
  useEffect(() => {
    const onError = (e: Event) => { if (e.target instanceof HTMLImageElement) hide(e.target); };
    // The same element can get a working picture later, for example in a gallery.
    const onLoad = (e: Event) => { if (e.target instanceof HTMLImageElement) e.target.style.visibility = ""; };
    // Pictures that failed before this code was running
    for (const img of document.images) if (img.complete && img.currentSrc && !img.naturalWidth) hide(img);
    // These events do not bubble, so they are caught on the way down.
    document.addEventListener("error", onError, true);
    document.addEventListener("load", onLoad, true);
    return () => {
      document.removeEventListener("error", onError, true);
      document.removeEventListener("load", onLoad, true);
    };
  }, []);
  return null;
}
