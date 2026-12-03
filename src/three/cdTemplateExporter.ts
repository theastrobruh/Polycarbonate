function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Downloads a 2048x2048 transparent PNG disc label template whose exact UV radii
 * match Polycarbonate's 3D Disc Label mesh (outer=98.8%, print=93%, hub=36.3%, hole=29.7%).
 */
export function downloadDiscPngTemplate() {
  const size = 2048;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);

  // Exact scaled radii from 1024 -> 2048
  const rOuter = 1012; // 120mm outer edge
  const rPrint = 952; // Printable silkscreen edge
  const rMini = 678; // 80mm Mini-CD edge
  const rHub = 372; // Clear clamping hub boundary
  const rHole = 304; // 15mm center spindle hole

  // Subtle translucent printable ring fill so editors see active print surface immediately
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
  ctx.arc(cx, cy, rHub, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.fill();
  ctx.restore();

  // Concentric technical guide circles
  const drawCircle = (r: number, color: string, width: number, dashed?: number[]) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (dashed) ctx.setLineDash(dashed);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  drawCircle(rOuter, '#0ea5e9', 4);
  drawCircle(rPrint, '#2563eb', 3, [14, 10]);
  drawCircle(rMini, '#64748b', 2, [10, 12]);
  drawCircle(rHub, '#0ea5e9', 3.5);
  drawCircle(rHole, '#ef4444', 4);

  // Center crosshair registration marks
  ctx.save();
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 120, cy);
  ctx.lineTo(cx + 120, cy);
  ctx.moveTo(cx, cy - 120);
  ctx.lineTo(cx, cy + 120);
  ctx.stroke();

  // Outer cardinal crop ticks
  [
    [cx, 16, cx, 64],
    [cx, size - 64, cx, size - 16],
    [16, cy, 64, cy],
    [size - 64, cy, size - 16, cy],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });
  ctx.restore();

  // Clear corner & ring annotations (kept clean and legible)
  ctx.save();
  ctx.fillStyle = '#0ea5e9';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText('120MM CD DISC TEMPLATE · 2048×2048 PX', 48, 62);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText('PLACE ARTWORK BELOW GUIDE LAYER · UPLOAD TO CREATE CD -> DISC ART', 48, 96);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0284c7';
  ctx.fillText('OUTER TRIM · 120MM', cx, cy - rOuter + 36);
  ctx.fillStyle = '#2563eb';
  ctx.fillText('SAFE PRINT AREA', cx, cy - rPrint + 34);
  ctx.fillStyle = '#64748b';
  ctx.fillText('80MM MINI-CD', cx, cy - rMini + 30);
  ctx.fillStyle = '#0284c7';
  ctx.fillText('CLAMPING HUB', cx, cy - rHub - 16);
  ctx.fillStyle = '#ef4444';
  ctx.fillText('15MM HOLE (DO NOT PRINT)', cx, cy + rHole + 32);
  ctx.restore();

  canvas.toBlob((blob) => {
    if (blob) triggerBlobDownload(blob, 'polycarbonate-disc-template-2048.png');
  }, 'image/png');
}

/**
 * Downloads a 2048x2048 front cover booklet print template (120x120mm) with crop marks
 * and jewel-case retention tab clearance guides.
 */
