import { AlbumPreset } from '../types/cdCase';

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function downloadUrlAsFile(url: string, filename: string) {
  try {
    const res = await fetch(url);
    if (!res.ok) return;
    const blob = await res.blob();
    triggerBlobDownload(blob, filename);
  } catch {
    // Fallback: open in new tab if CORS blocks fetch
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

function sanitizeFilename(name: string): string {
  return name.replace(/[<>:"/\\|?*]+/g, '_').trim() || 'track';
}

export async function downloadAlbumAudio(album: AlbumPreset): Promise<number> {
  const tracksToDownload = album.tracks.filter((t) => Boolean(t.streamUrl));
  let count = 0;

  for (const track of tracksToDownload) {
    if (!track.streamUrl) continue;
    const prefix = String(track.number).padStart(2, '0');
    const filename = `${sanitizeFilename(album.artist)} - ${sanitizeFilename(album.title)} - ${prefix} ${sanitizeFilename(track.title)}.mp3`;
    await downloadUrlAsFile(track.streamUrl, filename);
    count++;
    await new Promise((r) => setTimeout(r, 180));
  }

  if (count === 0 && album.audioFileUrl) {
    const filename = `${sanitizeFilename(album.artist)} - ${sanitizeFilename(album.title)}.mp3`;
    await downloadUrlAsFile(album.audioFileUrl, filename);
    count++;
  }

  return count;
}

export async function downloadFullCdPack(album: AlbumPreset): Promise<void> {
  const base = `${sanitizeFilename(album.artist)} - ${sanitizeFilename(album.title)}`;

  // 1. Download all audio tracks
  await downloadAlbumAudio(album);

  // 2. Download artwork assets (cover, disc, back, inside)
  const images: [string | null | undefined, string][] = [
    [album.coverImageUrl, `${base} - MAIN_CD.jpg`],
    [album.discImageUrl, `${base} - DISK_ART.jpg`],
    [album.backImageUrl, `${base} - BACK_CD.jpg`],
    [album.insideImageUrl, `${base} - INSIDE_CD.jpg`],
  ];

  for (const [url, filename] of images) {
    if (!url) continue;
    await downloadUrlAsFile(url, filename);
    await new Promise((r) => setTimeout(r, 150));
  }

  // 3. Download booklet & tracklist info
  const trackLines = album.tracks
    .map((t) => `${String(t.number).padStart(2, '0')}. ${t.title} (${t.duration})`)
    .join('\n');

  const bookletText = [
    `${album.title} — ${album.artist}`,
    `Year: ${album.year} | Label: ${album.label} | Catalog: ${album.catalogNo}`,
    `Genre: ${album.genre} | BPM: ${album.bpm}`,
    '',
    'TRACKLIST:',
    trackLines,
    '',
    'LINER NOTES:',
    album.linerNote,
    '',
    'CREDITS:',
    album.credits,
  ].join('\n');

  triggerBlobDownload(new Blob([bookletText], { type: 'text/plain;charset=utf-8' }), `${base} - Booklet.txt`);
}
