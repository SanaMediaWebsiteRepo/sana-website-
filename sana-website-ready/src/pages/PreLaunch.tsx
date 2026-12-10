import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '@/src/components/ui/Logo';

const getLaunchDate = () => {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('reset') === 'true') {
      localStorage.removeItem('sana_launch_target');
      localStorage.removeItem('sana_launch_explored');
    }
    let stored = localStorage.getItem('sana_launch_target');
    if (!stored) {
      const target = String(Date.now() + 5000);
      localStorage.setItem('sana_launch_target', target);
      return new Date(Number(target));
    }
    return new Date(Number(stored));
  } catch (e) {
    return new Date(Date.now() + 5000);
  }
};

const LAUNCH_DATE = getLaunchDate();
const BASE_DATE   = new Date('2026-04-01T00:00:00');
const BASE_COUNT  = 400;

// ── Synth Audio Engine ────────────────────────────────────────────────────────
class SynthSounds {
  private static ctx: AudioContext | null = null;
  private static getCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  static playGong() {
    const ctx = this.getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const t = ctx.currentTime;
    const freqs = [80, 120, 150, 190, 240, 310];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.setValueAtTime(f + Math.sin(idx) * 2, t);
      
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.2 / freqs.length, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 4.0);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(t);
      osc.stop(t + 4.5);
    });

    const slName = ctx.createOscillator();
    const slGain = ctx.createGain();
    slName.frequency.setValueAtTime(440, t);
    slName.frequency.exponentialRampToValueAtTime(100, t + 0.3);
    
    slGain.gain.setValueAtTime(0, t);
    slGain.gain.linearRampToValueAtTime(0.05, t + 0.02);
    slGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    
    slName.connect(slGain);
    slGain.connect(ctx.destination);
    slName.start(t);
    slName.stop(t + 1.0);
  }

  static playChime() {
    const ctx = this.getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const delay = idx * 0.08;
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);
      
      gain.gain.setValueAtTime(0, t + delay);
      gain.gain.linearRampToValueAtTime(0.15, t + delay + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 1.5);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + 1.6);
    });
  }

  static playConfettiPop() {
    const ctx = this.getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const t = ctx.currentTime;

    // Helper to generate custom noise buffer safely
    const createNoiseBuffer = (duration: number) => {
      const size = ctx.sampleRate * duration;
      const buf = ctx.createBuffer(1, size, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < size; i++) {
        d[i] = Math.random() * 2 - 1;
      }
      return buf;
    };

    // 1. PITCH LAYER — the "pop" character:
    // - Oscillator type: sine
    // - Start frequency: 180hz, ramp down to 60hz over 0.08s
    // - Gain: starts at 0.8, exponential decay to 0.001 over 0.15s
    const pitchOsc = ctx.createOscillator();
    const pitchGain = ctx.createGain();
    pitchOsc.type = 'sine';
    pitchOsc.frequency.setValueAtTime(180, t);
    pitchOsc.frequency.exponentialRampToValueAtTime(60, t + 0.08);

    pitchGain.gain.setValueAtTime(0.8, t);
    pitchGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    pitchOsc.connect(pitchGain);
    pitchGain.connect(ctx.destination);
    pitchOsc.start(t);
    pitchOsc.stop(t + 0.15 + 0.05);

    // 2. BODY LAYER — fullness:
    // - Oscillator type: triangle  
    // - Start frequency: 120hz, ramp down to 45hz over 0.1s
    // - Gain: starts at 0.5, exponential decay to 0.001 over 0.12s
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(120, t);
    bodyOsc.frequency.exponentialRampToValueAtTime(45, t + 0.1);

    bodyGain.gain.setValueAtTime(0.5, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(t);
    bodyOsc.stop(t + 0.12 + 0.05);

    // 3. NOISE LAYER — the crack texture:
    // - Bandpass noise at 1200hz, Q of 4, duration 0.08s
    // - Gain: starts at 0.6, exponential decay to 0.001 over 0.08s
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = createNoiseBuffer(0.08);

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1200, t);
    noiseFilter.Q.setValueAtTime(4, t);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.6, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSource.start(t);
    noiseSource.stop(t + 0.08 + 0.05);

    // 4. SHIMMER TAIL:
    // - Highpass noise at 6000hz, duration 0.5s
    // - Gain: starts at 0.2, exponential decay to 0.001 over 0.5s
    const shimmerSource = ctx.createBufferSource();
    shimmerSource.buffer = createNoiseBuffer(0.5);

    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = 'highpass';
    shimmerFilter.frequency.setValueAtTime(6000, t);

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.2, t);
    shimmerGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

    shimmerSource.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmerSource.start(t);
    shimmerSource.stop(t + 0.5 + 0.05);

    // --- 3. HIGH-FIDELITY APPLAUSE: 20 Organic Clappers ---
    const playIndividualClap = (time: number, pan: number, freq1: number, freq2: number, q: number, vol: number) => {
      const duration = 0.025 + Math.random() * 0.035;
      const mainBuffer = createNoiseBuffer(duration);

      // A) Noise pre-burst 8ms before each clap at 4000Hz (finger snap attack)
      const pbTime = time - 0.008;
      const pbDuration = 0.006;
      if (pbTime >= t) {
        const pbBuffer = createNoiseBuffer(pbDuration);
        const pbSource = ctx.createBufferSource();
        pbSource.buffer = pbBuffer;

        const pbFilter = ctx.createBiquadFilter();
        pbFilter.type = 'bandpass';
        pbFilter.frequency.setValueAtTime(4000, pbTime);
        pbFilter.Q.setValueAtTime(4.0, pbTime);

        const pbGain = ctx.createGain();
        pbGain.gain.setValueAtTime(0, pbTime);
        pbGain.gain.linearRampToValueAtTime(vol * 0.7, pbTime + 0.001);
        pbGain.gain.exponentialRampToValueAtTime(0.0001, pbTime + pbDuration);

        pbSource.connect(pbFilter);
        pbFilter.connect(pbGain);

        if (ctx.createStereoPanner) {
          const panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime(pan, pbTime);
          pbGain.connect(panner);
          panner.connect(ctx.destination);
        } else {
          pbGain.connect(ctx.destination);
        }

        pbSource.start(pbTime);
        pbSource.stop(pbTime + pbDuration + 0.01);
      }

      // B) Main clapper sound with TWO parallel bandpass filters
      const mainSource = ctx.createBufferSource();
      mainSource.buffer = mainBuffer;

      const filter1 = ctx.createBiquadFilter();
      filter1.type = 'bandpass';
      filter1.frequency.setValueAtTime(freq1, time);
      filter1.Q.setValueAtTime(q, time);

      const filter2 = ctx.createBiquadFilter();
      filter2.type = 'bandpass';
      filter2.frequency.setValueAtTime(freq2, time);
      filter2.Q.setValueAtTime(q + 1.0, time);

      const mainGain = ctx.createGain();
      mainGain.gain.setValueAtTime(0, time);
      mainGain.gain.linearRampToValueAtTime(vol, time + 0.002);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      mainSource.connect(filter1);
      mainSource.connect(filter2);
      filter1.connect(mainGain);
      filter2.connect(mainGain);

      if (ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(pan, time);
        mainGain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        mainGain.connect(ctx.destination);
      }

      mainSource.start(time);
      mainSource.stop(time + duration + 0.01);
    };

    const numClappers = 20;
    for (let c = 0; c < numClappers; c++) {
      const clapperPan = (c / (numClappers - 1)) * 1.6 - 0.8;
      const clapperFreq1 = 900 + Math.random() * 500;   // 900-1400Hz
      const clapperFreq2 = 1800 + Math.random() * 800;  // 1800-2600Hz
      const clapperQ = 2.5 + Math.random() * 1.5;

      // Clapping starts at 0.2s after the pop
      let clapTime = 0.20 + Math.random() * 0.3;

      while (clapTime < 3.0) {
        let clapperVol = 0.08 + Math.random() * 0.08;

        // Build up faster: reach full volume by 0.6s
        if (clapTime < 0.6) {
          const progress = (clapTime - 0.2) / 0.4; // 0 to 1 scaling
          clapperVol *= (progress * 0.8 + 0.2);
        } else if (clapTime > 2.0) {
          // Sustain until 2.0s then fade out by 3.0s
          const fade = Math.max(0, (3.0 - clapTime) / 1.0);
          clapperVol *= fade;
        }

        playIndividualClap(t + clapTime, clapperPan, clapperFreq1, clapperFreq2, clapperQ, clapperVol);

        // Vary each clapper interval between 0.13s and 0.19s
        const interval = 0.13 + Math.random() * 0.06;
        clapTime += interval + (Math.random() * 0.02 - 0.01);
      }
    }
  }
}

