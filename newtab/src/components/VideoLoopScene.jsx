import React, { useEffect, useRef } from 'react';

export default function VideoLoopScene({
  src,
  loopStartSec = 0,
  speed = 1,
  onLoadingChange,
  reduceAnimations = false,
  bgColor = '#080312',
  leftScrim,
  vignette,
}) {
  const videoARef = useRef(null);
  const videoBRef = useRef(null);
  const activeIndexRef = useRef(0);
  const isCrossfadingRef = useRef(false);
  const fadeStartVideoRemainRef = useRef(0);
  const readyReportedRef = useRef(false);
  const speedRef = useRef(speed);
  const reduceAnimationsRef = useRef(reduceAnimations);
  const loopStartRef = useRef(loopStartSec);

  speedRef.current = speed;
  reduceAnimationsRef.current = reduceAnimations;
  loopStartRef.current = loopStartSec;

  const getRate = () => {
    const numeric = Number(speedRef.current);
    return numeric > 0 ? numeric : 1;
  };

  const getLoopStart = (video) => {
    const targetStart = Number(loopStartRef.current) || 0;
    if (targetStart <= 0) return 0;
    if (!video || !Number.isFinite(video.duration)) return targetStart;
    return video.duration > targetStart + 1 ? targetStart : 0;
  };

  const seekToLoopStart = (video) => {
    if (!video || video.readyState < 1) return false;
    const startSec = getLoopStart(video);
    if (startSec > 0 && video.currentTime < startSec - 0.05) {
      try {
        video.currentTime = startSec;
        return true;
      } catch {
        return false;
      }
    }
    return false;
  };

  const getPair = () => {
    const videos = [videoARef.current, videoBRef.current];
    const activeIdx = activeIndexRef.current;
    const standbyIdx = activeIdx === 0 ? 1 : 0;
    return {
      active: videos[activeIdx],
      standby: videos[standbyIdx],
      activeIdx,
      standbyIdx,
    };
  };

  const reportReady = () => {
    if (!readyReportedRef.current) {
      readyReportedRef.current = true;
      onLoadingChange?.(false);
    }
  };

  const applyRate = (video) => {
    if (!video) return;
    const rate = getRate();
    video.defaultPlaybackRate = rate;
    video.playbackRate = rate;
  };

  const resetStandby = (standby) => {
    if (!standby) return;
    standby.pause();
    standby.style.opacity = '0';
    standby.style.zIndex = '2';
    if (standby.readyState >= 1) {
      const startSec = getLoopStart(standby);
      if (Math.abs(standby.currentTime - startSec) > 0.04) {
        try {
          standby.currentTime = startSec;
        } catch {
          // Ignore seek errors before metadata is loaded
        }
      }
    }
  };

  const completeHandoff = () => {
    const { active, standby, standbyIdx } = getPair();
    if (!standby) return;

    applyRate(standby);
    standby.style.opacity = '1';
    standby.style.zIndex = '1';
    if (!reduceAnimationsRef.current && standby.paused) {
      standby.play().catch(() => {});
    }

    resetStandby(active);
    activeIndexRef.current = standbyIdx;
    isCrossfadingRef.current = false;
    fadeStartVideoRemainRef.current = 0;
  };

  useEffect(() => {
    const vA = videoARef.current;
    const vB = videoBRef.current;
    if (!vA || !vB) return;

    applyRate(vA);
    applyRate(vB);

    const { active, standby } = getPair();
    if (active && active.readyState >= 2) {
      const seeking = seekToLoopStart(active);
      if (!seeking && !active.seeking) {
        active.style.opacity = '1';
        active.style.zIndex = '1';
        reportReady();
      }
    }

    if (reduceAnimations) {
      isCrossfadingRef.current = false;
      fadeStartVideoRemainRef.current = 0;
      if (active) {
        active.pause();
        if (!seekToLoopStart(active) && !active.seeking) {
          active.style.opacity = '1';
        }
        active.style.zIndex = '1';
      }
      resetStandby(standby);
      return;
    }

    if (active) {
      active.style.zIndex = '1';
      if (!seekToLoopStart(active) && !active.seeking && active.readyState >= 2) {
        active.style.opacity = '1';
        if (active.paused) {
          active.play().catch(() => {});
        }
      }
    }
    if (!isCrossfadingRef.current && standby) {
      resetStandby(standby);
    }

    let rafId = 0;

    const tick = () => {
      const { active: curActive, standby: curStandby } = getPair();
      if (!curActive || !curStandby) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const rate = getRate();
      if (Math.abs(curActive.playbackRate - rate) > 0.01) {
        applyRate(curActive);
      }

      const duration = curActive.duration;
      const startSec = getLoopStart(curActive);
      const playableSpan = Number.isFinite(duration) ? duration - startSec : 0;
      if (Number.isFinite(duration) && playableSpan > 0.4) {
        const remaining = Math.max(0, duration - curActive.currentTime);
        // Keep dissolve roughly ~0.9s wall-clock regardless of playback rate
        const fadeVideoSec = Math.min(Math.max(0.25, 0.9 * rate), playableSpan * 0.3);

        if (!isCrossfadingRef.current) {
          if (remaining <= fadeVideoSec && curStandby.readyState >= 2 && !curStandby.seeking) {
            isCrossfadingRef.current = true;
            fadeStartVideoRemainRef.current = Math.max(remaining, 0.05);

            const standbyStart = getLoopStart(curStandby);
            if (Math.abs(curStandby.currentTime - standbyStart) > 0.08) {
              try {
                curStandby.currentTime = standbyStart;
              } catch {
                // Ignore if seek cannot complete synchronously
              }
            }
            applyRate(curStandby);
            curActive.style.zIndex = '1';
            curActive.style.opacity = '1';
            curStandby.style.zIndex = '2';
            curStandby.style.opacity = '0';
            curStandby.play().catch(() => {});
          }
        } else {
          if (Math.abs(curStandby.playbackRate - rate) > 0.01) {
            applyRate(curStandby);
          }

          const windowSec = Math.max(fadeStartVideoRemainRef.current, 0.05);
          const standbyStart = getLoopStart(curStandby);
          const progressByActive = 1 - remaining / windowSec;
          const progressByStandby = Math.max(0, curStandby.currentTime - standbyStart) / windowSec;
          const progress = Math.min(1, Math.max(0, progressByActive, progressByStandby));
          const eased = progress * progress * (3 - 2 * progress);

          curStandby.style.opacity = String(eased);

          if (progress >= 1 || curActive.ended) {
            completeHandoff();
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [src, speed, reduceAnimations, onLoadingChange]);

  const handleVideoMetadata = (video) => {
    applyRate(video);
    seekToLoopStart(video);
  };

  const handleVideoReady = (video) => {
    applyRate(video);
    if (seekToLoopStart(video) || video.seeking) {
      return;
    }

    const { active } = getPair();
    if (video === active) {
      video.style.opacity = '1';
      reportReady();
      if (!reduceAnimationsRef.current && video.paused) {
        video.play().catch(() => {});
      }
    }
  };

  const handleVideoEnded = (idx) => {
    if (reduceAnimationsRef.current) return;
    if (idx === activeIndexRef.current) {
      completeHandoff();
    }
  };

  return (
    <div
      className="fixed inset-0 w-screen h-screen overflow-hidden"
      style={{ margin: 0, padding: 0, backgroundColor: bgColor }}
    >
      {[videoARef, videoBRef].map((ref, idx) => (
        <video
          key={`${src}-${idx}`}
          ref={ref}
          src={src}
          muted
          playsInline
          preload="auto"
          style={{
            opacity: 0,
            zIndex: idx === 0 ? 1 : 2,
          }}
          onLoadedMetadata={(e) => handleVideoMetadata(e.currentTarget)}
          onSeeked={(e) => handleVideoReady(e.currentTarget)}
          onCanPlay={(e) => handleVideoReady(e.currentTarget)}
          onLoadedData={(e) => handleVideoReady(e.currentTarget)}
          onEnded={() => handleVideoEnded(idx)}
          onError={reportReady}
          className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
        />
      ))}

      {leftScrim && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{ background: leftScrim }}
        />
      )}

      {vignette && (
        <div
          className="pointer-events-none fixed inset-0 z-10"
          style={{ background: vignette }}
        />
      )}
    </div>
  );
}
