import { useState } from "react";

/**
 * Optional locally-hosted loop video. The CSS glass/gradient layer remains the
 * complete visual fallback until public/media/video.mp4 is supplied.
 */
export function AppBackground() {
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div className="app-background" aria-hidden="true">
      {!videoFailed ? (
        <video
          className="app-background__video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
        >
          <source src="/media/video.mp4" type="video/mp4" />
        </video>
      ) : null}
      <div className="app-background__wash" />
      <div className="app-background__glow app-background__glow--one" />
      <div className="app-background__glow app-background__glow--two" />
    </div>
  );
}
