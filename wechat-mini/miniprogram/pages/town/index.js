
const { createTown } = require('./town');

Page({
  data: { ready: false, visiting: false, count: 0, celebrating: false, marker: null, road: null, error: '' },

  onReady() {
    this.createSelectorQuery().select('#town').fields({ node: true, size: true }).exec(([result]) => {
      if (!result || !result.node) {
        this.setData({ error: '无法打开画布，请更新微信或开发者工具的基础库。' });
        return;
      }
      this.canvas = result.node;
      this.canvas.width = 560;
      this.canvas.height = 316;
      let backdrop;
      try {
        if (wx.createOffscreenCanvas) backdrop = wx.createOffscreenCanvas({ type: '2d', width: 560, height: 316 });
      } catch {}
      this.town = createTown(this.canvas.getContext('2d'), backdrop);
      this.setData({ ready: true });
      this.run();
    });
  },

  onShow() {
    this.visible = true;
    this.run();
  },

  onHide() {
    this.visible = false;
    this.stop();
  },

  onUnload() {
    this.visible = false;
    this.stop();
  },

  run() {
    if (!this.visible || !this.town || this.running) return;
    this.running = true;
    this.lastTick = Date.now();
    this.clock = this.clock || 0;
    const tick = () => {
      if (!this.running) return;
      const now = Date.now();
      this.clock += Math.max(0, Math.min(100, now - this.lastTick));
      this.lastTick = now;
      const view = this.town.draw(this.clock);
      const round = value => Math.round(value * 2) / 2;
      if (view.road) view.road = { left: round(view.road.left), top: round(view.road.top) };
      const snapshot = JSON.stringify(view);
      if (snapshot !== this.snapshot) {
        this.snapshot = snapshot;
        this.setData(view);
      }
      this.frame = this.canvas.requestAnimationFrame(tick);
    };
    tick();
  },

  stop() {
    this.running = false;
    if (this.canvas && this.frame != null) this.canvas.cancelAnimationFrame(this.frame);
    this.frame = null;
  },

  start() { if (this.town) this.town.start(); },
  decorate(event) { if (this.town) this.town.decorate(event.currentTarget.dataset.id, this.clock); },
  restart() { if (this.town) this.town.restart(); },
});
