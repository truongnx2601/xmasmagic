
import { useEffect, useRef, useState } from "react";

export default function ChristmasMusic() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.35;

    audio.play()
      .then(() => {
        setIsPlaying(true);
        setAutoplayBlocked(false);
      })
      .catch(() => {
        // Trình duyệt chặn autoplay
        setAutoplayBlocked(true);
      });
  }, []);

//   const toggleMusic = async () => {
//     const audio = audioRef.current;
//     if (!audio) return;

//     if (isPlaying) {
//       audio.pause();
//       setIsPlaying(false);
//       return;
//     }

//     try {
//       await audio.play();
//       setIsPlaying(true);
//       setAutoplayBlocked(false);
//     } catch (error) {
//       console.error("Cannot play music:", error);
//     }
//   };

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio/christmas-theme.mp3"
        loop
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* <button
        className="music-button"
        onClick={toggleMusic}
        aria-label={isPlaying ? "Tắt nhạc" : "Bật nhạc"}
      >
        {isPlaying ? "🔊" : "🔇"}
        {autoplayBlocked && !isPlaying
          ? " Bật nhạc Giáng Sinh"
          : isPlaying
            ? " Đang phát"
            : " Bật nhạc"}
      </button> */}
    </>
  );
}
