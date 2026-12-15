import React from 'react';
import VideoLoopScene from './VideoLoopScene.jsx';

export default function OmenScene({
  speed = 1,
  onLoadingChange,
  reduceAnimations = false,
}) {
  return (
    <VideoLoopScene
      src="assets/omen/omen_bg.mp4"
      loopStartSec={0}
      speed={speed}
      onLoadingChange={onLoadingChange}
      reduceAnimations={reduceAnimations}
      bgColor="#040812"
      leftScrim="linear-gradient(90deg, rgba(4, 8, 18, 0.76) 0%, rgba(4, 8, 18, 0.44) 38%, rgba(4, 8, 18, 0.12) 64%, transparent 100%)"
      vignette="radial-gradient(circle at 80% 24%, rgba(56, 189, 248, 0.10), transparent 46%), radial-gradient(circle at 20% 82%, rgba(99, 102, 241, 0.10), transparent 48%), linear-gradient(180deg, rgba(4, 7, 16, 0.4) 0%, transparent 25%, transparent 72%, rgba(4, 7, 16, 0.6) 100%)"
    />
  );
}
