window.plethoraBit = {
  meta: {
    title: 'Packaged Starter Bit',
    author: 'plethora',
    description: 'A Plethora bit package with separate source and metadata.',
    tags: ['creative'],
    permissions: [],
  },

  async init(ctx) {
    const canvas = ctx.createCanvas2D();
    const g = canvas.getContext('2d');
    let visualReady = false;

    ctx.raf((dt) => {
      const w = ctx.width || canvas.width || 320;
      const h = ctx.height || canvas.height || 480;
      canvas.width = w;
      canvas.height = h;

      g.fillStyle = '#17212b';
      g.fillRect(0, 0, w, h);

      g.strokeStyle = '#62d2a2';
      g.lineWidth = 8;
      g.strokeRect(28, 28, w - 56, h - 56);

      g.fillStyle = '#ffffff';
      g.font = '600 20px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('Packaged Plethora Bit', w / 2, h / 2);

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
