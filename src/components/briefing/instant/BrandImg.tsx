"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * A picture from the company's own site, loaded from there. If it fails (moved, blocked,
 * hotlink-protected) it disappears and the tile behind it shows instead. Checked after
 * hydration too, since an image that failed before React loaded never fires onError.
 */
export default function BrandImg({ src, alt = "", className = "", style }: { src: string; alt?: string; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);

  if (failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
}
