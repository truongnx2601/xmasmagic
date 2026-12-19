
import { useEffect, useRef, useState } from "react";
import "./ChristmasTree.css";

interface Particle {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  size: number;
  phase: number;
  color: string;
}

interface Snowflake {
  x: number;
  y: number;
  speed: number;
  size: number;
  drift: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface TreeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const clamp = (value: number) =>
  Math.max(0, Math.min(1, value));

const easeOut = (value: number) =>
  1 - Math.pow(1 - value, 3);

// ------------------------------------------
// Tree idle animation configuration
// ------------------------------------------

const TREE_SWING_SPEED = 1.5;
const TREE_SWING_ANGLE = 0.045;
const TREE_ZOOM_AMOUNT = 0.025;
const TREE_FLOAT_AMOUNT = 6;

export default function ChristmasTree() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) return;

    // ------------------------------------------
    // Image loading
    // ------------------------------------------

    const treeImage = new Image();

    // File location: public/assets/christmas-tree.png
    treeImage.src = "/assets/christmas-tree.png";

    let imageReady = false;

    let width = 0;
    let height = 0;
    let dpr = 1;

    let animationId = 0;
    let startTime = 0;
    let lastTime = 0;

    let treeRect: TreeRect = {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    };

    let starX = 0;
    let starY = 0;

    let burstCooldown = 0;

    const particles: Particle[] = [];
    const snow: Snowflake[] = [];
    const burst: BurstParticle[] = [];

    const pointer = {
      x: -1000,
      y: -1000,
      active: false,
    };

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // ------------------------------------------
    // Canvas sizing
    // ------------------------------------------

    const resize = () => {
      const rect = canvas.getBoundingClientRect();

      width = rect.width;
      height = rect.height;

      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (imageReady) {
        const aspectRatio =
          treeImage.naturalWidth / treeImage.naturalHeight;

        const maxHeight = height * 0.76;
        const maxWidth = width * 0.68;

        let drawHeight = maxHeight;
        let drawWidth = drawHeight * aspectRatio;

        if (drawWidth > maxWidth) {
          drawWidth = maxWidth;
          drawHeight = drawWidth / aspectRatio;
        }

        treeRect = {
          x: (width - drawWidth) / 2,
          y: height - height * 0.18 - drawHeight,
          width: drawWidth,
          height: drawHeight,
        };

        starX = treeRect.x + treeRect.width * 0.5;
        starY = treeRect.y + treeRect.height * 0.055;

        createTreeParticles();
      }

      createSnow();
    };

    // ------------------------------------------
    // Sample actual tree image alpha pixels
    // ------------------------------------------

    const createTreeParticles = () => {
      particles.length = 0;

      if (!imageReady) return;

      const sampleCanvas = document.createElement("canvas");
      const sampleCtx = sampleCanvas.getContext("2d");

      if (!sampleCtx) return;

      const sampleWidth = 150;

      const sampleHeight = Math.round(
        sampleWidth *
          (treeImage.naturalHeight / treeImage.naturalWidth),
      );

      sampleCanvas.width = sampleWidth;
      sampleCanvas.height = sampleHeight;

      sampleCtx.drawImage(
        treeImage,
        0,
        0,
        sampleWidth,
        sampleHeight,
      );

      const imageData = sampleCtx.getImageData(
        0,
        0,
        sampleWidth,
        sampleHeight,
      );

      const pixels = imageData.data;

      const candidates: Array<{ x: number; y: number }> = [];

      for (let y = 0; y < sampleHeight; y += 2) {
        for (let x = 0; x < sampleWidth; x += 2) {
          const index = (y * sampleWidth + x) * 4;
          const alpha = pixels[index + 3];

          if (alpha > 100) {
            candidates.push({ x, y });
          }
        }
      }

      if (candidates.length === 0) return;

      const particleCount = Math.min(
        1000,
        Math.max(450, Math.floor((width * height) / 1000)),
      );

      for (let i = 0; i < particleCount; i++) {
        const target =
          candidates[Math.floor(Math.random() * candidates.length)];

        const targetX =
          treeRect.x +
          (target.x / sampleWidth) * treeRect.width;

        const targetY =
          treeRect.y +
          (target.y / sampleHeight) * treeRect.height;

        particles.push({
          x: width / 2 + random(-width * 0.8, width * 0.8),
          y: height + random(0, height),
          targetX,
          targetY,
          size: random(0.7, 2.2),
          phase: random(0, Math.PI * 2),
          color:
            Math.random() > 0.5
              ? "#ffe7a0"
              : "#8fffd3",
        });
      }
    };

    // ------------------------------------------
    // Snow
    // ------------------------------------------

    const createSnow = () => {
      snow.length = 0;

      for (let i = 0; i < 110; i++) {
        snow.push({
          x: random(0, width),
          y: random(0, height),
          speed: random(18, 65),
          size: random(0.7, 2.2),
          drift: random(-12, 12),
        });
      }
    };

    const drawSnow = (dt: number) => {
      for (const flake of snow) {
        flake.y += flake.speed * dt;
        flake.x += flake.drift * dt;

        if (flake.y > height + 5) {
          flake.y = -5;
          flake.x = random(0, width);
        }

        if (flake.x < -5) flake.x = width + 5;
        if (flake.x > width + 5) flake.x = -5;

        ctx.fillStyle = "rgba(230, 245, 255, 0.75)";

        ctx.beginPath();
        ctx.arc(
          flake.x,
          flake.y,
          flake.size,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    };

    // ------------------------------------------
    // Magical glow
    // ------------------------------------------

    const drawGlow = (
      x: number,
      y: number,
      radius: number,
      color: string,
      alpha = 1,
    ) => {
      const gradient = ctx.createRadialGradient(
        x,
        y,
        0,
        x,
        y,
        radius,
      );

      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "transparent");

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = gradient;

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    // ------------------------------------------
    // Particle formation
    // ------------------------------------------

    const drawParticles = (
      time: number,
      formation: number,
    ) => {
      const eased = easeOut(formation);

      for (const p of particles) {
        const x = p.x + (p.targetX - p.x) * eased;
        const y = p.y + (p.targetY - p.y) * eased;

        let pushX = 0;
        let pushY = 0;

        const dx = x - pointer.x;
        const dy = y - pointer.y;

        const distance = Math.hypot(dx, dy);

        if (
          pointer.active &&
          distance < 90 &&
          distance > 0
        ) {
          const force = (1 - distance / 90) * 26;

          pushX = (dx / distance) * force;
          pushY = (dy / distance) * force;
        }

        const twinkle =
          0.55 + Math.sin(time * 3 + p.phase) * 0.4;

        ctx.save();

        ctx.globalAlpha = twinkle * formation * 0.85;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;

        ctx.beginPath();

        ctx.arc(
          x + pushX,
          y + pushY,
          p.size,
          0,
          Math.PI * 2,
        );

        ctx.fill();
        ctx.restore();
      }
    };

    // ------------------------------------------
    // Tree reveal + bell-like idle animation
    // ------------------------------------------

    const drawTreeReveal = (
      progress: number,
      time: number,
    ) => {
      if (!imageReady || progress <= 0) return;

      const centerX = treeRect.x + treeRect.width / 2;
      const bottomY = treeRect.y + treeRect.height;

      // Start the idle animation after reveal.
      const idleProgress = easeOut(
        clamp((progress - 0.92) / 0.08),
      );

      const idleTime = Math.max(0, time - 7.2);

      // Swing left and right.
      const swing =
        Math.sin(idleTime * TREE_SWING_SPEED) *
        TREE_SWING_ANGLE *
        idleProgress;

      // Gentle zoom in and out.
      const zoom =
        1 +
        Math.sin(idleTime * TREE_SWING_SPEED * 2 + 0.5) *
          TREE_ZOOM_AMOUNT *
          idleProgress;

      // Floating movement.
      const floatY =
        Math.sin(idleTime * TREE_SWING_SPEED + 1) *
        TREE_FLOAT_AMOUNT *
        idleProgress;

      // Bottom-up reveal.
      const visibleHeight = treeRect.height * progress;

      const revealTop =
        bottomY - visibleHeight;

      ctx.save();

      // Transform around the tree base.
      ctx.translate(centerX, bottomY + floatY);
      ctx.rotate(swing);
      ctx.scale(zoom, zoom);
      ctx.translate(-centerX, -bottomY);

      // Reveal clipping.
      ctx.beginPath();

      ctx.rect(
        treeRect.x - treeRect.width,
        revealTop,
        treeRect.width * 3,
        visibleHeight + 2,
      );

      ctx.clip();

      // Pulsating magical aura.
      const glowPulse =
        0.65 + Math.sin(idleTime * 1.5) * 0.12;

      drawGlow(
        centerX,
        treeRect.y + treeRect.height * 0.5,
        treeRect.width * 0.8,
        "rgba(29, 210, 143, 0.24)",
        glowPulse,
      );

      // Main tree image.
      ctx.drawImage(
        treeImage,
        treeRect.x,
        treeRect.y,
        treeRect.width,
        treeRect.height,
      );

      ctx.restore();

      // Reveal edge.
      if (progress < 1) {
        drawGlow(
          width / 2,
          revealTop,
          treeRect.width * 0.65,
          "rgba(255, 220, 126, 0.8)",
          0.65,
        );

        ctx.save();

        ctx.beginPath();

        ctx.moveTo(
          treeRect.x + treeRect.width * 0.12,
          revealTop,
        );

        ctx.lineTo(
          treeRect.x + treeRect.width * 0.88,
          revealTop,
        );

        ctx.strokeStyle = "rgba(255, 235, 166, 0.8)";
        ctx.lineWidth = 2;
        ctx.shadowColor = "#ffda75";
        ctx.shadowBlur = 18;

        ctx.stroke();
        ctx.restore();
      }

      // Additional soft golden aura after reveal.
      if (progress >= 1) {
        const auraPulse =
          0.5 + Math.sin(idleTime * 1.8) * 0.12;

        drawGlow(
          centerX,
          treeRect.y + treeRect.height * 0.55,
          treeRect.width * 0.65,
          "rgba(255, 190, 80, 0.16)",
          auraPulse,
        );
      }
    };

    // ------------------------------------------
    // Magic burst
    // ------------------------------------------

    const createBurst = () => {
      for (let i = 0; i < 100; i++) {
        const angle = random(0, Math.PI * 2);
        const speed = random(70, 280);
        const life = random(0.7, 1.5);

        burst.push({
          x: starX,
          y: starY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          size: random(1.2, 4),
        });
      }
    };

    const drawBurst = (dt: number) => {
      for (let i = burst.length - 1; i >= 0; i--) {
        const p = burst[i];

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 35 * dt;
        p.life -= dt;

        if (p.life <= 0) {
          burst.splice(i, 1);
          continue;
        }

        ctx.save();

        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = "#ffe9a3";
        ctx.shadowColor = "#ffcf54";
        ctx.shadowBlur = 12;

        ctx.beginPath();

        ctx.arc(
          p.x,
          p.y,
          p.size,
          0,
          Math.PI * 2,
        );

        ctx.fill();
        ctx.restore();
      }
    };

    // ------------------------------------------
    // Main animation
    // ------------------------------------------

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.04);

      lastTime = now;

      const time = (now - startTime) / 1000;

      ctx.clearRect(0, 0, width, height);

      drawSnow(dt);

      if (imageReady) {
        const reveal = reduceMotion
          ? 1
          : clamp((time - 1.2) / 6);

        const formation = reduceMotion
          ? 1
          : clamp((time - 0.5) / 6.5);

        drawParticles(time, formation);

        drawTreeReveal(reveal, time);

        // Star glow.
        const starProgress = reduceMotion
          ? 1
          : clamp((time - 6.5) / 1.5);

        const starPulse =
          0.65 + Math.sin(time * 2.5) * 0.12;

        drawGlow(
          starX,
          starY,
          75,
          "#ffd66b",
          starProgress * starPulse,
        );
      }

      drawBurst(dt);

      burstCooldown = Math.max(
        0,
        burstCooldown - dt,
      );

      animationId = requestAnimationFrame(animate);
    };

    // ------------------------------------------
    // Pointer interaction
    // ------------------------------------------

    const updatePointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();

      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    };

    const clearPointer = () => {
      pointer.active = false;
      pointer.x = -1000;
      pointer.y = -1000;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (!imageReady) return;

      const rect = canvas.getBoundingClientRect();

      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      const distance = Math.hypot(
        x - starX,
        y - starY,
      );

      if (distance < 65 && burstCooldown <= 0) {
        createBurst();
        burstCooldown = 0.35;
      }
    };

    // ------------------------------------------
    // Image loading
    // ------------------------------------------

    const handleImageLoad = () => {
      imageReady = true;
      resize();
    };

    const handleImageError = () => {
      console.error(
        "Không thể tải /assets/christmas-tree.png. " +
          "Hãy kiểm tra public/assets/christmas-tree.png",
      );
    };

    treeImage.addEventListener("load", handleImageLoad);
    treeImage.addEventListener("error", handleImageError);

    resize();

    if (treeImage.complete && treeImage.naturalWidth > 0) {
      handleImageLoad();
    }

    startTime = performance.now();
    lastTime = startTime;

    animationId = requestAnimationFrame(animate);

    window.addEventListener("resize", resize);

    canvas.addEventListener("pointermove", updatePointer);
    canvas.addEventListener("pointerleave", clearPointer);
    canvas.addEventListener("pointerdown", handlePointerDown);

    return () => {
      cancelAnimationFrame(animationId);

      window.removeEventListener("resize", resize);

      canvas.removeEventListener("pointermove", updatePointer);
      canvas.removeEventListener("pointerleave", clearPointer);
      canvas.removeEventListener("pointerdown", handlePointerDown);

      treeImage.removeEventListener("load", handleImageLoad);
      treeImage.removeEventListener("error", handleImageError);

      treeImage.src = "";
    };
  }, [replayKey]);

  // ------------------------------------------
  // Replay
  // ------------------------------------------

  const replay = () => {
    setReplayKey((key) => key + 1);
  };

  // ------------------------------------------
  // Render
  // ------------------------------------------

  return (
    <main className="magic-scene">
      <canvas
        ref={canvasRef}
        className="magic-canvas"
        aria-label="Interactive fantasy Christmas tree"
      />

      <div className="magic-greeting" key={replayKey}>
        <h1>Merry Christmas</h1>

        <p>
          Merry Christmas, love. Thank you for turning ordinary days into warmth and making everywhere feel like home
        </p>
      </div>

      <div className="magic-controls">
        <button
          className="replay-button"
          onClick={replay}
          type="button"
        >
          <span aria-hidden="true">↻</span>
          Replay
        </button>
      </div>
    </main>
  );
}
