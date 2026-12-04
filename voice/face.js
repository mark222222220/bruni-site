// "живой портрет" из одной картинки: дыхание, покачивание головы, моргание
// и рот, который открывается по громкости голоса. всё на canvas, без видео.

// разметка для face/face.webp (640x800). если меняешь картинку - поправь цифры.
export const RIG = {
  width: 740,
  height: 925,
  mouth: { x: 378, y: 440, halfWidth: 66, maxOpen: 15 },   // линия смыкания губ
  jaw: { cx: 378, cy: 505, rx: 150, ry: 120, chinY: 562, neckY: 650 },
  eyes: [
    // x0..x1 - ширина глаза, lidTop - кожа века под бровью, upper/lower - линии ресниц
    { x0: 228, x1: 328, lidTop: 218, upper: 242, lower: 273 },
    { x0: 415, x1: 517, lidTop: 211, upper: 232, lower: 266 },
  ],
  pivot: { x: 378, y: 760 },
};

export class FaceRig {
  constructor(canvas, src) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = RIG.width;
    canvas.height = RIG.height;
    this.jaw = document.createElement('canvas');
    this.jaw.width = RIG.width;
    this.jaw.height = RIG.height;
    this.jctx = this.jaw.getContext('2d');

    this.level = 0;        // 0..1 - громкость речи снаружи
    this.mouth = 0;        // сглаженное открытие
    this.talking = false;
    this.nextBlink = performance.now() + 1800;
    this.blinkStart = -1;
    this.doubleBlink = false;