// ── Realistic Pink Curtains Component ─────────────────────────────────────────
const RealisticCurtains: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const initialDelay = setTimeout(() => {
      setIsOpen(true);
      SynthSounds.playChime();
    }, 450);

    const completeDelay = setTimeout(() => {
      onComplete();
    }, 2800);

    return () => {
      clearTimeout(initialDelay);
      clearTimeout(completeDelay);
    };
  }, [onComplete]);

  const curtainGradient = `
    linear-gradient(to bottom, rgba(255, 255, 255, 0.12) 0%, rgba(0, 0, 0, 0.45) 100%),
    repeating-linear-gradient(
      90deg,
      #FF1493 0px,
      #FF4DA6 12px,
      #FF1493 24px,
      #C70066 36px,
      #8F0042 48px,
      #C70066 60px,
      #FF1493 72px
    )
  `;

  return (
    <div 
      className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden" 
      style={{ background: 'transparent' }}
    >
      {/* Top Valance (decorative horizontal drapery) */}
      <motion.div
        initial={{ y: 0 }}
        animate={isOpen ? { y: '-100%' } : { y: 0 }}
        transition={{ duration: 1.8, ease: [0.77, 0, 0.175, 1] }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 'clamp(50px, 12vh, 120px)',
          background: `
            linear-gradient(to bottom, transparent, rgba(0, 0, 0, 0.3)),
            repeating-linear-gradient(
              90deg,
              #FF1493 0px,
              #FF4DA6 16px,
              #FF1493 32px,
              #C70066 48px,
              #8F0042 64px,
              #C70066 80px,
              #FF1493 96px
            )
          `,
          boxShadow: '0 8px 16px rgba(0,0,0,0.25)',
          borderRadius: '0 0 16px 16px',
          zIndex: 10002,
        }}
      >
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 4,
          background: 'linear-gradient(90deg, #FFD700 0%, #FFA500 50%, #FFD700 100%)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
        }} />
      </motion.div>

      {/* Left Curtain Panel */}
      <motion.div
        initial={{ x: 0, scaleX: 1 }}
        animate={isOpen ? { x: '-100%', scaleX: 0.1 } : { x: 0, scaleX: 1 }}
        transition={{ duration: 1.8, ease: [0.77, 0, 0.175, 1] }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: '50vw',
          transformOrigin: 'left center',
          background: curtainGradient,
          boxShadow: '8px 0 24px rgba(0,0,0,0.4)',
          zIndex: 10001,
        }}
      >
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.18) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />
        <div style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: 25,
          background: 'linear-gradient(to right, transparent, rgba(0,0,0,0.4))'
        }} />
      </motion.div>

      {/* Right Curtain Panel */}
      <motion.div
        initial={{ x: 0, scaleX: 1 }}
        animate={isOpen ? { x: '100%', scaleX: 0.1 } : { x: 0, scaleX: 1 }}
        transition={{ duration: 1.8, ease: [0.77, 0, 0.175, 1] }}
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: '50vw',
          transformOrigin: 'right center',
          background: curtainGradient,
          boxShadow: '-8px 0 24px rgba(0,0,0,0.4)',
          zIndex: 10001,
        }}
      >
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 70% 20%, rgba(255,255,255,0.18) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />
        <div style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 25,
          background: 'linear-gradient(to left, transparent, rgba(0,0,0,0.4))'
        }} />
      </motion.div>
    </div>
  );
};