export function downloadCoverPngTemplate() {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);

  const bleed = 64;
  const safe = 128;

  // Bleed fill subtle guide
  ctx.fillStyle = 'rgba(148, 163, 184, 0.1)';
  ctx.fillRect(0, 0, size, size);

  // Trim boundary
  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 4;
  ctx.strokeRect(bleed, bleed, size - bleed * 2, size - bleed * 2);

  // Safe typography zone
  ctx.save();
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 12]);
  ctx.strokeRect(safe, safe, size - safe * 2, size - safe * 2);
  ctx.restore();

  // Jewel case lid booklet retention tab markers (top & bottom)
  ctx.save();
  ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2;
  const tabPositions = [size * 0.28, size * 0.72];
  tabPositions.forEach((tx) => {
    ctx.fillRect(tx - 60, bleed, 120, 26);
    ctx.strokeRect(tx - 60, bleed, 120, 26);
    ctx.fillRect(tx - 60, size - bleed - 26, 120, 26);
    ctx.strokeRect(tx - 60, size - bleed - 26, 120, 26);
  });
  ctx.restore();

  // Crop corner marks
  ctx.save();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  const m = 44;
  [
    [bleed, 10, bleed, m],
    [10, bleed, m, bleed],
    [size - bleed, 10, size - bleed, m],
    [size - m, bleed, size - 10, bleed],
    [bleed, size - m, bleed, size - 10],
    [10, size - bleed, m, size - bleed],
    [size - bleed, size - m, size - bleed, size - 10],
    [size - m, size - bleed, size - 10, size - bleed],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#0284c7';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText('120×120MM FRONT BOOKLET TEMPLATE · 2048×2048 PX', safe + 20, safe + 44);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText('OUTER EDGE = BLEED · BLUE DASHED = SAFE TEXT MARGIN', safe + 20, safe + 80);
  ctx.fillStyle = '#ef4444';
  ctx.fillText('RED TABS = JEWEL CASE LID CLIPS', safe + 20, size - safe - 24);
  ctx.restore();

  canvas.toBlob((blob) => {
    if (blob) triggerBlobDownload(blob, 'polycarbonate-cover-template-2048.png');
  }, 'image/png');
}

/**
 * Downloads a layered editable SVG master template compatible with Figma, Illustrator,
 * Photoshop, Affinity, and Canva with named vector guide groups.
 */
export function downloadEditableSvgTemplate() {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048">
  <title>Polycarbonate CD Studio Master Template (2048x2048)</title>
  <g id="Artwork_Drop_Here">
    <rect x="0" y="0" width="2048" height="2048" fill="#111318" fill-opacity="0.04"/>
  </g>
  <g id="Cover_Booklet_120x120mm_Guides" fill="none">
    <rect x="64" y="64" width="1920" height="1920" stroke="#94a3b8" stroke-width="2" stroke-dasharray="16 12"/>
    <rect x="128" y="128" width="1792" height="1792" stroke="#64748b" stroke-width="1.5" stroke-dasharray="8 10"/>
  </g>
  <g id="Disc_Outer_120mm" fill="none">
    <circle cx="1024" cy="1024" r="1012" fill="#0ea5e9" fill-opacity="0.06" stroke="#0ea5e9" stroke-width="4"/>
    <circle cx="1024" cy="1024" r="952" stroke="#2563eb" stroke-width="3" stroke-dasharray="14 10"/>
  </g>
  <g id="Mini_CD_80mm_Guide" fill="none">
    <circle cx="1024" cy="1024" r="678" stroke="#64748b" stroke-width="2" stroke-dasharray="10 12"/>
  </g>
  <g id="Clamping_Hub_Ring" fill="none">
    <circle cx="1024" cy="1024" r="372" stroke="#0ea5e9" stroke-width="3.5"/>
  </g>
  <g id="Center_Spindle_15mm" fill="none">
    <circle cx="1024" cy="1024" r="304" fill="#ffffff" fill-opacity="0.65" stroke="#ef4444" stroke-width="4"/>
  </g>
  <g id="Registration_Marks_And_Labels" font-family="monospace" font-size="22">
    <line x1="904" y1="1024" x2="1144" y2="1024" stroke="#64748b" stroke-width="2"/>
    <line x1="1024" y1="904" x2="1024" y2="1144" stroke="#64748b" stroke-width="2"/>
    <text x="84" y="106" fill="#0284c7" font-weight="bold">POLYCARBONATE EDITABLE MASTER TEMPLATE · 2048×2048</text>
    <text x="1024" y="54" text-anchor="middle" fill="#0284c7">120MM DISC OUTER EDGE</text>
    <text x="1024" y="114" text-anchor="middle" fill="#2563eb">SAFE PRINT AREA</text>
    <text x="1024" y="380" text-anchor="middle" fill="#64748b">80MM MINI-CD GUIDE</text>
    <text x="1024" y="636" text-anchor="middle" fill="#0284c7">CLAMPING HUB</text>
    <text x="1024" y="1364" text-anchor="middle" fill="#ef4444">15MM SPINDLE HOLE</text>
  </g>
</svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerBlobDownload(blob, 'polycarbonate-cd-master-template.svg');
}