    this.img = new Image();
    this.ready = new Promise((res, rej) => {
      this.img.onload = res;
      this.img.onerror = rej;
    });
    this.img.src = src;
    this.ready.then(() => this.loop(performance.now()));
  }

  setLevel(v) { this.level = v; }
  setTalking(v) { this.talking = v; }

  blinkAmount(now) {
    if (this.blinkStart < 0 && now >= this.nextBlink) {
      this.blinkStart = now;
    }
    if (this.blinkStart < 0) return 0;
    const t = (now - this.blinkStart) / 170;    // 170 мс на одно моргание
    if (t >= 1) {
      if (!this.doubleBlink && Math.random() < 0.18) {
        this.doubleBlink = true;
        this.blinkStart = now + 90;
      } else {
        this.doubleBlink = false;
        this.blinkStart = -1;
        this.nextBlink = now + 2200 + Math.random() * 4200;
      }
      return 0;
    }
    if (t < 0) return 0;
    // быстро закрыть, чуть медленнее открыть
    return t < 0.4 ? t / 0.4 : 1 - (t - 0.4) / 0.6;
  }

  loop = (now) => {
    this.draw(now);
    requestAnimationFrame(this.loop);
  };

  draw(now) {
    const { ctx, img } = this;
    const s = now / 1000;

    // рот: быстро открывается, мягче закрывается
    const target = this.talking ? Math.min(1, Math.max(0, (this.level - 0.04) * 1.6)) : 0;
    this.mouth += (target - this.mouth) * (target > this.mouth ? 0.55 : 0.22);
    if (this.mouth < 0.003) this.mouth = 0;

    // голова: дыхание + лёгкое покачивание, когда говорит - живее
    const talk = this.talking ? 1 : 0;
    const sway =
      Math.sin(s * 0.55) * 0.006 + Math.sin(s * 1.3 + 1) * 0.002 +
      talk * (Math.sin(s * 2.1) * 0.004 + this.mouth * 0.006);
    const breathe = Math.sin(s * 1.45) * 1.6;
    const nod = talk * this.mouth * 3;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, RIG.width, RIG.height);
    ctx.translate(RIG.pivot.x, RIG.pivot.y + breathe + nod);
    ctx.rotate(sway);
    ctx.scale(1 + Math.sin(s * 1.45) * 0.003, 1 + Math.sin(s * 1.45) * 0.003);
    ctx.translate(-RIG.pivot.x, -RIG.pivot.y);

    ctx.drawImage(img, 0, 0);
    if (this.mouth > 0) this.drawMouth(this.mouth);
    const b = this.blinkAmount(now);
    if (b > 0) for (const eye of RIG.eyes) this.drawLid(eye, b);
  }

  drawMouth(o) {
    const { ctx, jctx, img } = this;
    const m = RIG.mouth;
    const j = RIG.jaw;
    const open = o * m.maxOpen;

    // 1. тёмная полость рта + намёк на верхние зубы
    const hw = m.halfWidth * (0.82 + 0.12 * o);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + open * 0.5, hw, open * 0.62 + 1.5, 0, 0, Math.PI * 2);
    ctx.clip();
    const g = ctx.createRadialGradient(m.x, m.y + open * 0.6, 2, m.x, m.y + open * 0.5, hw);
    g.addColorStop(0, '#1a070a');
    g.addColorStop(0.6, '#3a1418');
    g.addColorStop(1, '#6b2c30');
    ctx.fillStyle = g;
    ctx.fillRect(m.x - hw, m.y - 4, hw * 2, open + 8);
    // верхние зубы: мягкое пятно, а не полоска
    const t = ctx.createLinearGradient(0, m.y - 2, 0, m.y + 2 + open * 0.3);
    t.addColorStop(0, 'rgba(236,226,220,0.75)');
    t.addColorStop(1, 'rgba(236,226,220,0)');
    ctx.fillStyle = t;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y - 1, hw * 0.5, 2 + open * 0.3, 0, 0, Math.PI);
    ctx.fill();
    ctx.restore();

    // 2. нижняя губа и подбородок едут вниз, шея немного тянется
    jctx.setTransform(1, 0, 0, 1, 0, 0);
    jctx.globalCompositeOperation = 'source-over';
    jctx.clearRect(0, 0, RIG.width, RIG.height);
    const x0 = j.cx - j.rx - 30;
    const w = (j.rx + 30) * 2;
    for (let y = m.y; y < j.neckY; y += 2) {
      const d = y <= j.chinY ? open : open * (1 - (y - j.chinY) / (j.neckY - j.chinY));
      jctx.drawImage(img, x0, y, w, 2, x0, y + d, w, 2.5);
    }
    // мягкая маска, чтобы края челюсти не рвались
    jctx.globalCompositeOperation = 'destination-in';
    jctx.translate(j.cx, j.cy);
    jctx.scale(1, j.ry / j.rx);
    const r = jctx.createRadialGradient(0, 0, 0, 0, 0, j.rx);
    r.addColorStop(0, 'rgba(0,0,0,1)');
    r.addColorStop(0.72, 'rgba(0,0,0,1)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    jctx.fillStyle = r;
    jctx.fillRect(-j.rx, -j.rx, j.rx * 2, j.rx * 2);
    // верх слоя (выше линии губ) отрезаем ровно
    jctx.setTransform(1, 0, 0, 1, 0, 0);
    jctx.clearRect(0, 0, RIG.width, m.y + open * 0.35);

    ctx.drawImage(this.jaw, 0, 0);
  }

  drawLid(e, c) {
    const { ctx, img } = this;
    if (!e.skin) e.skin = this.sampleSkin(e);
    const cx = (e.x0 + e.x1) / 2;
    const cy = (e.upper + e.lower) / 2;
    const rx = (e.x1 - e.x0) / 2 + 4;
    const ry = (e.lower - e.upper) / 2 + 3;
    const band = e.upper - e.lidTop;
    const lidEdge = e.upper - 2 + c * (e.lower - e.upper + 3);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    // ровная кожа века с лёгкой тенью к краю
    const [r, g, b] = e.skin;
    const grad = ctx.createLinearGradient(0, e.lidTop, 0, lidEdge);
    grad.addColorStop(0, `rgb(${r},${g},${b})`);
    grad.addColorStop(1, `rgb(${r * 0.82 | 0},${g * 0.78 | 0},${b * 0.8 | 0})`);
    ctx.fillStyle = grad;
    ctx.fillRect(e.x0 - 10, e.lidTop, e.x1 - e.x0 + 20, lidEdge - e.lidTop);
    // немного настоящей текстуры века поверх
    ctx.globalAlpha = 0.35;
    ctx.drawImage(img, e.x0 - 8, e.lidTop, e.x1 - e.x0 + 16, band, e.x0 - 8, e.lidTop, e.x1 - e.x0 + 16, lidEdge - e.lidTop);
    ctx.globalAlpha = 1;
    // ресницы по краю века
    ctx.strokeStyle = `rgba(30,20,22,${0.5 + c * 0.4})`;
    ctx.lineWidth = 1.6 + c * 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.x0 + 3, lidEdge - (1 - c) * 6);
    ctx.quadraticCurveTo(cx, lidEdge + 2 + c * 3, e.x1 - 3, lidEdge - (1 - c) * 8);
    ctx.stroke();
    ctx.restore();
  }

  // средний цвет кожи века (полоса между бровью и ресницами)
  sampleSkin(e) {
    const c = document.createElement('canvas');
    c.width = 1; c.height = 1;
    const x = c.getContext('2d', { willReadFrequently: true });
    const h = Math.max(4, (e.upper - e.lidTop) * 0.6);
    x.drawImage(this.img, e.x0 + 15, e.lidTop + 4, e.x1 - e.x0 - 30, h, 0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data;
    // чуть светлее: у складки века тени от макияжа
    return [Math.min(255, d[0] * 1.1 + 6), Math.min(255, d[1] * 1.1 + 6), Math.min(255, d[2] * 1.1 + 6)];
  }
}