function pad(n: number) { return String(Math.max(0, n)).padStart(2, '0'); }

function getTimeLeft() {
  const diff = Math.max(0, LAUNCH_DATE.getTime() - Date.now());
  return {
    days:    Math.floor(diff / 86400000),
    hours:   Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000)  / 60000),
    seconds: Math.floor((diff % 60000)    / 1000),
    done:    diff === 0,
  };
}

function getLaunchProgress(): number {
  const total   = LAUNCH_DATE.getTime() - BASE_DATE.getTime();
  const elapsed = total - Math.max(0, LAUNCH_DATE.getTime() - Date.now());
  return Math.min(100, (elapsed / total) * 100);
}

function useMousePosition() {
  const [pos, setPos] = useState({ x: 0.5, y: 0.5 });
  useEffect(() => {
    const h = (e: MouseEvent) =>
      setPos({ x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight });
    window.addEventListener('mousemove', h);
    return () => window.removeEventListener('mousemove', h);
  }, []);
  return pos;
}

// ── Particle network canvas ───────────────────────────────────────────────────
const ParticleNetwork: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);
  const mouseRef  = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx    = canvas.getContext('2d')!;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const onMouse = (e: MouseEvent) => { mouseRef.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener('mousemove', onMouse);

    const COUNT    = Math.min(55, Math.floor(window.innerWidth / 22));
    const MAX_DIST = 140;
    const MX_DIST  = 180;

    type P = { x:number;y:number;vx:number;vy:number;r:number;base:number;alpha:number;pulse:number;ps:number };
    const pts: P[] = Array.from({ length: COUNT }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r:  Math.random() * 1.4 + 0.5,
      base:  Math.random() * 0.3 + 0.1,
      alpha: 0,
      pulse: Math.random() * Math.PI * 2,
      ps:    0.007 + Math.random() * 0.01,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const { x: mx, y: my } = mouseRef.current;
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy; p.pulse += p.ps;
        if (p.x < -8) p.x = canvas.width + 8;
        if (p.x > canvas.width + 8) p.x = -8;
        if (p.y < -8) p.y = canvas.height + 8;
        if (p.y > canvas.height + 8) p.y = -8;
        p.alpha = p.base + Math.sin(p.pulse) * 0.08;
        const dx = p.x - mx, dy = p.y - my, md = Math.sqrt(dx*dx+dy*dy);
        if (md < MX_DIST && md > 0) { const f=(MX_DIST-md)/MX_DIST; p.vx+=(dx/md)*f*0.03; p.vy+=(dy/md)*f*0.03; }
        p.vx *= 0.999; p.vy *= 0.999;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
        ctx.fillStyle = `rgba(0,0,0,${p.alpha * 0.35})`; ctx.fill();
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i+1; j < pts.length; j++) {
          const a=pts[i], b=pts[j];
          const dx=a.x-b.x, dy=a.y-b.y, d=Math.sqrt(dx*dx+dy*dy);
          if (d < MAX_DIST) {
            const s = 1-d/MAX_DIST;
            const midX=(a.x+b.x)/2, midY=(a.y+b.y)/2;
            const mdx=midX-mx, mdy=midY-my, md2=Math.sqrt(mdx*mdx+mdy*mdy);
            const boost = md2 < MX_DIST ? (MX_DIST-md2)/MX_DIST*0.15 : 0;
            ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y);
            ctx.strokeStyle=`rgba(0,0,0,${s*0.06+boost})`; ctx.lineWidth=s*0.7; ctx.stroke();
          }
        }
      }
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouse);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ position:'fixed',inset:0,zIndex:1,pointerEvents:'none',opacity:0.5 }}/>;
};

// ── Grain overlay ─────────────────────────────────────────────────────────────
const Grain: React.FC = () => (
  <div style={{ position:'fixed',inset:0,zIndex:2,pointerEvents:'none',opacity:0.04,mixBlendMode:'overlay' }}>
    <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
      <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
      <rect width="100%" height="100%" filter="url(#g)"/>
    </svg>
  </div>
);

// ── Confetti/Sprinkles canvas ───────────────────────────────────────────────
const ConfettiCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx    = canvas.getContext('2d')!;
    const resize = () => { 
      canvas.width = window.innerWidth; 
      canvas.height = window.innerHeight; 
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#FF1493','#FF69B4','#FFB6C1','#FFD700','#ffffff','#FF0066','#cc44aa'];
    const COUNT = 200;
    
    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      rotationX: number;
      rotationY: number;
      rxSpeed: number;
      rySpeed: number;
      r: number;
      rv: number;
      size: number;
      shape: 'rect' | 'circle' | 'ribbon';
      color: string;
      alpha: number;
    };

    const particles: Particle[] = Array.from({ length: COUNT }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * -window.innerHeight,
      vx: (Math.random() - 0.5) * 1.5,
      vy: 0.8 + Math.random() * 1.4,
      rotationX: Math.random() * Math.PI,
      rotationY: Math.random() * Math.PI,
      rxSpeed: (Math.random() - 0.5) * 0.08,
      rySpeed: (Math.random() - 0.5) * 0.08,
      r: Math.random() * Math.PI * 2,
      rv: (Math.random() - 0.5) * 0.05,
      size: Math.random() * 8 + 6,
      shape: (['rect', 'circle', 'ribbon'] as const)[Math.floor(Math.random() * 3)],
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const now = Date.now();
      
      for (const p of particles) {
        p.x += p.vx + Math.sin(now/800 + p.x * 0.01) * 0.4;
        p.y += p.vy;
        p.r += p.rv;
        p.rotationX += p.rxSpeed;
        p.rotationY += p.rySpeed;
        
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.scale(Math.cos(p.rotationX), Math.cos(p.rotationY));
        ctx.globalAlpha = 1.0;

        const shimmer = Math.abs(Math.cos(p.rotationX) * Math.cos(p.rotationY)) < 0.15;
        const drawColor = shimmer ? 'rgba(255,255,255,0.6)' : p.color;
        
        ctx.fillStyle = drawColor;
        ctx.strokeStyle = drawColor;
        ctx.lineWidth = 2.0;

        const size = p.size;
        if (p.shape === 'rect') {
          ctx.fillRect(-size/2, -size/2, size, size * 1.5);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, size/3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(-size/2, -size*0.7);
          ctx.quadraticCurveTo(0, size*1.2, size/2, -size*0.7);
          ctx.stroke();
        }
        ctx.restore();

        if (p.y > canvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas.width;
        }
      }
      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} style={{ position:'absolute', inset:0, zIndex:0, pointerEvents:'none' }} />;
};

