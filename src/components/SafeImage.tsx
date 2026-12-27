import React, { useEffect, useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}

/**
 * Renders an external or data-URL image with referrerPolicy="no-referrer" and
 * without crossOrigin so third-party hosts that omit CORS headers still load.
 * Resets its error state automatically whenever `src` changes.
 */
export function SafeImage({ src, alt, className = '', fallback }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
