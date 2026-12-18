import { isTubeComplete } from './levelGenerator';
import { LIQUID_PALETTE, TUBE_CAPACITY, TubeShape, TubeState } from './types';

interface TubeLayout {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PourAnimation {
  from: number;
  to: number;
  color: number;
  count: number;
  startTime: number;
  duration: number;
  onComplete: () => void;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export class BoardCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tubes: TubeState[] = [];
  private layouts: TubeLayout[] = [];
  private selectedIndex: number | null = null;
  private tubeShape: TubeShape = 'round';
  private pourAnim: PourAnimation | null = null;
  private corkProgress: Map<number, number> = new Map();
  private particles: ConfettiParticle[] = [];
  private rafId: number | null = null;
  private onTubeTap: (index: number) => void;

  constructor(canvas: HTMLCanvasElement, onTubeTap: (index: number) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not initialize 2D context');
    this.ctx = context;
    this.onTubeTap = onTubeTap;

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('resize', this.resize);
    this.resize();
    this.startLoop();
  }

  public destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('resize', this.resize);
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
  }

  public setState(tubes: TubeState[], selectedIndex: number | null, shape: TubeShape): void {
    this.tubes = tubes;
    this.selectedIndex = selectedIndex;
    this.tubeShape = shape;
    this.computeLayouts();

    // Trigger cork animation for newly completed tubes
    tubes.forEach((t, idx) => {
      if (isTubeComplete(t) && !this.corkProgress.has(idx)) {
        this.corkProgress.set(idx, 0);
      } else if (!isTubeComplete(t)) {
        this.corkProgress.delete(idx);
      }
    });
  }

  public playPourAnimation(
    from: number,
    to: number,
    color: number,
    count: number,
    onComplete: () => void
  ): void {
    this.pourAnim = {
      from,
      to,
      color,
      count,
      startTime: performance.now(),
      duration: 380,
      onComplete
    };
  }