const lighten = (hex: string, amount: number): string => {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0xff) + amount);
  const b = Math.min(255, (num & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
};

const darken = (hex: string, amount: number): string => {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, (num >> 16) - amount);
  const g = Math.max(0, ((num >> 8) & 0xff) - amount);
  const b = Math.max(0, (num & 0xff) - amount);
  return `rgb(${r},${g},${b})`;
};

// ── Balloons canvas ────────────────────────────────────────────────────────
const BalloonCanvas: React.FC<{ active: boolean }> = ({ active }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#FF1493', '#FF69B4', '#FFB6C1', '#FF0066', '#FFD700'];
    const COUNT = 20;

    type Balloon = {
      x: number;
      y: number;
      vy: number;
      color: string;
      sway: number;
      swayV: number;
    };

    const balloons: Balloon[] = Array.from({ length: COUNT }, () => ({
      x: Math.random() * window.innerWidth,
      y: window.innerHeight + 100,
      vy: Math.random() * 2 + 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      sway: Math.random() * Math.PI * 2,
      swayV: Math.random() * 0.05 + 0.02
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const now = Date.now();

      for (const b of balloons) {
        b.y -= b.vy;
        b.sway += b.swayV;
        const currentX = b.x + Math.sin(b.sway) * 20;

        ctx.save();
        ctx.translate(currentX, b.y);

        const rX = 28;
        const rY = 38;

        // 3D base gradient — dark at edges, bright in center-left
        const bodyGrad = ctx.createRadialGradient(-8, -12, 4, 0, 0, rY * 1.1);
        bodyGrad.addColorStop(0, lighten(b.color, 60));   // bright highlight
        bodyGrad.addColorStop(0.4, b.color);               // main color
        bodyGrad.addColorStop(1, darken(b.color, 50));     // dark edge

        // Shadow beneath balloon
        ctx.save();
        ctx.scale(1, 0.3);
        const shadowGrad = ctx.createRadialGradient(0, rY + 10, 0, 0, rY + 10, rX);
        shadowGrad.addColorStop(0, 'rgba(0,0,0,0.18)');
        shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.ellipse(0, rY + 10, rX, rX, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Balloon body
        ctx.beginPath();
        ctx.ellipse(0, 0, rX, rY, 0, 0, Math.PI * 2);
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // Specular shine — small bright oval top-left
        const shineGrad = ctx.createRadialGradient(-9, -14, 1, -9, -14, 12);
        shineGrad.addColorStop(0, 'rgba(255,255,255,0.75)');
        shineGrad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath();
        ctx.ellipse(-9, -14, 10, 7, -Math.PI / 5, 0, Math.PI * 2);
        ctx.fillStyle = shineGrad;
        ctx.fill();

        // Secondary softer shine
        const shine2 = ctx.createRadialGradient(-4, -6, 0, -4, -6, 6);
        shine2.addColorStop(0, 'rgba(255,255,255,0.3)');
        shine2.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath();
        ctx.ellipse(-4, -6, 6, 4, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fillStyle = shine2;
        ctx.fill();

        // Knot at bottom
        ctx.beginPath();
        ctx.moveTo(-5, rY);
        ctx.lineTo(5, rY);
        ctx.lineTo(0, rY - 6);
        ctx.closePath();
        ctx.fillStyle = darken(b.color, 40);
        ctx.fill();

        // String — curvy using quadratic bezier
        ctx.beginPath();
        ctx.moveTo(0, rY + 2);
        ctx.quadraticCurveTo(
          Math.sin(b.sway) * 8,
          rY + 35,
          Math.sin(b.sway + 1) * 5,
          rY + 60
        );
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.restore();
      }
      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;
  return <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, zIndex: 200, pointerEvents: 'none' }} />;
};

// ── Flip tile ─────────────────────────────────────────────────────────────────
const FlipTile: React.FC<{ value:string; label:string }> = ({ value, label }) => {
  const prevRef = useRef(value);
  const [cur, setCur]   = useState(value);
  const [prev, setPrev] = useState(value);
  const [next, setNext] = useState(value);
  const [flip, setFlip] = useState(false);

  useEffect(() => {
    if (value !== prevRef.current) {
      const old = prevRef.current;
      prevRef.current = value;
      setPrev(old); setNext(value); setFlip(true);
      const t = setTimeout(() => { setCur(value); setFlip(false); }, 660);
      return () => clearTimeout(t);
    }
  }, [value]);

  const base: React.CSSProperties = {
    position:'absolute', inset:0,
    display:'flex', alignItems:'center', justifyContent:'center',
    fontFamily:'"Bebas Neue", sans-serif',
    fontSize:'clamp(32px, 4vw, 68px)',
    fontWeight:400, color:'#000000',
    backfaceVisibility:'hidden',
    WebkitBackfaceVisibility:'hidden' as any,
  };

  return (
    <div style={{ display:'flex',flexDirection:'column',alignItems:'center',gap:9 }}>
      <motion.div
        whileHover={{ y:-4, scale:1.04 }}
        transition={{ type:'spring', stiffness:400, damping:25 }}
        style={{
          position:'relative',
          width:'clamp(64px, 6.5vw, 104px)',
          height:'clamp(78px, 8vw, 128px)',
          perspective:1000,
          borderRadius:'clamp(8px, 0.75vw, 12px)',
          boxShadow:'0 0 0 1px rgba(0,0,0,0.04), 0 12px 32px rgba(0,0,0,0.08)',
        }}
      >
        <div style={{ ...base, background:'#F5F5F7', clipPath:'inset(50% 0 0 0 round 0 0 12px 12px)' }}>{cur}</div>
        <div style={{ ...base, background:'#FFFFFF', clipPath:'inset(0 0 50% 0 round 12px 12px 0 0)' }}>{cur}</div>

        <AnimatePresence>
          {flip && (
            <motion.div key={`t-${prev}`}
              style={{ ...base, background:'#FFFFFF', clipPath:'inset(0 0 50% 0 round 12px 12px 0 0)', transformOrigin:'center bottom', zIndex:10 }}
              initial={{ rotateX:0 }} animate={{ rotateX:-90 }}
              transition={{ duration:0.33, ease:[0.55,0,1,0.45] }}
            >{prev}</motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {flip && (
            <motion.div key={`b-${next}`}
              style={{ ...base, background:'#F5F5F7', clipPath:'inset(50% 0 0 0 round 0 0 12px 12px)', transformOrigin:'center top', zIndex:10 }}
              initial={{ rotateX:90 }} animate={{ rotateX:0 }}
              transition={{ duration:0.33, delay:0.30, ease:[0,0.55,0.45,1] }}
            >{next}</motion.div>
          )}
        </AnimatePresence>

        {/* Pink fold line — the one signature detail */}
        <div style={{ position:'absolute', top:'50%', left:5, right:5, height:1, zIndex:20, transform:'translateY(-50%)', background:'linear-gradient(90deg,transparent,rgba(255,20,147,0.45) 25%,rgba(255,20,147,0.45) 75%,transparent)' }}/>
        {/* Specular sheen */}
        <div style={{ position:'absolute', inset:0, borderRadius:'clamp(8px,0.75vw,12px)', zIndex:25, pointerEvents:'none', background:'linear-gradient(145deg,rgba(255,255,255,0.05) 0%,transparent 50%)' }}/>
      </motion.div>

      <span style={{ fontFamily:'"Plus Jakarta Sans",sans-serif', fontSize:9, fontWeight:800, letterSpacing:'0.36em', textTransform:'uppercase', color:'#FF1493' }}>
        {label}
      </span>
    </div>
  );
};

// ── Colon separator ───────────────────────────────────────────────────────────
const Colon: React.FC = () => (
  <div style={{ display:'flex',flexDirection:'column',gap:6,marginBottom:20,opacity:0.15 }}>
    <div style={{ width:4,height:4,borderRadius:'50%',background:'#000' }}/>
    <div style={{ width:4,height:4,borderRadius:'50%',background:'#000' }}/>
  </div>
);

// ── Character-by-character reveal ─────────────────────────────────────────────
const SplitReveal: React.FC<{ text:string; style?:React.CSSProperties; delay?:number }> = ({ text, style, delay=0 }) => (
  <h1 style={{ margin:0, overflow: 'visible', ...style }}>
    {text.split('').map((ch, i) => (
      <motion.span key={i}
        initial={{ opacity:0, y:36, filter:'blur(6px)' }}
        animate={{ opacity:1, y:0,  filter:'blur(0px)' }}
        transition={{ duration:0.9, delay: delay + i*0.026, ease:[0.16,1,0.3,1] }}
        style={{ display:'inline-block' }}
      >
        {ch === ' ' ? '\u00A0' : ch}
      </motion.span>
    ))}
  </h1>
);

// ── Utilities ───────────────────────────────────────────────────────────────
const clampSize = (min: number, max: number) => `clamp(${min}px, ${min / 10}vw, ${max}px)`;






// ── Stat card (educational) ───────────────────────────────────────────────────
const StatCard: React.FC<{ value: string; label: string; sub: string; delay: number; primary?: boolean }> = ({ value, label, sub, delay, primary }) => (
  <motion.div
    className="stat-card"
    initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }}
    style={{
      padding: '14px 18px',
      borderRadius: 10,
      border: primary ? '1px solid rgba(255, 20, 147, 0.25)' : '1px solid rgba(0, 0, 0, 0.05)',
      background: primary ? 'rgba(255, 20, 147, 0.02)' : 'rgba(249, 249, 251, 0.6)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      flex: '1 1 140px',
      minWidth: 0,
      boxShadow: primary ? '0 8px 24px rgba(255, 20, 147, 0.06)' : 'none'
    }}
  >
    <span className="stat-card-val" style={{ fontFamily: '"Bebas Neue",sans-serif', fontSize: 'clamp(20px,2.5vw,32px)', color: '#FF1493', lineHeight: 1 }}>{value}</span>
    <span className="stat-card-lbl" style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.3em', textTransform: 'uppercase', color: primary ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.5)' }}>{label}</span>
    <span className="stat-card-sub" style={{ fontSize: 11, color: primary ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.36)', lineHeight: 1.5 }}>{sub}</span>
  </motion.div>
);

// ── Launched Success Screen ───────────────────────────────────────────────────
const LaunchedScreen: React.FC<{ onExplore: () => void }> = ({ onExplore }) => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 10,
      background: '#FFFFFF',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: 20,
      overflow: 'hidden'
    }}
  >
    <ConfettiCanvas />

    <div className="relative z-10 flex flex-col items-center justify-center space-y-8">
      <div className="space-y-4">
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          style={{
            fontFamily: '"Bebas Neue", sans-serif',
            fontSize: 'clamp(48px, 10vw, 140px)',
            color: '#FF1493',
            lineHeight: 0.9,
            margin: 0
          }}
        >
          WE ARE LIVE.
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          style={{ 
            maxWidth: 450, 
            fontSize: 16, 
            color: 'rgba(0,0,0,0.5)',
            margin: '0 auto'
          }}
        >
          The wait is over. Sana Media is officially pioneering digital excellence for SMEs across Zambia.
        </motion.p>
      </div>

      <motion.button
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.65, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{ scale: 1.05, backgroundColor: '#CC0070' }}
        whileTap={{ scale: 0.95 }}
        onClick={onExplore}
        style={{
          padding: '18px 42px',
          background: '#FF1493',
          color: '#fff',
          border: 'none',
          borderRadius: 999,
          fontSize: 11,
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.4em',
          cursor: 'pointer',
          boxShadow: '0 12px 32px rgba(255, 20, 147, 0.25)'
        }}
      >
        Explore Now
      </motion.button>
    </div>
  </div>
);

