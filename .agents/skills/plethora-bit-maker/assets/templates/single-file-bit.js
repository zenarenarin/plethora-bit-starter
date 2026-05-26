window.plethoraBit = {
  meta: {
    title: 'Starter Bit',
    author: 'plethora',
    description: 'A small interactive Plethora bit.',
    tags: ['creative'],
    permissions: [],
  },

  async init(ctx) {
    const canvas = ctx.createCanvas2D();
    const g = canvas.getContext('2d');

    let pulse = 0;
    let visualReady = false;

    ctx.raf((dt) => {
      pulse += dt;

      const w = ctx.width || canvas.width || 320;
      const h = ctx.height || canvas.height || 480;
      canvas.width = w;
      canvas.height = h;

      g.fillStyle = '#101820';
      g.fillRect(0, 0, w, h);

      const radius = Math.min(w, h) * (0.12 + Math.sin(pulse * 0.004) * 0.03);
      g.fillStyle = '#f6d365';
      g.beginPath();
      g.arc(w / 2, h / 2, radius, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = '#ffffff';
      g.font = '600 20px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('Plethora Bit', w / 2, h / 2 + radius + 42);

      if (!visualReady) {
        visualReady = true;
        ctx.markVisualReady?.();
      }
    });

    ctx.platform.ready();
  },

  pause(ctx) {},
  resume(ctx) {},
  destroy(ctx) {},
};
