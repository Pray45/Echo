import React from 'react';
import VideoLoopScene from './VideoLoopScene.jsx';

export default function CloveScene({
  speed = 0.5,
  onLoadingChange,
  reduceAnimations = false,
}) {
  return (
    <VideoLoopScene
      src="assets/clove/clove_bg.mp4"
      loopStartSec={2.25}
      speed={speed}
      onLoadingChange={onLoadingChange}
      reduceAnimations={reduceAnimations}
      bgColor="#080312"
      leftScrim="linear-gradient(90deg, rgba(8, 4, 16, 0.72) 0%, rgba(8, 4, 16, 0.42) 38%, rgba(8, 4, 16, 0.12) 64%, transparent 100%)"
      vignette="radial-gradient(circle at 82% 24%, rgba(232, 121, 249, 0.10), transparent 45%), radial-gradient(circle at 18% 82%, rgba(45, 212, 191, 0.08), transparent 48%), linear-gradient(180deg, rgba(7, 3, 14, 0.35) 0%, transparent 25%, transparent 72%, rgba(7, 3, 14, 0.55) 100%)"
    />
  );
}
