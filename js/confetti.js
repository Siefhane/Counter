/**
 * Lightweight canvas confetti used to celebrate a winner.
 */
export function createConfetti(canvas) {
  const ctx = canvas.getContext('2d');
  let particles = [];
  let frame = 0;
  let last = 0;
  let width = 0;
  let height = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function loop(now) {
    const dt = Math.min(3, (now - last) / 16.667 || 1);
    last = now;
    ctx.clearRect(0, 0, width, height);

    particles = particles.filter((p) => p.y < height + 40 && p.life > 0);
    for (const p of particles) {
      p.vx *= Math.pow(0.985, dt);
      p.vy = p.vy * Math.pow(0.985, dt) + 0.22 * dt;
      p.x += p.vx * dt + Math.sin(p.wobble) * 0.6;
      p.y += p.vy * dt;
      p.wobble += 0.12 * dt;
      p.rot += p.vr * dt;
      p.life -= dt;

      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 40);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // scaleY flip simulates the paper turning in 3D
        ctx.scale(1, Math.cos(p.wobble * 1.7));
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }

    if (particles.length) {
      frame = requestAnimationFrame(loop);
    } else {
      frame = 0;
      ctx.clearRect(0, 0, width, height);
    }
  }

  window.addEventListener('resize', resize);
  resize();

  return {
    burst({ x, y, colors, count = 150 }) {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25;
        const speed = 7 + Math.random() * 11;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: 5 + Math.random() * 6,
          h: 8 + Math.random() * 8,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          wobble: Math.random() * 10,
          round: Math.random() < 0.22,
          color: colors[Math.floor(Math.random() * colors.length)],
          life: 150 + Math.random() * 80,
        });
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    },
    clear() {
      particles = [];
    },
  };
}
