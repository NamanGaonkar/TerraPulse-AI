import React from 'react';

const VIDEO_URL =
  'https://videotourl.com/videos/1783949958905-8dbafe9d-58ad-4f5d-b667-3233b24b24d5.mp4';

const VideoBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 pointer-events-none">
      <video
        src={VIDEO_URL}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover"
      />
      {/* Subtle dark overlay for text readability */}
      <div className="absolute inset-0 bg-black/50" />
    </div>
  );
};

export default VideoBackground;
