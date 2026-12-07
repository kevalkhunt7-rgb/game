import React, { useEffect, useRef, useState, useCallback } from 'react';
import flySound1 from '../assets/e bhosdike.mp3';
import flySound2 from '../assets/teri maki sound.mp3';
import hitSound1 from '../assets/sec sound.mp3';
import hitSound2 from '../assets/teri maka.mp3';
// Cropped head from your reference image (transparent PNG). If the file is
// missing or fails to load, the vector face below is used as a fallback.
import headPhoto from "../assets/HEAD.jpg";

export default function MosquitoGame({
  className = 'h-screen w-screen',
  storageKey = 'gta6_mosquito_best',
  onScoreChange,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const headImgRef = useRef(null);

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(() => {
    const saved = localStorage.getItem(storageKey);
    return saved ? parseInt(saved, 10) : 0;
  });
  const [streak, setStreak] = useState(0);
  const [strictMode, setStrictMode] = useState(false);
  const [lives, setLives] = useState(3);
  const [isMuted, setIsMuted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const gameRef = useRef({
    width: 900,
    height: 700,
    score: 0,
    streak: 0,
    strictMode: false,
    lives: 3,
    isMuted: false,
    isPaused: false,
    gameOver: false,
    hitstopTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    pointer: { x: 0, y: 0, isDown: false },
    character: {
      x: 450,
      y: 540,
      mood: 'neutral', // 'neutral' | 'happy' | 'annoyed'
      moodTimer: 0,
      blinkTimer: 2.2,
      isBlinking: false,
    },
    mosquito: {
      active: true,
      x: 450,
      y: 220,
      vx: 270,
      vy: -140,
      radius: 22,
      wingPhase: 0,
      wobbleTime: 0,
      dashTimer: 1.2,
      respawnTimer: 0,
      voiceTimer: 1.4,
    },
    slap: {
      active: false,
      startX: 0,
      startY: 0,
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
      angle: 0,
      progress: 0,
      afterimages: [],
    },
    particles: [],
    splats: [],
    popups: [],
  });

  const audioCtxRef = useRef(null);
  const flyVoiceTracksRef = useRef([]);
  const hitVoiceTracksRef = useRef([]);
  const activeVoiceRef = useRef(null);

  useEffect(() => {
    gameRef.current.strictMode = strictMode;
  }, [strictMode]);

  useEffect(() => {
    gameRef.current.isMuted = isMuted;
    if (isMuted && activeVoiceRef.current) {
      activeVoiceRef.current.pause();
      activeVoiceRef.current.currentTime = 0;
    }
  }, [isMuted]);

  useEffect(() => {
    gameRef.current.isPaused = isPaused;
  }, [isPaused]);

  // Load the head photo once
  useEffect(() => {
    const img = new Image();
    img.src = headPhoto;
    headImgRef.current = img;
  }, []);

  // Preload flying & hit voice clips from src/assets/
  useEffect(() => {
    const f1 = new Audio(flySound1);
    const f2 = new Audio(flySound2);
    f1.preload = 'auto';
    f2.preload = 'auto';
    flyVoiceTracksRef.current = [f1, f2];

    const h1 = new Audio(hitSound1);
    const h2 = new Audio(hitSound2);
    h1.preload = 'auto';
    h2.preload = 'auto';
    hitVoiceTracksRef.current = [h1, h2];

    return () => {
      [...flyVoiceTracksRef.current, ...hitVoiceTracksRef.current].forEach((audio) => {
        audio.pause();
        audio.currentTime = 0;
      });
    };
  }, []);

  const playRandomFlyingVoice = useCallback(() => {
    const state = gameRef.current;
    if (state.isMuted || state.isPaused || state.gameOver || !state.mosquito.active) return;

    const tracks = flyVoiceTracksRef.current;
    if (!tracks.length) return;
    if (activeVoiceRef.current && !activeVoiceRef.current.paused) return;

    const chosen = tracks[Math.floor(Math.random() * tracks.length)];
    chosen.currentTime = 0;
    chosen.volume = 0.85;
    activeVoiceRef.current = chosen;
    chosen.play().catch(() => {});
  }, []);

  const playRandomHitVoice = useCallback(() => {
    const state = gameRef.current;
    if (state.isMuted) return;

    const tracks = hitVoiceTracksRef.current;
    if (!tracks.length) return;

    if (activeVoiceRef.current) {
      activeVoiceRef.current.pause();
      activeVoiceRef.current.currentTime = 0;
    }

    const chosen = tracks[Math.floor(Math.random() * tracks.length)];
    chosen.currentTime = 0;
    chosen.volume = 1.0;
    activeVoiceRef.current = chosen;
    chosen.play().catch(() => {});
  }, []);

  const playSfx = useCallback((type) => {
    if (gameRef.current.isMuted) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (type === 'slap') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        gain.gain.setValueAtTime(0.45, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'whoosh') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      }
    } catch {
      // Ignore audio errors
    }
  }, []);

  const spawnMosquito = useCallback((width, height) => {
    const state = gameRef.current;
    const m = state.mosquito;
    const speedMultiplier = 1 + Math.min(state.score * 0.025, 0.75);
    const baseSpeed = 270 * speedMultiplier;

    const edge = Math.floor(Math.random() * 3);
    if (edge === 0) {
      m.x = 55;
      m.y = 115 + Math.random() * Math.max(80, height * 0.42);
    } else if (edge === 1) {
      m.x = Math.max(110, width - 55);
      m.y = 115 + Math.random() * Math.max(80, height * 0.42);
    } else {
      m.x = 100 + Math.random() * Math.max(100, width - 200);
      m.y = 105;
    }

    const angle = Math.random() * Math.PI * 2;
    m.vx = Math.cos(angle) * baseSpeed;
    m.vy = Math.sin(angle) * baseSpeed;
    m.active = true;
    m.dashTimer = 1.0 + Math.random() * 0.9;
    m.voiceTimer = 1.2 + Math.random() * 1.6;
  }, []);

  const resetGame = useCallback(() => {
    const state = gameRef.current;
    state.score = 0;
    state.streak = 0;
    state.lives = 3;
    state.gameOver = false;
    state.isPaused = false;
    state.particles = [];
    state.splats = [];
    state.popups = [];
    state.slap.active = false;
    state.character.mood = 'neutral';

    setScore(0);
    setStreak(0);
    setLives(3);
    setGameOver(false);
    setIsPaused(false);
    if (onScoreChange) onScoreChange(0);

    spawnMosquito(state.width, state.height);
    playRandomFlyingVoice();
  }, [onScoreChange, playRandomFlyingVoice, spawnMosquito]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');

    let animationFrameId;
    let lastTime = performance.now();

    // Any mosquito within this many px of the arrow's path gets killed.
    // Lower = stricter, higher = more forgiving.
    const LINE_REACH = 40;

    const distToSegment = (px, py, x1, y1, x2, y2) => {
      const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
      if (l2 === 0) return Math.hypot(px - x1, py - y1);
      let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
    };

    // Local (character-space) point the arrow shoots from
    const HAND = { x: 20, y: 4 };

    const getScale = (state) => Math.min(1.15, Math.max(0.75, state.width / 850));

    // World position of the resting hand — the dashed line and slap start here
    const getHand = (state) => {
      const s = getScale(state);
      return {
        x: state.character.x + HAND.x * s,
        y: state.character.y + HAND.y * s,
      };
    };

    const updateCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const width = Math.max(320, rect.width);
      const height = Math.max(360, rect.height);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      gameRef.current.width = width;
      gameRef.current.height = height;
      gameRef.current.character.x = width / 2;
      gameRef.current.character.y = height * 0.77;
    };

    updateCanvasSize();
    const resizeObserver = new ResizeObserver(updateCanvasSize);
    resizeObserver.observe(container);

    spawnMosquito(gameRef.current.width, gameRef.current.height);

    const getCanvasCoords = (e) => {
      const rect = canvas.getBoundingClientRect();
      const point = e.touches && e.touches[0] ? e.touches[0] : e;
      return {
        x: point.clientX - rect.left,
        y: point.clientY - rect.top,
      };
    };

    const onPointerDown = (e) => {
      const state = gameRef.current;
      if (state.isPaused || state.gameOver) return;

      if (!audioCtxRef.current) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioContext();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }

      const pos = getCanvasCoords(e);
      state.pointer.x = pos.x;
      state.pointer.y = pos.y;
      state.pointer.isDown = true;
    };

    const onPointerMove = (e) => {
      const state = gameRef.current;
      if (!state.pointer.isDown) return;
      const pos = getCanvasCoords(e);
      state.pointer.x = pos.x;
      state.pointer.y = pos.y;
    };

    const onPointerUp = () => {
      const state = gameRef.current;
      if (!state.pointer.isDown || state.isPaused || state.gameOver) return;
      state.pointer.isDown = false;

      if (state.slap.active) return;

      // Slap launches from the stick-figure's hand, exactly like the dashed line
      const hand = getHand(state);
      const startX = hand.x;
      const startY = hand.y;
      const targetX = state.pointer.x;
      const targetY = state.pointer.y;
      const angle = Math.atan2(targetY - startY, targetX - startX);

      state.slap = {
        active: true,
        startX,
        startY,
        targetX,
        targetY,
        currentX: startX,
        currentY: startY,
        angle,
        progress: 0,
        hit: false,
        afterimages: [],
      };
    };

    canvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);

    canvas.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    const spawnHitEffects = (x, y) => {
      gameRef.current.splats.push({
        x,
        y,
        alpha: 0.25,
        rotation: Math.random() * Math.PI * 2,
      });

      const colors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#18181b'];
      for (let i = 0; i < 22; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 130 + Math.random() * 320;
        gameRef.current.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 70,
          size: 4 + Math.random() * 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 14,
        });
      }
    };

    // === BED + CHARACTER (matches reference image) ===
    const drawCharacterAndBed = (ctx, char, mosquito) => {
      ctx.save();
      ctx.translate(char.x, char.y);

      const scale = getScale(gameRef.current);
      ctx.scale(scale, scale);

      // Soft floor shadow under the bed
      ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
      ctx.beginPath();
      ctx.ellipse(5, 86, 178, 22, -0.04, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Dark bed legs
      ctx.fillStyle = '#1c1917';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 4.5;

      ctx.beginPath();
      ctx.moveTo(-162, 34);
      ctx.lineTo(-162, 68);
      ctx.lineTo(-150, 66);
      ctx.lineTo(-150, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-104, 46);
      ctx.lineTo(-104, 84);
      ctx.lineTo(-91, 82);
      ctx.lineTo(-91, 48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(96, 52);
      ctx.lineTo(96, 90);
      ctx.lineTo(110, 86);
      ctx.lineTo(110, 50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(146, 36);
      ctx.lineTo(146, 68);
      ctx.lineTo(157, 65);
      ctx.lineTo(157, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2. Headboard (white panel, thick dark frame)
      ctx.fillStyle = '#f4f4f5';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(-164, 34);
      ctx.lineTo(-164, -52);
      ctx.lineTo(-76, -80);
      ctx.lineTo(-76, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 3. Dark charcoal pillow
      ctx.fillStyle = '#27272a';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-150, 22);
      ctx.lineTo(-150, -34);
      ctx.lineTo(-86, -54);
      ctx.lineTo(-86, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 4. Bed side frame rail
      ctx.fillStyle = '#27272a';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-164, 24);
      ctx.lineTo(106, 52);
      ctx.lineTo(158, 36);
      ctx.lineTo(158, 48);
      ctx.lineTo(106, 66);
      ctx.lineTo(-164, 38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 5. Head
      ctx.save();
      ctx.translate(-98, -14);
      ctx.rotate(-0.14);

      const photo = headImgRef.current;
      if (photo && photo.complete && photo.naturalWidth) {
        // Real head photo pasted on the stick-figure body (like the reference)
        ctx.drawImage(photo, -36, -50, 72, 80);
      } else {
        // Vector fallback face
        ctx.fillStyle = '#261c16';
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-29, 4);
        ctx.quadraticCurveTo(-34, -28, -4, -34);
        ctx.quadraticCurveTo(24, -36, 30, -10);
        ctx.quadraticCurveTo(32, 4, 24, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const skinGrad = ctx.createRadialGradient(-2, -4, 4, 0, 2, 29);
        skinGrad.addColorStop(0, '#e5a97e');
        skinGrad.addColorStop(1, '#c68458');
        ctx.fillStyle = skinGrad;
        ctx.beginPath();
        ctx.ellipse(2, 3, 25, 29, 0.05, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#261c16';
        ctx.beginPath();
        ctx.moveTo(-24, -6);
        ctx.quadraticCurveTo(-18, -32, 8, -31);
        ctx.quadraticCurveTo(24, -29, 27, -14);
        ctx.quadraticCurveTo(14, -21, 2, -16);
        ctx.quadraticCurveTo(-10, -21, -24, -6);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#9ca3af';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-4, -29);
        ctx.quadraticCurveTo(4, -24, 12, -23);
        ctx.stroke();

        ctx.fillStyle = '#d4d4d8';
        ctx.strokeStyle = '#a1a1aa';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-18, 8);
        ctx.quadraticCurveTo(-19, 27, 2, 31);
        ctx.quadraticCurveTo(22, 28, 23, 9);
        ctx.quadraticCurveTo(17, 17, 11, 13);
        ctx.quadraticCurveTo(3, 7, -6, 13);
        ctx.quadraticCurveTo(-13, 17, -18, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e4e4e7';
        ctx.beginPath();
        ctx.ellipse(3, 25, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eyes track the mosquito
        const dx = mosquito.x - (char.x - 98);
        const dy = mosquito.y - (char.y - 14);
        const dist = Math.hypot(dx, dy) || 1;
        const lookX = (dx / dist) * 2.6;
        const lookY = (dy / dist) * 2.6;

        ctx.strokeStyle = '#261c16';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-16, -12);
        ctx.quadraticCurveTo(-10, -15, -4, -12);
        ctx.moveTo(6, -12);
        ctx.quadraticCurveTo(12, -15, 18, -12);
        ctx.stroke();

        if (char.isBlinking) {
          ctx.strokeStyle = '#3f2e26';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-14, -5);
          ctx.lineTo(-5, -5);
          ctx.moveTo(7, -5);
          ctx.lineTo(16, -5);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(-9.5, -5, 5, 3.8, 0, 0, Math.PI * 2);
          ctx.ellipse(11.5, -5, 5, 3.8, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#18181b';
          ctx.beginPath();
          ctx.arc(-9.5 + lookX, -5 + lookY, 2.3, 0, Math.PI * 2);
          ctx.arc(11.5 + lookX, -5 + lookY, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.roundRect(-18, -11, 16, 13, 4);
        ctx.roundRect(4, -11, 16, 13, 4);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-2, -5);
        ctx.lineTo(4, -5);
        ctx.moveTo(-23, -6);
        ctx.lineTo(-18, -6);
        ctx.stroke();

        ctx.strokeStyle = '#9a5b36';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(1, -4);
        ctx.lineTo(0, 6);
        ctx.lineTo(4, 7);
        ctx.stroke();

        if (char.mood === 'happy') {
          ctx.fillStyle = '#991b1b';
          ctx.beginPath();
          ctx.arc(3, 17, 5.5, 0, Math.PI);
          ctx.closePath();
          ctx.fill();
        } else if (char.mood === 'annoyed') {
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-2, 19);
          ctx.quadraticCurveTo(3, 15, 8, 19);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#7f1d1d';
          ctx.strokeStyle = '#b97a57';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(3, 18, 5, 3.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.restore();

      // 6. Dark slate-teal blanket collar fold
      ctx.fillStyle = '#1e3538';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-114, 24);
      ctx.lineTo(-68, -14);
      ctx.lineTo(-34, -10);
      ctx.lineTo(-76, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 7. Medium-grey main blanket
      ctx.fillStyle = '#8b9098';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-76, 30);
      ctx.lineTo(-34, -10);
      ctx.lineTo(126, 8);
      ctx.quadraticCurveTo(156, 12, 154, 36);
      ctx.lineTo(106, 52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 8. Stick-figure body drawn on the blanket
      // (the slapping arm is drawn separately so it can stretch)
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      // Spine
      ctx.moveTo(-36, 8);
      ctx.lineTo(44, 18);
      // Resting arm (bent down)
      ctx.moveTo(-14, 10);
      ctx.lineTo(-22, 24);
      ctx.lineTo(-4, 27);
      // Upper leg
      ctx.moveTo(44, 18);
      ctx.lineTo(108, 22);
      ctx.lineTo(114, 12);
      // Lower leg
      ctx.moveTo(44, 18);
      ctx.lineTo(104, 32);
      ctx.lineTo(110, 23);
      ctx.stroke();

      // Blanket crease shadows
      ctx.strokeStyle = 'rgba(24, 24, 27, 0.25)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(28, 38);
      ctx.quadraticCurveTo(44, 26, 58, 20);
      ctx.moveTo(86, 44);
      ctx.quadraticCurveTo(100, 32, 114, 24);
      ctx.stroke();

      ctx.restore();
    };

    const drawMosquito = (ctx, m) => {
      if (!m.active) return;
      ctx.save();
      ctx.translate(m.x, m.y);

      const facing = m.vx >= 0 ? 1 : -1;
      ctx.scale(facing, 1);

      ctx.strokeStyle = 'rgba(24, 24, 27, 0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, -4);
      ctx.lineTo(-36, -4);
      ctx.moveTo(-18, 5);
      ctx.lineTo(-30, 5);
      ctx.stroke();

      const wingFlap = Math.sin(m.wingPhase) * 0.5;
      ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;

      ctx.save();
      ctx.rotate(-0.45 + wingFlap);
      ctx.beginPath();
      ctx.ellipse(-5, -13, 13, 5.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(-0.25 - wingFlap);
      ctx.beginPath();
      ctx.ellipse(-9, -11, 11, 5, -0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-3, 4);
      ctx.lineTo(-9, 15);
      ctx.lineTo(-14, 19);
      ctx.moveTo(1, 5);
      ctx.lineTo(-2, 16);
      ctx.lineTo(-5, 21);
      ctx.moveTo(5, 4);
      ctx.lineTo(10, 14);
      ctx.lineTo(14, 18);
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(-8, 2, 9.5, 4.8, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-11, -2);
      ctx.lineTo(-9, 6);
      ctx.moveTo(-6, -2);
      ctx.lineTo(-4, 6);
      ctx.stroke();

      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(2, 0, 5.2, 0, Math.PI * 2);
      ctx.arc(9, -1, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, -1);
      ctx.lineTo(23, -1);
      ctx.stroke();

      ctx.restore();
    };

    // Black arrow, tip at (x, y), pointing along `angle`
    const drawArrow = (ctx, x, y, angle, alpha = 1, scale = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      ctx.fillStyle = '#18181b';
      ctx.strokeStyle = '#18181b';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Shaft
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.lineTo(-10, 0);
      ctx.stroke();

      // Head
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(-17, -11);
      ctx.lineTo(-17, 11);
      ctx.closePath();
      ctx.fill();

      // Tail feathers
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.lineTo(-56, -8);
      ctx.moveTo(-48, 0);
      ctx.lineTo(-56, 8);
      ctx.moveTo(-40, 0);
      ctx.lineTo(-48, -8);
      ctx.moveTo(-40, 0);
      ctx.lineTo(-48, 8);
      ctx.stroke();

      ctx.restore();
    };

    const render = (now) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      const state = gameRef.current;
      const { width, height } = state;

      if (!state.isPaused && !state.gameOver) {
        if (state.hitstopTimer > 0) {
          state.hitstopTimer -= dt;
        } else {
          if (state.shakeTimer > 0) state.shakeTimer -= dt;

          const char = state.character;
          char.blinkTimer -= dt;
          if (char.blinkTimer <= 0) {
            char.isBlinking = !char.isBlinking;
            char.blinkTimer = char.isBlinking ? 0.14 : 2.2 + Math.random() * 2.5;
          }
          if (char.moodTimer > 0) {
            char.moodTimer -= dt;
            if (char.moodTimer <= 0) char.mood = 'neutral';
          }

          const m = state.mosquito;
          if (m.active) {
            m.wingPhase += dt * 65;
            m.wobbleTime += dt * 6.5;
            m.dashTimer -= dt;

            m.voiceTimer -= dt;
            if (m.voiceTimer <= 0) {
              playRandomFlyingVoice();
              m.voiceTimer = 3.0 + Math.random() * 2.5;
            }

            if (m.dashTimer <= 0) {
              const speedMultiplier = 1 + Math.min(state.score * 0.025, 0.75);
              const speed = (260 + Math.random() * 110) * speedMultiplier;
              const newAngle = Math.random() * Math.PI * 2;
              m.vx = Math.cos(newAngle) * speed;
              m.vy = Math.sin(newAngle) * speed;
              m.dashTimer = 0.9 + Math.random() * 0.9;
            }

            const jitterX = Math.cos(m.wobbleTime * 1.4) * 65;
            const jitterY = Math.sin(m.wobbleTime * 1.8) * 65;

            m.x += (m.vx + jitterX) * dt;
            m.y += (m.vy + jitterY) * dt;

            const padX = 45;
            const minY = 95;
            const maxY = Math.max(minY + 80, height * 0.62);

            if (m.x < padX) {
              m.x = padX;
              m.vx = Math.abs(m.vx);
            } else if (m.x > width - padX) {
              m.x = width - padX;
              m.vx = -Math.abs(m.vx);
            }

            if (m.y < minY) {
              m.y = minY;
              m.vy = Math.abs(m.vy);
            } else if (m.y > maxY) {
              m.y = maxY;
              m.vy = -Math.abs(m.vy);
            }
          } else {
            m.respawnTimer -= dt;
            if (m.respawnTimer <= 0) {
              spawnMosquito(width, height);
            }
          }

          // === SLAP: arrow flies along the dashed line and kills the mosquito
          // the moment it touches the line of attack ===
          const slap = state.slap;
          if (slap.active) {
            slap.progress += dt * 7.8;
            const t = Math.min(slap.progress, 1);
            const ease = 1 - Math.pow(1 - t, 3);

            slap.currentX = slap.startX + (slap.targetX - slap.startX) * ease;
            slap.currentY = slap.startY + (slap.targetY - slap.startY) * ease;

            slap.afterimages.push({ x: slap.currentX, y: slap.currentY });
            if (slap.afterimages.length > 5) slap.afterimages.shift();

            if (
              m.active &&
              !slap.hit &&
              distToSegment(
                m.x,
                m.y,
                slap.startX,
                slap.startY,
                slap.currentX,
                slap.currentY
              ) <= m.radius + LINE_REACH
            ) {
              slap.hit = true;
              m.active = false;
              m.respawnTimer = 0.75;

              state.score += 1;
              state.streak += 1;
              setScore(state.score);
              setStreak(state.streak);
              if (onScoreChange) onScoreChange(state.score);

              if (state.score > bestScore) {
                setBestScore(state.score);
                localStorage.setItem(storageKey, String(state.score));
              }

              playSfx('slap');
              playRandomHitVoice();

              state.hitstopTimer = 0.055;
              state.shakeTimer = 0.18;
              state.shakeIntensity = 9;

              state.character.mood = 'happy';
              state.character.moodTimer = 1.1;

              spawnHitEffects(m.x, m.y);
              state.popups.push({
                x: m.x,
                y: m.y - 12,
                text: '+1',
                alpha: 1,
                vy: -75,
              });
            }

            if (slap.progress >= 1) {
              slap.active = false;

              if (!slap.hit) {
                playSfx('whoosh');
                state.streak = 0;
                setStreak(0);
                state.character.mood = 'annoyed';
                state.character.moodTimer = 0.9;

                state.popups.push({
                  x: slap.targetX,
                  y: slap.targetY,
                  text: 'MISS!',
                  alpha: 1,
                  vy: -55,
                  isMiss: true,
                });

                if (state.strictMode) {
                  state.lives -= 1;
                  setLives(state.lives);
                  if (state.lives <= 0) {
                    state.gameOver = true;
                    setGameOver(true);
                  }
                }
              }
            }
          }

          for (let i = state.particles.length - 1; i >= 0; i--) {
            const p = state.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 650 * dt;
            p.rotation += p.vRot * dt;
            p.alpha -= dt * 1.4;
            if (p.alpha <= 0) state.particles.splice(i, 1);
          }

          for (let i = state.popups.length - 1; i >= 0; i--) {
            const pop = state.popups[i];
            pop.y += pop.vy * dt;
            pop.alpha -= dt * 1.3;
            if (pop.alpha <= 0) state.popups.splice(i, 1);
          }
        }
      }

      // === RENDER SCENE ===
      ctx.save();

      if (state.shakeTimer > 0) {
        const sx = (Math.random() - 0.5) * state.shakeIntensity * 2;
        const sy = (Math.random() - 0.5) * state.shakeIntensity * 2;
        ctx.translate(sx, sy);
      }

      ctx.fillStyle = '#f8f8f9';
      ctx.fillRect(0, 0, width, height);

      state.splats.forEach((s) => {
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rotation);
        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.arc(7, -4, 3, 0, Math.PI * 2);
        ctx.arc(-6, 5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      drawCharacterAndBed(ctx, state.character, state.mosquito);

      // Resting / aiming arrow: sits on the figure and rotates with the aim line
      if (!state.slap.active) {
        const h = getHand(state);
        let ang = -Math.PI / 2;
        if (state.pointer.isDown && !state.isPaused && !state.gameOver) {
          ang = Math.atan2(state.pointer.y - h.y, state.pointer.x - h.x);
        }
        const sc = 0.8;
        drawArrow(
          ctx,
          h.x + Math.cos(ang) * 48 * sc,
          h.y + Math.sin(ang) * 48 * sc,
          ang,
          1,
          sc
        );
      }

      // Dashed aiming line from the hand to the crosshair
      if (state.pointer.isDown && !state.isPaused && !state.gameOver) {
        const hand = getHand(state);

        ctx.save();
        ctx.strokeStyle = '#18181b';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(hand.x, hand.y);
        ctx.lineTo(state.pointer.x, state.pointer.y);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(state.pointer.x, state.pointer.y, 17, 0, Math.PI * 2);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(state.pointer.x, state.pointer.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ef4444';
        ctx.fill();
        ctx.restore();
      }

      drawMosquito(ctx, state.mosquito);

      if (state.slap.active) {
        state.slap.afterimages.forEach((img, idx) => {
          drawArrow(ctx, img.x, img.y, state.slap.angle, (idx + 1) * 0.08, 0.95);
        });
        drawArrow(
          ctx,
          state.slap.currentX,
          state.slap.currentY,
          state.slap.angle,
          1,
          1
        );
      }

      state.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      });

      state.popups.forEach((pop) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pop.alpha);
        ctx.font = '900 22px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = pop.isMiss ? '#ef4444' : '#16a34a';
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      });

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      canvas.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
    };
  }, [
    bestScore,
    onScoreChange,
    playRandomFlyingVoice,
    playRandomHitVoice,
    playSfx,
    spawnMosquito,
    storageKey,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden select-none bg-[#f8f8f9] font-sans text-zinc-900 ${className}`}
    >
      {/* Game Canvas */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-crosshair touch-none"
      />

      {/* Top-Left Hearts (visible in 3-Lives Mode) */}
      {strictMode && (
        <div className="pointer-events-none absolute top-4 left-5 flex items-center gap-2">
          {[...Array(3)].map((_, idx) => (
            <span
              key={idx}
              className={`text-lg transition-all duration-200 ${
                idx < lives ? 'scale-100 opacity-100' : 'scale-75 opacity-20 grayscale'
              }`}
            >
              💗
            </span>
          ))}
        </div>
      )}

      {/* Top-Center Score, BEST & Streak HUD */}
      <div className="pointer-events-none absolute top-3 left-1/2 flex -translate-x-1/2 flex-col items-center text-center">
        <div className="text-5xl leading-none font-black tracking-tight text-slate-900">
          {score}
        </div>
        <div className="mt-1 text-xs font-extrabold tracking-wider text-slate-500 uppercase">
          BEST {bestScore}
        </div>
        {streak > 0 && (
          <div className="mt-1 flex items-center gap-1 text-[11px] font-extrabold tracking-wide text-orange-500 uppercase">
            <span>🔥</span>
            <span>{streak} STREAK</span>
          </div>
        )}
      </div>

      {/* Top-Right Dark Floating Control Pill */}
      <div className="absolute top-3 right-4 flex items-center gap-3 rounded-2xl bg-[#27272a] px-3 py-2 text-white shadow-lg">
        <button
          type="button"
          onClick={() => {
            setStrictMode((prev) => !prev);
            setLives(3);
            gameRef.current.lives = 3;
          }}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold tracking-wide uppercase transition ${
            strictMode
              ? 'bg-[#ef4444] text-white'
              : 'bg-zinc-700 text-zinc-200 hover:bg-zinc-600'
          }`}
          title="Toggle 3 Lives / Endless Mode"
        >
          {strictMode ? '3 LIVES' : 'ENDLESS'}
        </button>

        <button
          type="button"
          onClick={() => setIsMuted((prev) => !prev)}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-200 transition hover:bg-zinc-700 hover:text-white"
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? (
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
            </svg>
          ) : (
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          )}
        </button>

        <div className="h-4 w-[1px] bg-zinc-600" />

        <button
          type="button"
          onClick={() => setIsPaused((prev) => !prev)}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-200 transition hover:bg-zinc-700 hover:text-white"
          title={isPaused ? 'Resume' : 'Pause'}
        >
          {isPaused ? (
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          ) : (
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            </svg>
          )}
        </button>
      </div>

      {/* Pause Overlay */}
      {isPaused && !gameOver && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-zinc-900/25 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-4 rounded-2xl bg-[#27272a] px-8 py-6 text-white shadow-xl">
            <h2 className="text-xl font-black tracking-tight">Game Paused</h2>
            <button
              type="button"
              onClick={() => setIsPaused(false)}
              className="rounded-xl bg-[#ef4444] px-6 py-2 text-sm font-extrabold text-white transition hover:bg-red-500"
            >
              Resume
            </button>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameOver && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-zinc-900/35 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-[#27272a] px-8 py-7 text-center text-white shadow-xl">
            <span className="rounded-md bg-[#ef4444]/20 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider text-[#ef4444] uppercase">
              Out of Lives
            </span>
            <h2 className="text-2xl font-black tracking-tight">Mosquito Won!</h2>
            <p className="text-xs font-semibold text-zinc-300">
              Score: <span className="font-black text-white">{score}</span> • Best:{' '}
              <span className="font-black text-white">{bestScore}</span>
            </p>
            <button
              type="button"
              onClick={resetGame}
              className="mt-2 rounded-xl bg-[#ef4444] px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-red-500"
            >
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