  public spawnConfetti(tubeIndex?: number): void {
    const rect = this.canvas.getBoundingClientRect();
    let originX = rect.width / 2;
    let originY = rect.height / 2;
    if (tubeIndex !== undefined && this.layouts[tubeIndex]) {
      originX = this.layouts[tubeIndex].x + this.layouts[tubeIndex].w / 2;
      originY = this.layouts[tubeIndex].y;
    }

    const count = tubeIndex !== undefined ? 18 : 55;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      const color = LIQUID_PALETTE[Math.floor(Math.random() * LIQUID_PALETTE.length)].hex;
      this.particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        color,
        size: 4 + Math.random() * 4,
        life: 1
      });
    }
  }

  public isAnimating(): boolean {
    return this.pourAnim !== null;
  }

  public resize = (): void => {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.computeLayouts();
  };

  private computeLayouts(): void {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const count = this.tubes.length;
    if (count === 0 || w === 0 || h === 0) {
      this.layouts = [];
      return;
    }

    const twoRows = count > 5;
    const topCount = twoRows ? Math.ceil(count / 2) : count;
    const bottomCount = twoRows ? count - topCount : 0;

    const maxCols = Math.max(topCount, bottomCount);
    const maxTubeW = Math.min(64, (w - 32 - (maxCols - 1) * 14) / maxCols);
    const tubeW = Math.max(36, maxTubeW);
    const tubeH = Math.min(twoRows ? h * 0.34 : h * 0.52, tubeW * 3.15);

    const layouts: TubeLayout[] = [];
    const rowGap = twoRows ? Math.min(44, h * 0.08) : 0;
    const totalH = twoRows ? tubeH * 2 + rowGap : tubeH;
    const startY = Math.max(24, (h - totalH) / 2);

    const layoutRow = (rowCount: number, rowY: number) => {
      const gap = Math.min(22, (w - 24 - rowCount * tubeW) / Math.max(1, rowCount - 1));
      const rowW = rowCount * tubeW + (rowCount - 1) * gap;
      const startX = (w - rowW) / 2;
      for (let i = 0; i < rowCount; i++) {
        layouts.push({
          x: startX + i * (tubeW + gap),
          y: rowY,
          w: tubeW,
          h: tubeH
        });
      }
    };

    layoutRow(topCount, startY);
    if (twoRows && bottomCount > 0) {
      layoutRow(bottomCount, startY + tubeH + rowGap);
    }
    this.layouts = layouts;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.pourAnim) return;
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    for (let i = 0; i < this.layouts.length; i++) {
      const l = this.layouts[i];
      const pad = 8;
      if (px >= l.x - pad && px <= l.x + l.w + pad && py >= l.y - 24 && py <= l.y + l.h + pad) {
        this.onTubeTap(i);
        return;
      }
    }
  };

  private startLoop(): void {
    const tick = (now: number) => {
      this.render(now);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private render(now: number): void {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.ctx.clearRect(0, 0, w, h);

    // Update pour animation
    let animProgress = 0;
    if (this.pourAnim) {
      animProgress = Math.min(1, (now - this.pourAnim.startTime) / this.pourAnim.duration);
      if (animProgress >= 1) {
        const cb = this.pourAnim.onComplete;
        this.pourAnim = null;
        cb();
      }
    }

    // Draw all non-animating tubes first
    for (let i = 0; i < this.tubes.length; i++) {
      if (this.pourAnim && this.pourAnim.from === i) continue;
      const layout = this.layouts[i];
      if (!layout) continue;
      const isSelected = this.selectedIndex === i && !this.pourAnim;
      const lift = isSelected ? -16 : 0;
      this.drawTube(i, layout.x, layout.y + lift, layout.w, layout.h, 0, isSelected, now);
    }

    // Draw pouring stream & tilted source tube on top
    if (this.pourAnim && this.layouts[this.pourAnim.from] && this.layouts[this.pourAnim.to]) {
      const srcL = this.layouts[this.pourAnim.from];
      const dstL = this.layouts[this.pourAnim.to];
      const ease = 1 - Math.pow(1 - animProgress, 3);
      const targetX = dstL.x + (srcL.x < dstL.x ? -srcL.w * 0.55 : dstL.w * 0.55);
      const targetY = dstL.y - srcL.h * 0.45;

      const curX = srcL.x + (targetX - srcL.x) * ease;
      const curY = srcL.y + (targetY - srcL.y) * ease;
      const tiltDir = srcL.x < dstL.x ? 1 : -1;
      const angle = tiltDir * 0.9 * Math.sin(animProgress * Math.PI);

      // Draw liquid stream
      if (animProgress > 0.15 && animProgress < 0.85) {
        const colorDef = LIQUID_PALETTE[this.pourAnim.color];
        this.ctx.save();
        this.ctx.strokeStyle = colorDef.hex;
        this.ctx.lineWidth = Math.max(4, srcL.w * 0.14);
        this.ctx.lineCap = 'round';
        this.ctx.beginPath();
        const streamStartX = curX + srcL.w / 2 + tiltDir * (srcL.w * 0.35);
        const streamStartY = curY + 12;
        const streamEndX = dstL.x + dstL.w / 2;
        const streamEndY = dstL.y + dstL.h * 0.3;
        this.ctx.moveTo(streamStartX, streamStartY);
        this.ctx.quadraticCurveTo(streamEndX, streamStartY + 10, streamEndX, streamEndY);
        this.ctx.stroke();
        this.ctx.restore();
      }

      this.drawTube(this.pourAnim.from, curX, curY, srcL.w, srcL.h, angle, true, now);
    }

    // Update & draw confetti
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.life -= 0.018;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      this.ctx.save();
      this.ctx.globalAlpha = p.life;
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(p.x, p.y, p.size, p.size);
      this.ctx.restore();
    }
  }

  private drawTube(
    index: number,
    x: number,
    y: number,
    w: number,
    h: number,
    angle: number,
    highlighted: boolean,
    now: number
  ): void {
    const tube = this.tubes[index];
    if (!tube) return;
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(angle);
    ctx.translate(-w / 2, -h / 2);

    // Soft drop shadow
    ctx.shadowColor = highlighted ? 'rgba(37, 99, 235, 0.25)' : 'rgba(15, 23, 42, 0.09)';
    ctx.shadowBlur = highlighted ? 18 : 12;
    ctx.shadowOffsetY = highlighted ? 10 : 6;

    // Define tube path based on selected shape
    const definePath = () => {
      ctx.beginPath();
      if (this.tubeShape === 'hex') {
        const r = w * 0.18;
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h - r);
        ctx.lineTo(w / 2, h);
        ctx.lineTo(0, h - r);
        ctx.closePath();
      } else if (this.tubeShape === 'flask') {
        const neckW = w * 0.62;
        const neckX = (w - neckW) / 2;
        ctx.moveTo(neckX, 0);
        ctx.lineTo(neckX + neckW, 0);
        ctx.lineTo(neckX + neckW, h * 0.24);
        ctx.quadraticCurveTo(w, h * 0.42, w, h * 0.62);
        ctx.lineTo(w, h - w * 0.35);
        ctx.arcTo(w, h, w / 2, h, w * 0.35);
        ctx.arcTo(0, h, 0, h - w * 0.35, w * 0.35);
        ctx.lineTo(0, h * 0.62);
        ctx.quadraticCurveTo(0, h * 0.42, neckX, h * 0.24);
        ctx.closePath();
      } else {
        const r = w / 2;
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h - r);
        ctx.arc(w / 2, h - r, r, 0, Math.PI, false);
        ctx.closePath();
      }
    };

    // Glass body fill
    definePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();

    // Clip to tube interior for liquid layers
    ctx.save();
    definePath();
    ctx.clip();

    const usableH = h * 0.84;
    const layerH = usableH / TUBE_CAPACITY;

    tube.layers.forEach((colorId, layerIdx) => {
      const isHidden = layerIdx < tube.hiddenCount && layerIdx < tube.layers.length - 1;
      const ly = h - (layerIdx + 1) * layerH;
      const colorDef = LIQUID_PALETTE[colorId] || LIQUID_PALETTE[0];

      if (isHidden) {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(0, ly, w, layerH + 1);
        ctx.fillStyle = '#475569';
        ctx.font = `700 ${Math.round(w * 0.34)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', w / 2, ly + layerH / 2);
      } else {
        const grad = ctx.createLinearGradient(0, ly, w, ly);
        grad.addColorStop(0, colorDef.hex);
        grad.addColorStop(0.5, colorDef.lightHex);
        grad.addColorStop(1, colorDef.darkHex);
        ctx.fillStyle = grad;

        // Subtle surface wave on top layer
        if (layerIdx === tube.layers.length - 1) {
          const wave = Math.sin(now * 0.005 + index) * 1.5;
          ctx.beginPath();
          ctx.moveTo(0, ly + wave);
          ctx.quadraticCurveTo(w / 2, ly - wave, w, ly + wave);
          ctx.lineTo(w, ly + layerH + 2);
          ctx.lineTo(0, ly + layerH + 2);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(0, ly, w, layerH + 1);
        }
      }
    });

    // Vertical specular glass highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(w * 0.14, 4, w * 0.12, h - 12);

    ctx.restore();

    // Glass outline
    ctx.shadowColor = 'transparent';
    definePath();
    ctx.lineWidth = highlighted ? 2.5 : 1.6;
    ctx.strokeStyle = highlighted ? '#2563EB' : 'rgba(148, 163, 184, 0.65)';
    ctx.stroke();

    // Rim lip
    ctx.beginPath();
    const rimW = this.tubeShape === 'flask' ? w * 0.68 : w + 6;
    const rimX = (w - rimW) / 2;
    ctx.roundRect(rimX, -4, rimW, 6, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
    ctx.strokeStyle = highlighted ? '#2563EB' : 'rgba(148, 163, 184, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Cork/cap drop animation when tube is complete
    if (this.corkProgress.has(index)) {
      const p = Math.min(1, (this.corkProgress.get(index) ?? 0) + 0.08);
      this.corkProgress.set(index, p);
      const corkY = -18 + p * 14;
      const corkW = rimW * 0.72;
      const corkX = (w - corkW) / 2;
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.roundRect(corkX, corkY, corkW, 12, 4);
      ctx.fill();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.restore();
  }
}