// ── MAIN ──────────────────────────────────────────────────────────────────────
export default function PreLaunch({ onExplore }: { onExplore?: () => void } = {}) {
  const navigate = useNavigate();

  // On mount check
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('reset') === 'true') {
      localStorage.removeItem('sana_launch_explored');
      localStorage.removeItem('sana_waiting');
    }
    const isPreview = searchParams.get('preview') === 'true';
    if (isPreview) return;

    if (localStorage.getItem('sana_launch_explored') === 'true') {
      navigate('/');
    }
  }, [navigate]);

  const [phase, setPhase] = useState<'countdown' | 'exploding' | 'launched'>(() => {
    const isPreview = new URLSearchParams(window.location.search).get('preview') === 'true';
    if (isPreview) return 'countdown';
    return getTimeLeft().done ? 'launched' : 'countdown';
  });
  const [timeLeft, setTimeLeft] = useState(getTimeLeft());
  const [showBalloons, setShowBalloons] = useState(false);

  const BASE_WAITING = 700;
  const LAUNCH_DATE_MS = LAUNCH_DATE.getTime();
  const START_DATE_MS = new Date('2026-04-01T00:00:00').getTime();

  // Grows from 700 to ~950 between April 1 and June 1 — about 2 per day
  const getDailyCount = () => {
    const now = Date.now();
    const elapsed = Math.max(0, now - START_DATE_MS);
    const totalDuration = LAUNCH_DATE_MS - START_DATE_MS;
    const progress = Math.min(1, elapsed / totalDuration);
    const extra = Number(localStorage.getItem('sana_waiting_count_extra') || 0);
    return Math.floor(BASE_WAITING + progress * 250) + extra;
  };

  const [waitingCount, setWaitingCount] = useState(getDailyCount);
  const [addedToWaiting, setAddedToWaiting] = useState(
    () => localStorage.getItem('sana_waiting') === 'true'
  );

  useEffect(() => {
    const id = setInterval(() => {
      setWaitingCount(getDailyCount());
    }, 1000 * 60 * 60 * 4); // every 4 hours
    return () => clearInterval(id);
  }, []);

  const progress       = useMemo(() => getLaunchProgress(), []);
  const mouse          = useMousePosition();

  const startExplosionSequence = useCallback(() => {
    if (phase !== 'countdown') return;
    SynthSounds.playGong();
    setPhase('exploding');
  }, [phase]);

  const handleExplosionComplete = useCallback(() => {
    setPhase('launched');
    setTimeout(() => {
      SynthSounds.playConfettiPop();
    }, 1000);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const remaining = getTimeLeft();
      setTimeLeft(remaining);
      if (remaining.done && phase === 'countdown') {
        startExplosionSequence();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, startExplosionSequence]);

  const handleExplore = () => {
    localStorage.setItem('sana_launch_explored', 'true');
    if (onExplore) {
      onExplore();
    } else {
      navigate('/');
    }
  };

  const spotX = `${mouse.x * 100}%`;
  const spotY = `${mouse.y * 100}%`;

  return (
    <div style={{ position:'relative', minHeight:'100svh', width:'100vw', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', background:'#FFFFFF', overflow:'hidden', fontFamily:'"Plus Jakarta Sans",sans-serif' }}>
      
      <BalloonCanvas active={showBalloons} />

      <AnimatePresence>
        {phase === 'exploding' && (
          <RealisticCurtains onComplete={handleExplosionComplete} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phase === 'launched' && (
          <LaunchedScreen key="launched-screen" onExplore={handleExplore} />
        )}
      </AnimatePresence>

      <Grain/>
      <ParticleNetwork/>

      {/* mouse spotlight */}
      <div style={{ position:'fixed', inset:0, zIndex:0, pointerEvents:'none', background:`radial-gradient(ellipse 58% 48% at ${spotX} ${spotY}, rgba(255,20,147,0.035) 0%, transparent 70%)`, transition:'background 0.15s linear' }}/>

      {/* ambient glows */}
      <div style={{ position:'fixed', inset:0, zIndex:0, pointerEvents:'none' }}>
        <div style={{ position:'absolute', width:480, height:480, borderRadius:'50%', top:-160, right:-100, background:'radial-gradient(circle,rgba(255,20,147,0.04) 0%,transparent 70%)', filter:'blur(48px)' }}/>
        <div style={{ position:'absolute', width:380, height:380, borderRadius:'50%', bottom:-140, left:-80,  background:'radial-gradient(circle,rgba(0,0,0,0.01) 0%,transparent 70%)', filter:'blur(48px)' }}/>
      </div>

      <AnimatePresence>
        {phase === 'countdown' && (
          <>
            {/* ── PAGE CONTENT ── */}
            <motion.div 
              className="prelaunch-container"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ position:'relative', zIndex:10, width:'100%', maxWidth:920, padding:'clamp(16px,3.5vw,52px) clamp(12px,4vw,48px)', display:'flex', flexDirection:'column', alignItems:'center' }}
            >
              {/* Logo */}
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                style={{ marginBottom: 'clamp(8px, 1.5vw, 16px)' }}
              >
                <img
                  src="/logo.png"
                  alt="Sana Media"
                  style={{
                    height: 48,
                    width: 'auto',
                    objectFit: 'contain',
                    marginBottom: 8
                  }}
                />
              </motion.div>

              {/* Eyebrow */}
              <motion.div
                initial={{ opacity:0, scale:0.93 }} animate={{ opacity:1, scale:1 }}
                transition={{ duration:0.75, delay:0.1, ease:[0.16,1,0.3,1] }}
                style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'5px 14px', borderRadius:999, border:'1px solid rgba(0,0,0,0.06)', background:'rgba(0,0,0,0.025)', marginBottom:'clamp(10px,1.5vw,18px)' }}
              >
                <span style={{ width:5, height:5, borderRadius:'50%', background:'#FF1493', display:'inline-block', opacity:0.75 }}/>
                <span style={{ fontSize:9, fontWeight:800, letterSpacing:'0.46em', textTransform:'uppercase', color:'rgba(0,0,0,0.35)' }}>Growth by design</span>
              </motion.div>

              {/* Headline — 3 separate lines, never wraps */}
              <div style={{ textAlign:'center', lineHeight:0.88, width:'100%', marginBottom:'clamp(10px,1.8vw,18px)' }}>
                <div style={{ overflow:'hidden' }}>
                  <SplitReveal text="JOIN THE" delay={0.16}
                    style={{ fontFamily:'"Bebas Neue",sans-serif', fontSize:'clamp(36px,5vw,80px)', fontWeight:400, letterSpacing:'0.03em', color:'#000000', lineHeight:0.9, display:'block' }}/>
                </div>
                <div style={{ overflow: 'visible', paddingBottom: '8px', marginBottom: '-8px' }}>
                  <SplitReveal text="SANA MEDIA" delay={0.35}
                    style={{
                      fontFamily: '"Bebas Neue",sans-serif',
                      fontSize: 'clamp(40px, 6vw, 92px)',
                      fontWeight: 400,
                      letterSpacing: '0.04em',
                      background: 'linear-gradient(120deg,#FF1493 0%,#FF69B4 55%,#FF1493 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      lineHeight: 0.9,
                      display: 'block',
                      textShadow: '0 0 30px rgba(255,20,147,0.12)'
                    }} />
                </div>
                <div style={{ overflow:'hidden' }}>
                  <SplitReveal text="COMMUNITY." delay={0.52}
                    style={{ fontFamily:'"Bebas Neue",sans-serif', fontSize:'clamp(36px,5vw,80px)', fontWeight:400, letterSpacing:'0.03em', color:'#000000', lineHeight:0.9, display:'block', whiteSpace:'nowrap' }}/>
                </div>
              </div>

              {/* Subline */}
              <motion.p
                initial={{ opacity:0, y:14 }} animate={{ opacity:1, y:0 }}
                transition={{ duration:1.0, delay:0.78, ease:[0.16,1,0.3,1] }}
                style={{ maxWidth:360, textAlign:'center', fontSize:'clamp(12px,1.2vw,14px)', lineHeight:1.75, fontWeight:400, color:'rgba(0,0,0,0.55)', margin:'0 0 clamp(14px,2vw,24px)', letterSpacing:0.1 }}
              >
                Pioneering digital excellence for SMEs across Zambia —
                a new standard of growth, engineered for the bold.
              </motion.p>

              {/* Countdown */}
              <motion.div
                initial={{ opacity:0, y:22 }} animate={{ opacity:1, y:0 }}
                transition={{ duration:0.88, delay:0.98, ease:[0.16,1,0.3,1] }}
                className="countdown-row"
                style={{ display:'flex', alignItems:'center', justifyContent:'center', flexWrap:'nowrap', gap:'clamp(5px,1.2vw,16px)', marginBottom:'clamp(14px,2.2vw,26px)', width:'100%', overflow:'hidden' }}
              >
                <FlipTile value={pad(timeLeft.days)}    label="Days"/>
                <div className="colon-sep"><Colon/></div>
                <FlipTile value={pad(timeLeft.hours)}   label="Hours"/>
                <div className="colon-sep"><Colon/></div>
                <FlipTile value={pad(timeLeft.minutes)} label="Min"/>
                <div className="colon-sep"><Colon/></div>
                <FlipTile value={pad(timeLeft.seconds)} label="Sec"/>
              </motion.div>

              {/* Launch progress */}
              <motion.div
                initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:1.1, duration:0.7 }}
                style={{ width:'100%', maxWidth:460, marginBottom:'clamp(18px,2.8vw,32px)' }}
              >
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                  <span style={{ fontSize:9, fontWeight:800, letterSpacing:'0.36em', textTransform:'uppercase', color:'rgba(0,0,0,0.2)' }}>Launch Progress</span>
                  <span style={{ fontSize:9, fontWeight:800, letterSpacing:'0.28em', color:'rgba(255,20,147,0.9)' }}>{progress.toFixed(1)}%</span>
                </div>
                <div style={{ width:'100%', height:1.5, background:'rgba(0,0,0,0.06)', borderRadius:999 }}>
                  <motion.div
                    initial={{ width:0 }} animate={{ width:`${progress}%` }}
                    transition={{ delay:1.3, duration:1.3, ease:[0.16,1,0.3,1] }}
                    style={{ height:'100%', borderRadius:999, background:'linear-gradient(90deg,#FF1493,#FF69B4)', boxShadow:'0 0 8px rgba(255,20,147,0.4)' }}
                  />
                </div>
              </motion.div>

              {/* Educational stat cards */}
              <motion.div
                className="stat-card-wrapper"
                initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.08, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, width: '100%', maxWidth: '100%', padding: '0 4px', marginBottom: 'clamp(18px,2.8vw,32px)' }}
              >
                <StatCard value="50+" label="SME Clients" sub="Businesses scaled across Zambia" delay={1.12} primary />
                <StatCard value="Empower" label="Teaching Entrepreneurs" sub="Interactive workshops and mentorship" delay={1.2} />
                <StatCard value="Growth" label="Engaging SMEs" sub="Connecting businesses with their audience" delay={1.28} />
              </motion.div>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
                marginTop: 24,
              }}>
                {/* Avatar stack + count row — always visible */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'rgba(255,255,255,0.8)',
                  border: '1.5px solid rgba(255,20,147,0.15)',
                  borderRadius: 999,
                  padding: '8px 20px 8px 8px',
                  backdropFilter: 'blur(8px)',
                }}>
                  {/* Avatar stack */}
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    {['E','T','A','M'].map((letter, i) => (
                      <div key={i} style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        background: ['#FF1493','#FF69B4','#cc0070','#FF0066'][i],
                        border: '2px solid white',
                        marginLeft: i > 0 ? -8 : 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 10,
                        fontWeight: 900,
                        color: 'white',
                        position: 'relative',
                        zIndex: 4 - i,
                      }}>
                        {letter}
                      </div>
                    ))}
                  </div>
                  {/* Count text */}
                  <span style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: 'rgba(0,0,0,0.5)',
                    marginLeft: 6,
                  }}>
                    <span style={{
                      color: '#FF1493',
                      fontWeight: 900,
                    }}>
                      {waitingCount.toLocaleString()}+
                    </span> already waiting
                  </span>
                </div>

                {/* Button OR confirmation */}
                {!addedToWaiting ? (
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      setAddedToWaiting(true);
                      setWaitingCount(c => c + 1);
                      localStorage.setItem('sana_waiting', 'true');
                      localStorage.setItem('sana_waiting_count_extra',
                        String(Number(localStorage.getItem('sana_waiting_count_extra') || 0) + 1)
                      );
                    }}
                    style={{
                      background: '#FF1493',
                      color: 'white',
                      border: 'none',
                      borderRadius: 999,
                      padding: '14px 32px',
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: '0.2em',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      boxShadow: '0 8px 24px rgba(255,20,147,0.3)',
                      fontFamily: '"Plus Jakarta Sans", sans-serif',
                    }}
                  >
                    + Add Me To Waiting List
                  </motion.button>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      background: 'rgba(255,20,147,0.06)',
                      border: '1.5px solid rgba(255,20,147,0.2)',
                      borderRadius: 999,
                      padding: '12px 24px',
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: '0.2em',
                      textTransform: 'uppercase',
                      color: '#FF1493',
                    }}
                  >
                    <span>✓</span> You're on the list!
                  </motion.div>
                )}
              </div>
            </motion.div>

            {phase === 'countdown' && (
              <motion.footer
                initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.5 }}
                style={{ position:'absolute', bottom:18, left:0, right:0, display:'flex', alignItems:'center', justifyContent:'center', gap:14, zIndex:10 }}
              >
                <div style={{ display:'flex', alignItems:'center', gap:6, cursor: 'pointer' }} onClick={startExplosionSequence}>
                  <span style={{ width:5,height:5,borderRadius:'50%',background:'#22c55e',display:'inline-block',boxShadow:'0 0 0 3px rgba(34,197,94,0.16)',animation:'gpulse 2s infinite' }}/>
                  <span style={{ fontSize:9, fontWeight:800, letterSpacing:'0.38em', textTransform:'uppercase', color:'rgba(0,0,0,0.3)' }}>Active · Lusaka</span>
                </div>
                <div style={{ width:1,height:10,background:'rgba(0,0,0,0.07)' }}/>
                <span style={{ fontSize:9, fontWeight:800, letterSpacing:'0.48em', textTransform:'uppercase', color:'rgba(0,0,0,0.2)' }}>Est. 2026</span>
              </motion.footer>
            )}
          </>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes gpulse {
          0%,100% { box-shadow:0 0 0 3px rgba(34,197,94,0.1); }
          50%      { box-shadow:0 0 0 6px rgba(34,197,94,0.02); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.8); }
        }
        input::placeholder { color:rgba(0,0,0,0.25); }
        * { box-sizing:border-box; }

        @media (max-width:1180px) {
          .countdown-row { gap:8px !important; }
        }
        @media (max-width:520px) {
          .prelaunch-container {
            padding: 12px 10px !important;
            gap: 12px !important;
          }
          .countdown-row {
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 10px !important;
            justify-items: center;
            max-width: 250px !important;
            margin-bottom: 12px !important;
          }
          .colon-sep { display: none !important; }
          
          .stat-card-wrapper {
            display: grid !important;
            grid-template-columns: 1fr !important;
            gap: 10px !important;
            margin-bottom: 24px !important;
            width: 100% !important;
          }
          .stat-card {
            padding: 14px 18px !important;
            gap: 4px !important;
            border-radius: 12px !important;
            flex: none !important;
            min-width: 0 !important;
            text-align: left !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: flex-start !important;
          }
          .stat-card-val {
            font-size: 18px !important;
            line-height: 1 !important;
          }
          .stat-card-lbl {
            font-size: 9px !important;
            letter-spacing: 0.1em !important;
            line-height: 1.2 !important;
          }
          .stat-card-sub {
            display: block !important;
            font-size: 10px !important;
            line-height: 1.3 !important;
            opacity: 0.75 !important;
          }
          /* Ensure footer is neat on small screens */
          footer {
            position: relative !important;
            margin-top: 24px !important;
            bottom: auto !important;
            padding-bottom: 12px !important;
          }
        }
      `}</style>


    </div>
  );
}
