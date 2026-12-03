import * as THREE from 'three';
import {
  AlbumPreset,
  CaseFormat,
  CdDiscType,
  CustomArtworkState,
  DiscFinish,
} from '../types/cdCase';

function applyTextureDefaults(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seedVal: number): () => number {
  let s = Math.abs(Math.floor(seedVal)) % 2147483647 || 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function drawPaperGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha = 0.035,
  seed = 42
) {
  const rand = seededRand(seed);
  ctx.save();
  for (let i = 0; i < 4600; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = rand() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * (0.5 + rand() * 0.8)})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  ctx.restore();
}

function wrapAllLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // Hard-break a single word wider than maxWidth
        let sliced = word;
        while (ctx.measureText(sliced + '…').width > maxWidth && sliced.length > 2) {
          sliced = sliced.slice(0, -1);
        }
        lines.push(`${sliced}…`);
        current = '';
      }
    }
  }

  if (current) {
    lines.push(current);
  }
  return lines;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const all = wrapAllLines(ctx, text, maxWidth);
  if (all.length <= maxLines) return all;

  const kept = all.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 2) {
    last = last.slice(0, -1);
  }
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}

function fitAndDrawTitle(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  startSize: number,
  minSize: number,
  lineHeightRatio = 1.06,
  maxLines = 2,
  fontWeight = 700,
  fontFamily = '"Plus Jakarta Sans", sans-serif'
): number {
  let fontSize = startSize;
  let chosenSize = minSize;
  let lines: string[] = [text];

  while (fontSize >= minSize) {
    ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    const all = wrapAllLines(ctx, text, maxWidth);
    const widest = Math.max(...all.map((l) => ctx.measureText(l).width));
    if (all.length <= maxLines && widest <= maxWidth) {
      chosenSize = fontSize;
      lines = all;
      break;
    }
    fontSize -= 3;
  }

  if (fontSize < minSize) {
    chosenSize = minSize;
    ctx.font = `${fontWeight} ${chosenSize}px ${fontFamily}`;
    lines = wrapTextLines(ctx, text, maxWidth, maxLines);
  }

  ctx.font = `${fontWeight} ${chosenSize}px ${fontFamily}`;
  const lineH = Math.round(chosenSize * lineHeightRatio);
  lines.forEach((line, i) => {
    ctx.fillText(line, x, y + i * lineH);
  });

  return lines.length * lineH;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCompactDiscLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('COMPACT', 0, -9);
  ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('disc', 0, 14);
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('DIGITAL AUDIO', 0, 35);
  ctx.restore();
}

function drawDvdVideoBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fg: string,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = fg;
  ctx.strokeStyle = fg;
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('DVD', 0, -6);
  ctx.beginPath();
  ctx.ellipse(0, 10, 42, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fg === '#FFFFFF' || fg === '#F8FAFC' ? '#0F172A' : '#FFFFFF';
  ctx.font = '800 9px "JetBrains Mono", monospace';
  ctx.fillText('VIDEO', 0, 13);
  ctx.restore();
}

function drawBluRayBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fg: string,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = fg;
  ctx.fillStyle = fg;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-34, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-34, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Blu-ray', -12, 2);
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillText('HIGH DEFINITION', -12, 16);
  ctx.restore();
}

function drawLaurelWreath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  topText: string,
  bottomText: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;

  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 0.62 - i * 0.24) * side + Math.PI * 0.5;
      const lx = cx + Math.cos(ang) * radius;
      const ly = cy + Math.sin(ang) * radius;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang + (side > 0 ? 0.55 : -0.55));
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.textAlign = 'center';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText(topText, cx, cy - 3);
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(bottomText, cx, cy + 14);
  ctx.restore();
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  upc: string,
  darkText: string
) {
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRectPath(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const barAreaX = x + 14;
  const barAreaW = w - 28;
  const barAreaY = y + 10;
  const barAreaH = h - 34;

  ctx.fillStyle = '#111111';
  let cursor = barAreaX;
  const rand = seededRand(hashStr(upc) + 17);

  while (cursor < barAreaX + barAreaW - 4) {
    const barW = Math.floor(rand() * 3.5) + 1.5;
    const gap = Math.floor(rand() * 3.5) + 1.5;
    if (cursor + barW <= barAreaX + barAreaW) {
      ctx.fillRect(cursor, barAreaY, barW, barAreaH);
    }
    cursor += barW + gap;
  }

  ctx.fillStyle = darkText;
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(upc, x + w / 2, y + h - 9);
  ctx.restore();
}

function drawCropRegistrationMarks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  topMargin = 28
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  const m = 24;
  const len = 14;

  // Top-left & Top-right
  [
    [m, topMargin, 1, 1],
    [w - m, topMargin, -1, 1],
    [m, h - m, 1, -1],
    [w - m, h - m, -1, -1],
  ].forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + len * dx, cy);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy + len * dy);
    ctx.stroke();
  });
  ctx.restore();
}

/**
 * Generates an embossed metallic-silver "Blu-ray Disc" header emblem texture
 * for the physical 3D translucent cobalt-blue top molding bar.
 */
export function createBluRayHeaderBadgeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Subtle horizontal chrome specular sheen along top edge
  const sheen = ctx.createLinearGradient(0, 0, w, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 4, w, 4);

  // Metallic silver embossed logo centered
  const foil = ctx.createLinearGradient(w / 2 - 140, 14, w / 2 + 140, h - 14);
  foil.addColorStop(0, '#E2E8F0');
  foil.addColorStop(0.35, '#FFFFFF');
  foil.addColorStop(0.65, '#CBD5E1');
  foil.addColorStop(1, '#F8FAFC');

  ctx.save();
  ctx.shadowColor = 'rgba(0, 12, 48, 0.55)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;

  ctx.strokeStyle = foil;
  ctx.fillStyle = foil;
  ctx.lineWidth = 4;

  // Optical disc emblem on left
  const iconX = w / 2 - 134;
  const iconY = h / 2 - 2;
  ctx.beginPath();
  ctx.arc(iconX, iconY, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(iconX, iconY, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Sharp curved optical beam slice
  ctx.beginPath();
  ctx.arc(iconX, iconY, 14, -Math.PI * 0.72, -Math.PI * 0.12);
  ctx.stroke();

  // Wordmark
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Blu-ray Disc', iconX + 38, iconY - 1);

  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillText('HD', iconX + 276, iconY);
  ctx.restore();

  return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

export function createFrontCoverTexture(
  album: AlbumPreset,
  custom: CustomArtworkState,
  customImg: HTMLImageElement | null,
  maxAnisotropy: number,
  caseFormat: CaseFormat = album.caseFormat,
  discType: CdDiscType = album.discType
): THREE.CanvasTexture {
  const isDvdCase = caseFormat === 'dvd';
  const isBluRayCase = caseFormat === 'bluray';
  const isTall = isDvdCase || isBluRayCase;
  const isPsx = discType === 'psx';
  const isGoldTribute = album.id === 'tribute-james-russell';

  const w = 1024;
  const h = isDvdCase ? 1408 : isBluRayCase ? 1170 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const title = custom.title.trim() || album.title;
  const artist = custom.artist.trim() || album.artist;
  const year = custom.year.trim() || album.year;
  const label = custom.label.trim() || album.label;
  const seed = hashStr(album.id + title + artist);
  const rand = seededRand(seed);

  const drawPsxStrip = () => {
    if (!isPsx || isTall) return;
    ctx.save();
    // Carbon matte left console band
    const stripGrad = ctx.createLinearGradient(0, 0, 134, 0);
    stripGrad.addColorStop(0, '#090A0E');
    stripGrad.addColorStop(0.85, '#13161F');
    stripGrad.addColorStop(1, '#1F2430');
    ctx.fillStyle = stripGrad;
    ctx.fillRect(0, 0, 134, h);

    // Metallic bevel edge line
    ctx.fillStyle = '#E4E4E7';
    ctx.fillRect(130, 0, 4, h);

    // Subtle horizontal scan grooves on strip
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, 130, 2);
    }

    // Classic rotated vertical console system typography
    ctx.save();
    ctx.translate(68, h - 64);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 31px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PSX · 32-BIT OPTICAL', 0, 9);
    ctx.restore();

    // Glowing △ ○ × □ button emblems at top
    const symY = [78, 128, 178, 228];
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.shadowBlur = 10;
    ctx.shadowColor = '#10B981';
    ctx.strokeStyle = '#34D399';
    ctx.beginPath();
    ctx.moveTo(67, symY[0] - 13);
    ctx.lineTo(82, symY[0] + 12);
    ctx.lineTo(52, symY[0] + 12);
    ctx.closePath();
    ctx.stroke();

    ctx.shadowColor = '#F43F5E';
    ctx.strokeStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(67, symY[1], 13.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.shadowColor = '#38BDF8';
    ctx.strokeStyle = '#60A5FA';
    ctx.beginPath();
    ctx.moveTo(54, symY[2] - 13);
    ctx.lineTo(80, symY[2] + 13);
    ctx.moveTo(80, symY[2] - 13);
    ctx.lineTo(54, symY[2] + 13);
    ctx.stroke();

    ctx.shadowColor = '#EC4899';
    ctx.strokeStyle = '#F472B6';
    ctx.strokeRect(54, symY[3] - 13, 26, 26);
    ctx.restore();
  };

  const drawDvdHeaderStrip = () => {
    if (!isDvdCase) return;
    ctx.save();
    const hdrGrad = ctx.createLinearGradient(0, 0, w, 96);
    hdrGrad.addColorStop(0, '#0B0C10');
    hdrGrad.addColorStop(0.5, '#191C24');
    hdrGrad.addColorStop(1, '#0B0C10');
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(0, 0, w, 92);

    // Metallic silver-platinum lower trim rule
    const trim = ctx.createLinearGradient(0, 0, w, 0);
    trim.addColorStop(0, 'rgba(255,255,255,0.12)');
    trim.addColorStop(0.5, 'rgba(255,255,255,0.75)');
    trim.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = trim;
    ctx.fillRect(0, 89, w, 3);

    drawDvdVideoBadge(ctx, 92, 46, '#FFFFFF', 0.85);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WIDESCREEN COLLECTOR EDITION  ·  DUAL LAYER', w / 2 + 24, 52);

    ctx.textAlign = 'right';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillStyle = album.accentColor;
    ctx.fillText('16:9', w - 48, 52);
    ctx.restore();
  };

  const drawBluRaySubTrim = () => {
    if (!isBluRayCase) return;
    // Printed poster sits right below the physical 3D cobalt header bar: add crisp platinum/blue top trim & corner BD specs
    ctx.save();
    const trim = ctx.createLinearGradient(0, 0, w, 0);
    trim.addColorStop(0, '#1D4ED8');
    trim.addColorStop(0.3, '#60A5FA');
    trim.addColorStop(0.5, '#E0F2FE');
    trim.addColorStop(0.7, '#60A5FA');
    trim.addColorStop(1, '#1D4ED8');
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, w, 8);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fillRect(0, 8, w, 46);
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`HIGH DEFINITION 1080P / 4K  ·  ${album.catalogNo}`, 48, 37);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#93C5FD';
    ctx.fillText('BD-50 · 405NM MASTER', w - 48, 37);
    ctx.restore();
  };

  const drawCinemaFooterBilling = (fgColor: string, mutedColor: string) => {
    if (!isTall) return;
    ctx.save();
    const footY = h - 78;
    ctx.fillStyle = mutedColor;
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const billingLine1 = `${label.toUpperCase()} PRESENTS  ·  "${title.toUpperCase()}"  ·  ${artist.toUpperCase()}`;
    const billingLine2 = isBluRayCase
      ? `MASTERED IN HIGH DEFINITION  ·  DTS-HD MASTER AUDIO 5.1  ·  REGION FREE  ·  ${year}`
      : `ANAMORPHIC WIDESCREEN 1.85:1  ·  DOLBY DIGITAL 5.1  ·  RESTORED PRINT  ·  ${year}`;

    ctx.fillText(billingLine1.slice(0, 84), w / 2, footY);
    ctx.fillText(billingLine2.slice(0, 84), w / 2, footY + 24);

    if (isBluRayCase) {
      drawBluRayBadge(ctx, w - 190, footY - 40, fgColor, 0.85);
    } else if (isDvdCase) {
      drawDvdVideoBadge(ctx, w - 84, footY - 38, fgColor, 0.72);
    }
    ctx.restore();
  };

  if (customImg) {
    // Draw custom image cover-fit
    const imgRatio = customImg.width / customImg.height;
    const targetRatio = w / h;
    let sx = 0,
      sy = 0,
      sw = customImg.width,
      sh = customImg.height;
    if (imgRatio > targetRatio) {
      sw = customImg.height * targetRatio;
      sx = (customImg.width - sw) / 2;
    } else {
      sh = customImg.width / targetRatio;
      sy = (customImg.height - sh) / 2;
    }
    ctx.drawImage(customImg, sx, sy, sw, sh, 0, 0, w, h);

    const grad = ctx.createLinearGradient(0, h * 0.56, 0, h);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.78)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.56, w, h * 0.44);

    const leftX = isPsx && !isTall ? 172 : 60;
    const maxW = w - leftX - 60;
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.font = '600 21px "JetBrains Mono", monospace';
    ctx.fillText(artist.toUpperCase(), leftX, h - 180);
    ctx.fillStyle = '#FFFFFF';
    fitAndDrawTitle(ctx, title, leftX, h - 132, maxW, 60, 34, 1.05, 2);

    drawPsxStrip();
    drawDvdHeaderStrip();
    drawBluRaySubTrim();
    drawPaperGrain(ctx, w, h, 0.025, seed);
    return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  }

  // ============================================================================
  // BASE ATMOSPHERIC BACKGROUND + RADIAL TONAL DEPTH
  // ============================================================================
  const bgGrad = ctx.createLinearGradient(0, 0, w * 0.35, h);
  bgGrad.addColorStop(0, album.bgStart);
  bgGrad.addColorStop(1, album.bgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const isDarkCover = album.artworkStyle === 'nocturne' || isGoldTribute;
  const xPad = isPsx && !isTall ? 134 : 0;
  const contentLeft = xPad + 58;
  const contentRight = w - 58;
  const contentW = contentRight - contentLeft;
  const topSafe = isDvdCase ? 116 : isBluRayCase ? 74 : 52;
  const bottomSafe = isTall ? 118 : 54;
  const artCenterX = xPad + (w - xPad) / 2;
  const artCenterY = topSafe + (h - topSafe - bottomSafe) * 0.53;

  if (album.artworkStyle === 'prismatic') {
    // --------------------------------------------------------------------------
    // PRISMATIC EDITORIAL: Caustic Glass Refraction, Bokeh Halos & Clean Editorial Ink
    // --------------------------------------------------------------------------
    ctx.save();
    // Large luminous spectral aura
    const aura = ctx.createRadialGradient(
      artCenterX + 40,
      artCenterY - 20,
      20,
      artCenterX,
      artCenterY,
      430
    );
    aura.addColorStop(0, '#FFFFFF');
    aura.addColorStop(0.24, '#FDE2B8');
    aura.addColorStop(0.5, album.accentColor);
    aura.addColorStop(0.76, album.secondaryColor);
    aura.addColorStop(1, 'rgba(58, 124, 165, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(artCenterX, artCenterY, 440, 0, Math.PI * 2);
    ctx.fill();

    // Chromatic triangular refraction prism beam across center
    const beamGrad = ctx.createLinearGradient(contentLeft, artCenterY - 240, contentRight, artCenterY + 240);
    beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
    beamGrad.addColorStop(0.35, 'rgba(255,255,255,0.28)');
    beamGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.22)');
    beamGrad.addColorStop(1, 'rgba(225, 90, 59, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(contentLeft - 40, artCenterY - 290);
    ctx.lineTo(contentRight + 40, artCenterY + 80);
    ctx.lineTo(contentRight + 40, artCenterY + 250);
    ctx.lineTo(contentLeft - 40, artCenterY - 120);
    ctx.closePath();
    ctx.fill();

    // Precision concentric interference rings
    [135, 195, 255, 315, 375].forEach((r, idx) => {
      ctx.strokeStyle =
        idx % 2 === 0 ? 'rgba(255,255,255,0.72)' : 'rgba(25,23,22,0.12)';
      ctx.lineWidth = idx === 2 ? 2.5 : 1.3;
      ctx.beginPath();
      ctx.arc(artCenterX, artCenterY, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Floating crystalline prism diamond centerpiece
    ctx.translate(artCenterX, artCenterY);
    ctx.rotate(-0.22);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -138);
    ctx.lineTo(96, 0);
    ctx.lineTo(0, 138);
    ctx.lineTo(-96, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Crisp editorial frosted top header band with high-contrast ink
    ctx.save();
    ctx.fillStyle = 'rgba(255, 252, 248, 0.86)';
    drawRoundedRectPath(ctx, contentLeft, topSafe, contentW, 204, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Accent pill marker inside header
    ctx.fillStyle = album.accentColor;
    ctx.fillRect(contentLeft + 26, topSafe + 28, 42, 6);

    ctx.fillStyle = '#3F3F46';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(`${album.catalogNo}  ·  ${year}  ·  ${album.genre.toUpperCase()}`, contentLeft + 84, topSafe + 38);

    ctx.fillStyle = '#18181B';
    fitAndDrawTitle(ctx, title, contentLeft + 26, topSafe + 104, contentW - 52, 62, 34, 1.05, 2);

    // High-contrast bottom editorial bar (fixing pale text readability!)
    const footCardY = h - bottomSafe - 82;
    ctx.fillStyle = 'rgba(255, 252, 248, 0.86)';
    drawRoundedRectPath(ctx, contentLeft, footCardY, contentW, 78, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#18181B';
    ctx.font = '700 27px "DM Sans", sans-serif';
    ctx.fillText(artist, contentLeft + 24, footCardY + 34);

    ctx.fillStyle = '#52525B';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(label.toUpperCase(), contentLeft + 24, footCardY + 61);
    ctx.restore();
  } else if (album.artworkStyle === 'architectural') {
    // --------------------------------------------------------------------------
    // ARCHITECTURAL / SWISS / DEEP SPACE OBSERVATORY EDITORIAL
    // --------------------------------------------------------------------------
    const isSpaceTheme =
      isBluRayCase ||
      /apollo|space|webb|cosmic|horizon|orbit/i.test(`${album.title} ${album.artist} ${album.genre}`);

    ctx.save();
    // Fine Swiss grid
    ctx.strokeStyle = isDarkCover ? 'rgba(255,255,255,0.08)' : 'rgba(15, 23, 42, 0.09)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 8; i++) {
      const gx = xPad + ((w - xPad) / 8) * i;
      ctx.beginPath();
      ctx.moveTo(gx, topSafe);
      ctx.lineTo(gx, h - bottomSafe);
      ctx.stroke();
    }
    const rows = Math.round((h / w) * 8);
    for (let i = 1; i < rows; i++) {
      const gy = (h / rows) * i;
      ctx.beginPath();
      ctx.moveTo(xPad, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    if (isSpaceTheme) {
      // Deep Space / Observatory Blu-ray Key Art Card inside clean Swiss frame
      const frameY = topSafe + 188;
      const frameH = h - frameY - bottomSafe - 110;
      const spaceGrad = ctx.createRadialGradient(
        artCenterX + 60,
        frameY + frameH * 0.42,
        24,
        artCenterX,
        frameY + frameH * 0.52,
        frameH * 0.85
      );
      spaceGrad.addColorStop(0, '#1E3A8A');
      spaceGrad.addColorStop(0.45, '#0F172A');
      spaceGrad.addColorStop(1, '#040711');
      ctx.fillStyle = spaceGrad;
      drawRoundedRectPath(ctx, contentLeft, frameY, contentW, frameH, 16);
      ctx.fill();

      ctx.save();
      drawRoundedRectPath(ctx, contentLeft, frameY, contentW, frameH, 16);
      ctx.clip();

      // Starfield
      for (let i = 0; i < 160; i++) {
        const sx = contentLeft + rand() * contentW;
        const sy = frameY + rand() * frameH;
        const r = rand() > 0.86 ? 2.2 : 1.1;
        ctx.fillStyle = `rgba(224, 242, 254, ${0.25 + rand() * 0.75})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Luminous atmospheric planetary crescent
      const planetY = frameY + frameH * 0.56;
      const planetR = Math.min(contentW * 0.34, frameH * 0.34);
      const planetRim = ctx.createRadialGradient(
        artCenterX - planetR * 0.28,
        planetY - planetR * 0.3,
        planetR * 0.25,
        artCenterX,
        planetY,
        planetR * 1.18
      );
      planetRim.addColorStop(0, '#93C5FD');
      planetRim.addColorStop(0.55, '#2563EB');
      planetRim.addColorStop(0.86, '#0F172A');
      planetRim.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = planetRim;
      ctx.beginPath();
      ctx.arc(artCenterX, planetY, planetR * 1.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#060A15';
      ctx.beginPath();
      ctx.arc(artCenterX + planetR * 0.22, planetY + planetR * 0.16, planetR * 0.88, 0, Math.PI * 2);
      ctx.fill();

      // Inclined orbital trajectory rings + 405nm cyan telemetry ticks
      ctx.save();
      ctx.translate(artCenterX, planetY);
      ctx.rotate(-0.34);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, planetR * 1.52, planetR * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.ellipse(0, 0, planetR * 1.8, planetR * 0.54, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Observatory optical reticle crosshairs
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(contentLeft + 28, frameY + 34);
      ctx.lineTo(contentLeft + 60, frameY + 34);
      ctx.moveTo(contentLeft + 44, frameY + 18);
      ctx.lineTo(contentLeft + 44, frameY + 50);
      ctx.stroke();

      ctx.fillStyle = '#93C5FD';
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.fillText('OPTICAL SENSOR ARRAY · 405NM ARCHIVE', contentLeft + 76, frameY + 40);

      // Subtle telemetry waveform bottom inside space frame
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const tx = contentLeft + 34 + (i / 48) * (contentW - 68);
        const ty =
          frameY +
          frameH -
          36 +
          Math.sin(i * 0.45 + seed) * 9 * Math.sin((i / 48) * Math.PI);
        if (i === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      // Swiss Geometric / Criterion Kinetic Disc Composition
      const motifY = artCenterY + 36;
      const baseR = Math.min(275, (h - topSafe - bottomSafe) * 0.29);

      // Precision oblique architectural shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
      ctx.beginPath();
      ctx.arc(artCenterX + 14, motifY + 16, baseR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = album.accentColor;
      ctx.beginPath();
      ctx.arc(artCenterX, motifY, baseR, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = album.secondaryColor;
      ctx.beginPath();
      ctx.arc(artCenterX, motifY, baseR * 0.68, 0, Math.PI);
      ctx.fill();

      // Inner kinetic phase rings
      ctx.strokeStyle = album.textColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(artCenterX, motifY, baseR * 0.42, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = album.bgStart;
      ctx.beginPath();
      ctx.arc(artCenterX, motifY, baseR * 0.24, 0, Math.PI * 2);
      ctx.fill();

      // Precision radial axis ticks
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(artCenterX + Math.cos(a) * (baseR + 12), motifY + Math.sin(a) * (baseR + 12));
        ctx.lineTo(artCenterX + Math.cos(a) * (baseR + 28), motifY + Math.sin(a) * (baseR + 28));
        ctx.stroke();
      }
    }

    // Swiss Top Typography Header
    ctx.fillStyle = album.accentColor;
    ctx.fillRect(contentLeft, topSafe, 76, 8);
    ctx.fillStyle = album.textColor;
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText(`${album.catalogNo}  /  ${year}`, contentLeft + 92, topSafe + 10);

    const usedH = fitAndDrawTitle(
      ctx,
      title,
      contentLeft,
      topSafe + 74,
      contentW,
      62,
      34,
      1.04,
      2
    );
    ctx.fillStyle = isDarkCover ? 'rgba(248,250,252,0.78)' : '#334155';
    ctx.font = '600 26px "DM Sans", sans-serif';
    ctx.fillText(artist, contentLeft, topSafe + 74 + usedH + 14);

    // Bottom Swiss Spec Strip
    const footLineY = h - bottomSafe - 44;
    ctx.strokeStyle = isDarkCover ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(contentLeft, footLineY);
    ctx.lineTo(contentRight, footLineY);
    ctx.stroke();

    ctx.fillStyle = album.textColor;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(label.toUpperCase(), contentLeft, footLineY + 28);
    ctx.textAlign = 'right';
    ctx.fillStyle = album.accentColor;
    ctx.fillText(album.genre.toUpperCase(), contentRight, footLineY + 28);
    ctx.textAlign = 'left';
    ctx.restore();
  } else if (album.artworkStyle === 'nocturne') {
    // --------------------------------------------------------------------------
    // NOCTURNE: DVD / BLU-RAY THEATRICAL POSTER, PSX ARCADE, SYNTH NOIR & RUSSELL TRIBUTE
    // --------------------------------------------------------------------------
    ctx.save();
    // Layered atmospheric sky radial lighting
    const nebula = ctx.createRadialGradient(
      artCenterX,
      artCenterY - 20,
      20,
      artCenterX,
      artCenterY,
      460
    );
    nebula.addColorStop(0, isGoldTribute ? 'rgba(212, 161, 62, 0.42)' : `${album.secondaryColor}66`);
    nebula.addColorStop(0.45, `${album.accentColor}38`);
    nebula.addColorStop(1, 'rgba(7, 8, 12, 0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, w, h);

    // Subtle film starfield / dust specks
    for (let i = 0; i < 95; i++) {
      const sx = xPad + rand() * (w - xPad);
      const sy = topSafe + rand() * (h - topSafe - bottomSafe);
      ctx.fillStyle = `rgba(255,255,255,${0.14 + rand() * 0.45})`;
      ctx.fillRect(sx, sy, 2, 2);
    }

    if (isGoldTribute) {
      // James T. Russell Memorial Optical Laser Engraving Allegory
      const ringY = artCenterY + 24;
      const maxR = 250;

      // Vertical Golden Light Beam touching disc center without contact
      const beam = ctx.createLinearGradient(artCenterX - 6, ringY - 290, artCenterX + 6, ringY);
      beam.addColorStop(0, 'rgba(56, 189, 248, 0)');
      beam.addColorStop(0.5, 'rgba(56, 189, 248, 0.85)');
      beam.addColorStop(1, 'rgba(246, 217, 139, 1)');
      ctx.fillStyle = beam;
      ctx.fillRect(artCenterX - 3, ringY - 290, 6, 290);

      // Glowing laser focus halo
      const focusGlow = ctx.createRadialGradient(artCenterX, ringY, 2, artCenterX, ringY, 80);
      focusGlow.addColorStop(0, '#FFFFFF');
      focusGlow.addColorStop(0.3, '#F6D98B');
      focusGlow.addColorStop(1, 'rgba(212, 161, 62, 0)');
      ctx.fillStyle = focusGlow;
      ctx.beginPath();
      ctx.arc(artCenterX, ringY, 80, 0, Math.PI * 2);
      ctx.fill();

      // Engraved gold concentric diffraction rings
      [90, 140, 195, maxR].forEach((r, idx) => {
        ctx.strokeStyle = idx % 2 === 0 ? '#D4A13E' : 'rgba(246, 217, 139, 0.45)';
        ctx.lineWidth = idx === 3 ? 3 : 1.5;
        ctx.beginPath();
        ctx.arc(artCenterX, ringY, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      drawLaurelWreath(
        ctx,
        artCenterX,
        ringY + maxR + 58,
        46,
        '#D4A13E',
        'US PATENT 3,501,586',
        'OPTICAL MEMORIAL'
      );
    } else if (isTall) {
      // CINEMA / COLLECTOR DVD & BLU-RAY KEY ART POSTER
      const keyY = artCenterY - 10;
      const posterBoxW = contentW - 44;
      const posterBoxH = Math.min(540, (h - topSafe - bottomSafe) * 0.48);
      const posterX = contentLeft + 22;
      const posterY = keyY - posterBoxH * 0.45;

      // Key-art framed theatrical vignette panel
      const pGrad = ctx.createLinearGradient(posterX, posterY, posterX, posterY + posterBoxH);
      pGrad.addColorStop(0, '#141928');
      pGrad.addColorStop(0.62, album.accentColor + '55');
      pGrad.addColorStop(1, '#07080D');
      ctx.fillStyle = pGrad;
      drawRoundedRectPath(ctx, posterX, posterY, posterBoxW, posterBoxH, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      drawRoundedRectPath(ctx, posterX, posterY, posterBoxW, posterBoxH, 12);
      ctx.clip();

      // Volumetric anamorphic spotlight beams
      const cone = ctx.createLinearGradient(artCenterX, posterY, artCenterX, posterY + posterBoxH);
      cone.addColorStop(0, 'rgba(255,255,255,0.34)');
      cone.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(artCenterX - 36, posterY);
      ctx.lineTo(artCenterX + 36, posterY);
      ctx.lineTo(artCenterX + 270, posterY + posterBoxH);
      ctx.lineTo(artCenterX - 270, posterY + posterBoxH);
      ctx.closePath();
      ctx.fill();

      // Stylized eclipse / cinema sun & perspective grid floor
      const horizonY = posterY + posterBoxH * 0.62;
      const eclipseR = 114;
      const sunGrad = ctx.createRadialGradient(
        artCenterX,
        horizonY - 26,
        14,
        artCenterX,
        horizonY - 26,
        eclipseR * 1.4
      );
      sunGrad.addColorStop(0, '#FFFBEB');
      sunGrad.addColorStop(0.45, album.secondaryColor);
      sunGrad.addColorStop(0.75, album.accentColor);
      sunGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(artCenterX, horizonY - 26, eclipseR * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Anamorphic horizontal lens flare streak
      const flare = ctx.createLinearGradient(posterX, horizonY - 26, posterX + posterBoxW, horizonY - 26);
      flare.addColorStop(0, 'rgba(255,255,255,0)');
      flare.addColorStop(0.5, 'rgba(255,255,255,0.92)');
      flare.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = flare;
      ctx.fillRect(posterX, horizonY - 29, posterBoxW, 5);

      // Perspective vanishing floor lines
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.6;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(artCenterX + i * 24, horizonY);
        ctx.lineTo(artCenterX + i * 98, posterY + posterBoxH);
        ctx.stroke();
      }
      for (let r = 0; r < 6; r++) {
        const hy = horizonY + Math.pow(r / 5, 1.65) * (posterY + posterBoxH - horizonY);
        ctx.beginPath();
        ctx.moveTo(posterX, hy);
        ctx.lineTo(posterX + posterBoxW, hy);
        ctx.stroke();
      }
      ctx.restore();

      // Collector Festival Laurel above poster artwork
      drawLaurelWreath(
        ctx,
        artCenterX,
        posterY + posterBoxH + 64,
        44,
        'rgba(248, 250, 252, 0.85)',
        'RESTORED TRANSFER',
        isBluRayCase ? '405NM HD EDITION' : 'ARCHIVE PRINT'
      );
    } else {
      // Synth Nocturne / PSX 32-bit Horizon Prism Composition
      const horizonY = artCenterY + 54;
      const sunGrad = ctx.createLinearGradient(0, horizonY - 190, 0, horizonY + 20);
      sunGrad.addColorStop(0, '#FEF08A');
      sunGrad.addColorStop(0.5, album.accentColor);
      sunGrad.addColorStop(1, album.secondaryColor);
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(artCenterX, horizonY - 36, 172, Math.PI, Math.PI * 2);
      ctx.fill();

      // Sliced retro sun bars
      ctx.fillStyle = album.bgEnd;
      [horizonY - 96, horizonY - 68, horizonY - 46, horizonY - 28].forEach((sy, idx) => {
        ctx.fillRect(artCenterX - 180, sy, 360, 6 + idx * 3);
      });

      // Neon wireframe perspective floor
      ctx.strokeStyle = `${album.secondaryColor}88`;
      ctx.lineWidth = 2;
      for (let i = -7; i <= 7; i++) {
        ctx.beginPath();
        ctx.moveTo(artCenterX + i * 28, horizonY);
        ctx.lineTo(artCenterX + i * 104, h - bottomSafe - 82);
        ctx.stroke();
      }
      for (let j = 0; j < 7; j++) {
        const ly = horizonY + Math.pow(j / 6, 1.55) * (h - bottomSafe - 82 - horizonY);
        ctx.beginPath();
        ctx.moveTo(contentLeft + 18, ly);
        ctx.lineTo(contentRight - 18, ly);
        ctx.stroke();
      }
    }

    // Precision outer gallery border frame
    ctx.strokeStyle = isGoldTribute ? 'rgba(212, 161, 62, 0.55)' : 'rgba(248, 250, 252, 0.24)';
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, contentLeft, topSafe, contentW, h - topSafe - bottomSafe, 10);
    ctx.stroke();

    // High-contrast top theatrical typography
    ctx.fillStyle = album.accentColor;
    ctx.font = '700 19px "JetBrains Mono", monospace';
    ctx.fillText(
      `${artist.toUpperCase()}  ·  ${album.catalogNo}`,
      contentLeft + 30,
      topSafe + 48
    );

    ctx.fillStyle = '#F8FAFC';
    fitAndDrawTitle(
      ctx,
      title,
      contentLeft + 30,
      topSafe + 108,
      contentW - 60,
      isTall ? 64 : 66,
      34,
      1.04,
      2
    );

    // Bottom corner edition stamps
    if (!isTall) {
      ctx.fillStyle = album.accentColor;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(album.genre.toUpperCase(), contentLeft + 30, h - bottomSafe - 28);
      ctx.fillStyle = 'rgba(248,250,252,0.72)';
      ctx.textAlign = 'right';
      ctx.fillText(`${label.toUpperCase()} · ${year}`, contentRight - 30, h - bottomSafe - 28);
      ctx.textAlign = 'left';
    }
    ctx.restore();
  } else {
    // --------------------------------------------------------------------------
    // ANALOG / ARCHIVAL HERITAGE: Deutsche Grammophon / Studer Reel-to-Reel Tape Cardstock
    // --------------------------------------------------------------------------
    ctx.save();
    // Inner cream archival card frame
    ctx.fillStyle = '#F7F3EA';
    drawRoundedRectPath(ctx, contentLeft, topSafe, contentW, h - topSafe - bottomSafe, 10);
    ctx.fill();
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner recessed print hairline
    ctx.strokeStyle = 'rgba(41, 37, 36, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      contentLeft + 16,
      topSafe + 16,
      contentW - 32,
      h - topSafe - bottomSafe - 32
    );

    // Signature editorial top ribbon + catalog seal
    const ribbonY = topSafe + 258;
    ctx.fillStyle = album.accentColor;
    ctx.fillRect(contentLeft + 16, ribbonY, contentW - 32, 74);
    ctx.fillStyle = album.secondaryColor;
    ctx.fillRect(contentLeft + 16, ribbonY + 74, contentW - 32, 22);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 21px "JetBrains Mono", monospace';
    ctx.fillText(
      `${label.toUpperCase()}  ·  ${album.catalogNo}`,
      contentLeft + 42,
      ribbonY + 45
    );
    ctx.textAlign = 'right';
    ctx.fillText(year, contentRight - 42, ribbonY + 45);
    ctx.textAlign = 'left';

    // Precision aluminum reel-to-reel tape transport illustration
    const reelAreaTop = ribbonY + 110;
    const reelAreaBottom = h - bottomSafe - 54;
    const reelY = (reelAreaTop + reelAreaBottom) * 0.52;
    const reelOffset = Math.min(168, contentW * 0.22);
    const reelR = Math.min(126, (reelAreaBottom - reelAreaTop) * 0.4);

    // Magnetic tape ribbon path across reels & tension guide rollers
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(artCenterX - reelOffset - reelR * 0.72, reelY + reelR * 0.42);
    ctx.lineTo(artCenterX - reelOffset * 0.45, reelY + reelR * 1.05);
    ctx.lineTo(artCenterX + reelOffset * 0.45, reelY + reelR * 1.05);
    ctx.lineTo(artCenterX + reelOffset + reelR * 0.72, reelY + reelR * 0.42);
    ctx.stroke();

    [artCenterX - reelOffset, artCenterX + reelOffset].forEach((rx, idx) => {
      // Metallic reel aluminum disc
      const reelGrad = ctx.createLinearGradient(rx - reelR, reelY - reelR, rx + reelR, reelY + reelR);
      reelGrad.addColorStop(0, '#E7E5E4');
      reelGrad.addColorStop(0.5, '#D6D3D1');
      reelGrad.addColorStop(1, '#A8A29E');
      ctx.fillStyle = reelGrad;
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rx, reelY, reelR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner dark magnetic tape pack
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.arc(rx, reelY, reelR * (idx === 0 ? 0.68 : 0.56), 0, Math.PI * 2);
      ctx.fill();

      // 3 Nab hub aluminum cutout spokes
      for (let s = 0; s < 3; s++) {
        const a = (s * Math.PI * 2) / 3 + idx * 0.4;
        ctx.fillStyle = '#F7F3EA';
        ctx.beginPath();
        ctx.moveTo(rx + Math.cos(a - 0.28) * (reelR * 0.34), reelY + Math.sin(a - 0.28) * (reelR * 0.34));
        ctx.arc(rx, reelY, reelR * 0.84, a - 0.22, a + 0.22);
        ctx.lineTo(rx + Math.cos(a + 0.28) * (reelR * 0.34), reelY + Math.sin(a + 0.28) * (reelR * 0.34));
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1C1917';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Knurled silver NAB center hub
      ctx.fillStyle = '#E5E7EB';
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(rx, reelY, reelR * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = album.accentColor;
      ctx.beginPath();
      ctx.arc(rx, reelY, reelR * 0.09, 0, Math.PI * 2);
      ctx.fill();
    });

    // Analog cover typography above ribbon
    ctx.fillStyle = '#1C1917';
    fitAndDrawTitle(
      ctx,
      title,
      contentLeft + 42,
      topSafe + 96,
      contentW - 84,
      58,
      32,
      1.05,
      2
    );
    ctx.fillStyle = '#57534E';
    ctx.font = '600 26px "DM Sans", sans-serif';
    ctx.fillText(artist, contentLeft + 42, topSafe + 218);

    // Subtle analog VU / archival stamp bottom
    ctx.fillStyle = '#57534E';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText(
      `MASTER EDITION  ·  ${album.genre.toUpperCase()}`,
      contentLeft + 42,
      h - bottomSafe - 28
    );
    ctx.restore();
  }

  // Final packaging framing & subtle print grain
  drawCinemaFooterBilling(
    isDarkCover ? '#FFFFFF' : '#18181B',
    isDarkCover ? 'rgba(248,250,252,0.72)' : 'rgba(24,24,27,0.68)'
  );
  drawCropRegistrationMarks(
    ctx,
    w,
    h,
    isDarkCover ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.14)',
    isDvdCase ? 104 : isBluRayCase ? 62 : 24
  );
  drawPsxStrip();
  drawDvdHeaderStrip();
  drawBluRaySubTrim();
  drawPaperGrain(ctx, w, h, 0.03, seed);
  return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

export function createInnerBookletTexture(
  album: AlbumPreset,
  custom: CustomArtworkState,
  maxAnisotropy: number,
  caseFormat: CaseFormat = album.caseFormat,
  customInsideImg: HTMLImageElement | null = null,
  page: 'left' | 'right' = 'left'
): THREE.CanvasTexture {
  const isDvd = caseFormat === 'dvd';
  const isBd = caseFormat === 'bluray';
  const w = 1024;
  const h = isDvd ? 1408 : isBd ? 1280 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (page === 'left' && customInsideImg) {
    const imgRatio = customInsideImg.width / customInsideImg.height;
    const targetRatio = w / h;
    let sx = 0,
      sy = 0,
      sw = customInsideImg.width,
      sh = customInsideImg.height;
    if (imgRatio > targetRatio) {
      sw = customInsideImg.height * targetRatio;
      sx = (customInsideImg.width - sw) / 2;
    } else {
      sh = customInsideImg.width / targetRatio;
      sy = (customInsideImg.height - sh) / 2;
    }
    ctx.drawImage(customInsideImg, sx, sy, sw, sh, 0, 0, w, h);
    return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  }

  const isDark = album.artworkStyle === 'nocturne' || album.id === 'tribute-james-russell';
  const bg = isDark ? '#101420' : '#F8F6F2';
  const fg = isDark ? '#F1F5F9' : '#18181B';
  const muted = isDark ? 'rgba(241,245,249,0.68)' : 'rgba(24,24,27,0.62)';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, w - 96, h - 96);

  const title = custom.title.trim() || album.title;
  const artist = custom.artist.trim() || album.artist;
  const year = custom.year.trim() || album.year;
  const label = custom.label.trim() || album.label;

  ctx.fillStyle = album.accentColor;
  ctx.fillRect(88, 92, 72, 6);

  if (page === 'right') {
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillStyle = muted;
    ctx.fillText('EDITION DETAILS & LINER NOTES', 88, 134);

    ctx.fillStyle = fg;
    const rightTitleH = fitAndDrawTitle(ctx, title, 88, 182, w - 176, 36, 26, 1.1, 2);

    const metaY = 182 + rightTitleH + 46;
    const metaItems: [string, string][] = [
      ['ARTIST', artist],
      ['LABEL', label],
      ['YEAR', year],
      ['GENRE', album.genre],
      ['CATALOG', album.catalogNo],
      ['TEMPO', `${album.bpm} BPM`],
    ];

    metaItems.forEach(([k, v], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const mx = 88 + col * 430;
      const my = metaY + row * 72;
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillStyle = muted;
      ctx.fillText(k, mx, my);
      ctx.font = '500 22px "DM Sans", sans-serif';
      ctx.fillStyle = fg;
      const valLine = wrapTextLines(ctx, v, 390, 1)[0] ?? '';
      ctx.fillText(valLine, mx, my + 28);
    });

    const notesY = metaY + 250;
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)';
    ctx.beginPath();
    ctx.moveTo(88, notesY - 24);
    ctx.lineTo(w - 88, notesY - 24);
    ctx.stroke();

    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillStyle = muted;
    ctx.fillText('LINER NOTES', 88, notesY + 8);
    ctx.font = '400 21px "DM Sans", sans-serif';
    ctx.fillStyle = fg;
    const noteLines = wrapTextLines(ctx, album.linerNote, w - 176, 6);
    noteLines.forEach((line, idx) => ctx.fillText(line, 88, notesY + 46 + idx * 32));

    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillStyle = muted;
    ctx.fillText('CREDITS', 88, h - 160);
    ctx.font = '400 19px "DM Sans", sans-serif';
    ctx.fillStyle = muted;
    const creditLines = wrapTextLines(ctx, album.credits, w - 176, 3);
    creditLines.forEach((line, idx) => ctx.fillText(line, 88, h - 126 + idx * 28));

    return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  }

  ctx.fillStyle = fg;
  const usedTitleH = fitAndDrawTitle(ctx, title, 88, 152, w - 176, 40, 28, 1.1, 2);
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillStyle = muted;
  ctx.fillText(artist, 88, 152 + usedTitleH + 10);

  // Tracklist inside booklet
  let y = 152 + usedTitleH + 86;
  ctx.fillStyle = fg;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(isDvd || isBd ? 'CHAPTER INDEX & SOUNDTRACK' : 'TRACKLISTING & TIMECODE', 88, y);

  y += 52;
  album.tracks.slice(0, 8).forEach((track) => {
    ctx.fillStyle = album.accentColor;
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(String(track.number).padStart(2, '0'), 88, y);

    ctx.fillStyle = fg;
    ctx.font = '500 24px "DM Sans", sans-serif';
    ctx.fillText(track.title.slice(0, 34), 146, y);

    ctx.fillStyle = muted;
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(track.duration, w - 88, y);
    ctx.textAlign = 'left';

    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.beginPath();
    ctx.moveTo(88, y + 18);
    ctx.lineTo(w - 88, y + 18);
    ctx.stroke();
    y += 54;
  });

  // Liner notes wrapped
  const linerTop = Math.max(y + 38, h - 320);
  ctx.fillStyle = fg;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(isDvd || isBd ? 'PRODUCTION NOTES' : 'LINER NOTES', 88, linerTop);

  ctx.fillStyle = muted;
  ctx.font = '400 22px "DM Sans", sans-serif';
  const words = album.linerNote.split(' ');
  let line = '';
  let ly = linerTop + 42;
  for (const word of words) {
    const test = line + word + ' ';
    if (ctx.measureText(test).width > w - 176) {
      ctx.fillText(line.trim(), 88, ly);
      line = word + ' ';
      ly += 33;
      if (ly > h - 130) break;
    } else {
      line = test;
    }
  }
  if (line.trim() && ly <= h - 115) ctx.fillText(line.trim(), 88, ly);

  ctx.fillStyle = muted;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(album.credits.slice(0, 68), 88, h - 82);

  drawPaperGrain(ctx, w, h, 0.025, hashStr(album.id));
  return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

export function createBackInlayTexture(
  album: AlbumPreset,
  custom: CustomArtworkState,
  maxAnisotropy: number,
  caseFormat: CaseFormat = album.caseFormat,
  discType: CdDiscType = album.discType,
  customBackImg: HTMLImageElement | null = null
): THREE.CanvasTexture {
  const isDvd = caseFormat === 'dvd';
  const isBd = caseFormat === 'bluray';
  const isTall = isDvd || isBd;

  // Match exact physical aspect ratio so back cover typography & barcodes NEVER stretch!
  const w = isTall ? 1024 : 1280;
  const h = isDvd ? 1408 : isBd ? 1280 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isDark =
    Boolean(customBackImg) ||
    album.artworkStyle === 'nocturne' ||
    isBd ||
    isDvd ||
    album.id === 'tribute-james-russell';
  const bg = isBd ? '#0A1224' : isDark ? '#0B0F19' : '#F4F1EC';
  const fg = isDark ? '#F8FAFC' : '#18181B';
  const muted = isDark ? 'rgba(248,250,252,0.78)' : 'rgba(24,24,27,0.62)';

  const title = custom.title.trim() || album.title;
  const artist = custom.artist.trim() || album.artist;
  const year = custom.year.trim() || album.year;
  const label = custom.label.trim() || album.label;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (customBackImg) {
    const imgRatio = customBackImg.width / customBackImg.height;
    const targetRatio = w / h;
    let sx = 0,
      sy = 0,
      sw = customBackImg.width,
      sh = customBackImg.height;
    if (imgRatio > targetRatio) {
      sw = customBackImg.height * targetRatio;
      sx = (customBackImg.width - sw) / 2;
    } else {
      sh = customBackImg.width / targetRatio;
      sy = (customBackImg.height - sh) / 2;
    }
    ctx.drawImage(customBackImg, sx, sy, sw, sh, 0, 0, w, h);
    ctx.fillStyle = 'rgba(6, 8, 14, 0.52)';
    ctx.fillRect(0, 0, w, h);
  }

  // Top accent banner
  ctx.fillStyle = isBd ? '#1D4ED8' : album.accentColor;
  ctx.fillRect(0, 0, w, isTall ? 26 : 18);

  if (isTall) {
    // --------------------------------------------------------------------------
    // PORTRAIT CINEMA / HD BACK COVER (DVD 1024x1408 · BLU-RAY 1024x1280)
    // --------------------------------------------------------------------------
    ctx.fillStyle = album.accentColor;
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(
      isBd ? 'BLU-RAY HIGH DEFINITION ARCHIVE' : 'SPECIAL COLLECTOR DVD EDITION',
      74,
      82
    );

    ctx.fillStyle = fg;
    const titleH = fitAndDrawTitle(ctx, title, 74, 134, w - 148, 52, 32, 1.06, 2);
    ctx.fillStyle = muted;
    ctx.font = '500 24px "DM Sans", sans-serif';
    ctx.fillText(`${artist}  ·  ${year}  ·  ${album.genre}`, 74, 134 + titleH + 6);

    // Two Framed Scene Preview Stills side-by-side
    const stillY = 134 + titleH + 40;
    const stillW = (w - 148 - 22) / 2;
    const stillH = 196;
    [0, 1].forEach((idx) => {
      const sx = 74 + idx * (stillW + 22);
      const sg = ctx.createLinearGradient(sx, stillY, sx + stillW, stillY + stillH);
      sg.addColorStop(0, idx === 0 ? '#111827' : album.accentColor + '44');
      sg.addColorStop(0.55, idx === 0 ? album.secondaryColor + '55' : '#1E293B');
      sg.addColorStop(1, '#090B12');
      ctx.fillStyle = sg;
      drawRoundedRectPath(ctx, sx, stillY, stillW, stillH, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      drawRoundedRectPath(ctx, sx, stillY, stillW, stillH, 10);
      ctx.clip();
      ctx.fillStyle = idx === 0 ? album.accentColor : album.secondaryColor;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(sx + stillW * (idx === 0 ? 0.65 : 0.35), stillY + stillH * 0.48, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, stillY + stillH * 0.68);
      ctx.lineTo(sx + stillW, stillY + stillH * 0.68);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(idx === 0 ? 'SCENE 01 · MASTER TRANSFER' : 'SCENE 02 · SOUNDSTAGE', sx + 14, stillY + stillH - 14);
    });

    // Editorial Synopsis
    const synTop = stillY + stillH + 48;
    ctx.fillStyle = album.accentColor;
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText('SYNOPSIS & EDITION NOTES', 74, synTop);

    ctx.fillStyle = fg;
    ctx.font = '400 22px "DM Sans", sans-serif';
    const synLines = wrapTextLines(ctx, album.linerNote, w - 148, 4);
    synLines.forEach((line, i) => {
      ctx.fillText(line, 74, synTop + 36 + i * 32);
    });

    // Chapter Index
    let cy = synTop + 36 + synLines.length * 32 + 34;
    ctx.fillStyle = album.accentColor;
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText('CHAPTERS & AUDIO PROGRAMS', 74, cy);
    cy += 38;

    album.tracks.slice(0, 5).forEach((track) => {
      ctx.fillStyle = album.accentColor;
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(String(track.number).padStart(2, '0'), 74, cy);

      ctx.fillStyle = fg;
      ctx.font = '500 23px "DM Sans", sans-serif';
      ctx.fillText(track.title.slice(0, 36), 124, cy);

      ctx.fillStyle = muted;
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(track.duration, w - 74, cy);
      ctx.textAlign = 'left';

      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(74, cy + 16);
      ctx.lineTo(w - 74, cy + 16);
      ctx.stroke();
      cy += 46;
    });

    // Technical Specifications Grid + Format Badge + UPC Barcode
    const specY = h - 252;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    drawRoundedRectPath(ctx, 74, specY, w - 148, 84, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const cols = [
      { k: 'VIDEO', v: isBd ? '1080p / 4K AVC' : '16:9 ANAMORPHIC' },
      { k: 'AUDIO', v: isBd ? 'LPCM 24-BIT / 5.1' : 'DOLBY PCM STEREO' },
      { k: 'MEDIUM', v: isBd ? 'BD-50 · 405NM' : 'DVD-9 DUAL LAYER' },
      { k: 'REGION', v: 'ALL / FREE' },
    ];
    cols.forEach((c, idx) => {
      const bx = 94 + idx * ((w - 188) / 4);
      ctx.fillStyle = muted;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(c.k, bx, specY + 30);
      ctx.fillStyle = fg;
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(c.v, bx, specY + 58);
    });

    if (isBd) {
      drawBluRayBadge(ctx, 114, h - 102, fg, 1.1);
    } else {
      drawDvdVideoBadge(ctx, 128, h - 98, fg, 1.05);
    }

    drawBarcode(ctx, w - 334, h - 144, 260, 108, album.upc, '#111111');

    ctx.fillStyle = muted;
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(`℗ & © ${year} ${label}. ${album.catalogNo}.`, 74, h - 38);
  } else {
    // --------------------------------------------------------------------------
    // JEWEL / SLIMLINE BACK TRAY INLAY (1280 x 1024)
    // --------------------------------------------------------------------------
    ctx.fillStyle = fg;
    const titleH = fitAndDrawTitle(ctx, title, 88, 128, w - 176, 52, 32, 1.06, 2);
    ctx.fillStyle = muted;
    ctx.font = '500 26px "DM Sans", sans-serif';
    ctx.fillText(`${artist}  ·  ${album.genre}`, 88, 128 + titleH + 8);

    let ty = 128 + titleH + 90;
    const visibleTracks = album.tracks.slice(0, 7);
    const stepY = visibleTracks.length > 5 ? 64 : 78;

    visibleTracks.forEach((track) => {
      ctx.fillStyle = album.accentColor;
      ctx.font = '600 23px "JetBrains Mono", monospace';
      ctx.fillText(String(track.number).padStart(2, '0'), 88, ty);

      ctx.fillStyle = fg;
      ctx.font = '500 29px "DM Sans", sans-serif';
      ctx.fillText(track.title.slice(0, 42), 160, ty);

      ctx.fillStyle = muted;
      ctx.font = '500 23px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(track.duration, w - 88, ty);
      ctx.textAlign = 'left';

      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(88, ty + 22);
      ctx.lineTo(w - 88, ty + 22);
      ctx.stroke();

      ty += stepY;
    });

    if (discType === 'psx') {
      ctx.fillStyle = fg;
      ctx.font = '800 22px "JetBrains Mono", monospace';
      ctx.fillText('PSX · 32-BIT BLACK POLYCARBONATE · △ ○ × □', 88, 862);
    } else {
      drawCompactDiscLogo(ctx, 88, 858, fg, 1.12);
    }
    drawBarcode(ctx, w - 348, 804, 260, 118, album.upc, '#111111');

    ctx.fillStyle = muted;
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText(`℗ & © ${year} ${label}. ${album.catalogNo}.`, 88, 956);
    ctx.fillText('OPTICAL DIGITAL MASTER · ALL RIGHTS RESERVED.', 88, 984);
  }

  drawPaperGrain(ctx, w, h, 0.025, hashStr(album.id + title));
  return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

export function createSpineTexture(
  album: AlbumPreset,
  custom: CustomArtworkState,
  maxAnisotropy: number,
  caseFormat: CaseFormat = album.caseFormat,
  discType: CdDiscType = album.discType
): THREE.CanvasTexture {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isDark =
    album.artworkStyle === 'nocturne' ||
    caseFormat === 'dvd' ||
    caseFormat === 'bluray' ||
    album.id === 'tribute-james-russell';
  const bg = caseFormat === 'bluray' ? '#173E9E' : isDark ? '#0B0F19' : '#F4F1EC';
  const fg = caseFormat === 'bluray' || isDark ? '#F8FAFC' : '#18181B';

  const title = custom.title.trim() || album.title;
  const artist = custom.artist.trim() || album.artist;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = album.accentColor;
  ctx.fillRect(0, 0, 36, h);
  ctx.fillRect(w - 36, 0, 36, h);

  ctx.fillStyle = fg;
  ctx.font = '600 30px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(album.catalogNo, 62, h / 2);

  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${artist.toUpperCase()}  —  ${title.toUpperCase()}`.slice(0, 42),
    w / 2,
    h / 2
  );

  ctx.textAlign = 'right';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  const spineBadge =
    discType === 'bluray' || caseFormat === 'bluray'
      ? 'BD'
      : discType === 'dvd' || caseFormat === 'dvd'
      ? 'DVD'
      : discType === 'psx'
      ? 'PSX'
      : 'CD';
  ctx.fillText(spineBadge, w - 62, h / 2);

  return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

export function createDiscLabelTexture(
  album: AlbumPreset,
  custom: CustomArtworkState,
  discFinish: DiscFinish,
  discType: CdDiscType,
  customImg: HTMLImageElement | null,
  maxAnisotropy: number,
  customDiscImg: HTMLImageElement | null = null
): THREE.CanvasTexture {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const title = custom.title.trim() || album.title;
  const artist = custom.artist.trim() || album.artist;
  const year = custom.year.trim() || album.year;
  const label = custom.label.trim() || album.label;

  ctx.clearRect(0, 0, size, size);

  const outerRim = discType === 'picture' || customDiscImg ? 506 : 478;
  const innerRim = 186;

  // 0. DEDICATED CUSTOM DISC TEMPLATE ART
  if (customDiscImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerRim, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerRim, 0, Math.PI * 2, true);
    ctx.clip();

    const imgRatio = customDiscImg.width / customDiscImg.height;
    let sx = 0,
      sy = 0,
      sw = customDiscImg.width,
      sh = customDiscImg.height;
    if (imgRatio > 1) {
      sw = customDiscImg.height;
      sx = (customDiscImg.width - sw) / 2;
    } else {
      sh = customDiscImg.width;
      sy = (customDiscImg.height - sh) / 2;
    }
    const scale = album.discImageScale ?? 1;
    const offsetX = (album.discImageOffsetX ?? 0) * size;
    const offsetY = (album.discImageOffsetY ?? 0) * size;
    const drawSize = size * scale;
    const dx = (size - drawSize) / 2 + offsetX;
    const dy = (size - drawSize) / 2 + offsetY;
    ctx.drawImage(customDiscImg, sx, sy, sw, sh, dx, dy, drawSize, drawSize);
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, innerRim, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 152, 0, Math.PI * 2);
    ctx.stroke();

    return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  }

  // 1. VINYL-GROOVE CD
  if (discType === 'vinyl') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 504, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerRim, 0, Math.PI * 2, true);
    ctx.clip();

    ctx.fillStyle = '#121318';
    ctx.fillRect(0, 0, size, size);

    for (let r = 278; r < 498; r += 3.2) {
      ctx.strokeStyle = r % 22 < 3 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = album.accentColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 274, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 260, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title.slice(0, 20), cx, cy - 208);
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText(`${artist.slice(0, 24).toUpperCase()}`, cx, cy + 218);
    ctx.fillText('33⅓ RPM · DIGITAL VINYL', cx, cy + 242);

    ctx.restore();
    return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  }

  // 2. BURNABLE CD-R
  if (discType === 'cdr') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 488, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerRim, 0, Math.PI * 2, true);
    ctx.clip();

    const ringGrad = ctx.createRadialGradient(cx, cy, innerRim, cx, cy, 488);
    ringGrad.addColorStop(0, 'rgba(235, 240, 245, 0.85)');
    ringGrad.addColorStop(0.55, 'rgba(220, 228, 236, 0.62)');
    ringGrad.addColorStop(1, 'rgba(205, 218, 230, 0.78)');
    ctx.fillStyle = ringGrad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 2;
    [220, 390, 460].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 2;
    [275, 335].forEach((yLine) => {
      ctx.beginPath();
      ctx.moveTo(270, yLine);
      ctx.lineTo(754, yLine);
      ctx.stroke();
    });

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = 'italic 700 42px "DM Sans", sans-serif';
    ctx.fillText(title.slice(0, 22), cx, 265);
    ctx.font = 'italic 600 28px "DM Sans", sans-serif';
    ctx.fillText(artist.slice(0, 28), cx, 326);

    ctx.fillStyle = '#0f766e';
    ctx.fillRect(cx - 140, 745, 280, 44);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('CD-R  700MB · 80MIN', cx, 774);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(`${album.catalogNo}  ·  48X RECORDABLE`, cx, 822);

    ctx.restore();
    return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  }

  // 2B. PSX 32-BIT GAME DISC
  if (discType === 'psx') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 492, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerRim, 0, Math.PI * 2, true);
    ctx.clip();

    ctx.fillStyle = '#E4E7EC';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#0F1117';
    ctx.fillRect(0, 0, size, cy - 30);

    ctx.fillStyle = album.accentColor;
    ctx.fillRect(0, cy - 38, size, 16);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title.slice(0, 22), cx, 286);
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(artist.toUpperCase().slice(0, 28), cx, 324);

    ctx.fillStyle = '#111827';
    ctx.font = '700 25px "JetBrains Mono", monospace';
    ctx.fillText('OPTICAL GAME DISC · 32-BIT', cx, 742);
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText(`${album.catalogNo}  ·  NTSC-U / PAL  ·  ${year}`, cx, 780);
    ctx.fillText('BLACK POLYCARBONATE SUBSTRATE', cx, 810);

    ctx.fillStyle = '#111827';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText('△ ○ × □', 112, cy + 54);
    ctx.fillText('DISC 01', size - 116, cy + 54);

    ctx.restore();
    return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  }

  // 2C. DVD & BLU-RAY OPTICAL DISCS
  if (discType === 'dvd' || discType === 'bluray') {
    const isBd = discType === 'bluray';
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 496, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerRim, 0, Math.PI * 2, true);
    ctx.clip();

    const grad = ctx.createRadialGradient(cx, cy - 120, 40, cx, cy, 520);
    if (isBd) {
      grad.addColorStop(0, '#38BDF8');
      grad.addColorStop(0.45, '#1D4ED8');
      grad.addColorStop(1, '#091534');
    } else {
      grad.addColorStop(0, '#7C3AED');
      grad.addColorStop(0.48, '#2E1065');
      grad.addColorStop(1, '#09090B');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Metallic concentric silkscreen tracks
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 468, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 212, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title.slice(0, 22), cx, 268);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 20px "DM Sans", sans-serif';
    ctx.fillText(artist.toUpperCase().slice(0, 28), cx, 304);

    if (isBd) {
      drawBluRayBadge(ctx, cx - 72, 748, '#FFFFFF', 1.0);
    } else {
      drawDvdVideoBadge(ctx, cx, 750, '#FFFFFF', 1.0);
    }

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText(`${album.catalogNo}  ·  ${year}  ·  ${label.toUpperCase().slice(0, 20)}`, cx, 812);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.fillText(isBd ? '405NM HD' : '16:9 WIDE', 124, cy + 6);
    ctx.fillText(isBd ? 'BD-50 DUAL' : 'DVD-9 PCM', size - 124, cy + 6);

    ctx.restore();
    return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
  }

  // 3. STANDARD / MINI-CD / GOLD MASTER / PICTURE DISC
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, outerRim, 0, Math.PI * 2);
  ctx.arc(cx, cy, innerRim, 0, Math.PI * 2, true);
  ctx.clip();

  if (customImg) {
    const imgRatio = customImg.width / customImg.height;
    let sx = 0,
      sy = 0,
      sw = customImg.width,
      sh = customImg.height;
    if (imgRatio > 1) {
      sw = customImg.height;
      sx = (customImg.width - sw) / 2;
    } else {
      sh = customImg.width;
      sy = (customImg.height - sh) / 2;
    }
    ctx.drawImage(customImg, sx, sy, sw, sh, 0, 0, size, size);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 0, size, size);
  } else {
    const isGold = discType === 'gold' || discFinish === 'gold';
    const silkscreenBg = isGold
      ? '#2E210C'
      : discFinish === 'obsidian'
      ? '#141519'
      : album.artworkStyle === 'nocturne'
      ? '#111625'
      : '#F4F1EB';

    ctx.fillStyle = silkscreenBg;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = isGold ? '#D4A13E' : album.accentColor;
    ctx.beginPath();
    ctx.arc(cx, cy, outerRim, -0.35, Math.PI + 0.35);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.globalAlpha = 0.88;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = isGold ? '#F6D98B' : album.secondaryColor;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 340, 0.2, Math.PI * 0.9);
    ctx.stroke();

    if (discType === 'gold') {
      ctx.strokeStyle = 'rgba(246, 217, 139, 0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 430, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const lightText =
    customImg !== null ||
    discType === 'gold' ||
    discFinish === 'obsidian' ||
    discFinish === 'gold' ||
    album.artworkStyle === 'nocturne';
  const ink = lightText ? '#F8FAFC' : '#18181B';
  const inkMuted = lightText ? 'rgba(248,250,252,0.78)' : 'rgba(24,24,27,0.72)';

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title.slice(0, 22), cx, 268);

  ctx.fillStyle = inkMuted;
  ctx.font = '600 22px "DM Sans", sans-serif';
  ctx.fillText(artist.toUpperCase().slice(0, 28), cx, 304);

  ctx.fillStyle = ink;
  ctx.font = '600 19px "JetBrains Mono", monospace';
  const formatTag =
    discType === 'mini'
      ? '80MM MINI-CD'
      : discType === 'gold'
      ? '24K GOLD MASTER'
      : discType === 'picture'
      ? 'PICTURE DISC'
      : 'STEREO';
  ctx.fillText(`${album.catalogNo}  ·  ${year}  ·  ${formatTag}`, cx, 780);

  ctx.fillStyle = inkMuted;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(label.toUpperCase().slice(0, 32), cx, 814);

  drawCompactDiscLogo(ctx, cx + 225, cy - 10, ink, 0.72);

  ctx.fillStyle = inkMuted;
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('COMPACT DISC', 92, cy - 12);
  ctx.fillText('DIGITAL AUDIO', 92, cy + 16);

  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, innerRim, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 152, 0, Math.PI * 2);
  ctx.stroke();

  return applyTextureDefaults(new THREE.CanvasTexture(canvas), maxAnisotropy, true);
}

/**
 * Concentric spiral micro-groove normal map for authentic radial specular shimmer on CD data face
 */
export function createDiscGrooveNormalMap(size = 512): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const half = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r = Math.sqrt(dx * dx + dy * dy);
      const idx = (y * size + x) * 4;

      if (r < 0.001) {
        data[idx] = 128;
        data[idx + 1] = 128;
        data[idx + 2] = 255;
        data[idx + 3] = 255;
        continue;
      }

      const groove = Math.sin(r * 220.0) * 0.22 + Math.sin(r * 45.0) * 0.08;
      const nx = (dx / r) * groove;
      const ny = (dy / r) * groove;
      const nz = Math.sqrt(Math.max(0.01, 1.0 - nx * nx - ny * ny));

      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.06,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.18)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
