import { AlbumPreset, AlbumTrack, CaseFormat, CdDiscType } from '../types/cdCase';

export type PublicArchiveCategory = 'all' | 'audio' | 'psx' | 'dvd' | 'bluray';

export const PUBLIC_ARCHIVE_CLASSICS: AlbumPreset[] = [
  {
    id: 'pd-goldberg-variations',
    title: 'Goldberg Variations (BWV 988)',
    artist: 'J.S. Bach · Kimiko Ishizaka',
    year: '2012',
    label: 'Open Goldberg · CC0 1.0',
    catalogNo: 'OGP-988',
    genre: 'Classical · Public Domain',
    upc: '0 009880 17410 2',
    accentColor: '#B45309',
    secondaryColor: '#1E3A8A',
    bgStart: '#F5EFE6',
    bgEnd: '#E2D5C3',
    textColor: '#1C1917',
    artworkStyle: 'analog',
    discType: 'gold',
    caseFormat: 'jewel',
    defaultCaseFinish: 'clear',
    defaultTrayFinish: 'cream',
    defaultDiscFinish: 'gold',
    isPublicDomain: true,
    licenseLabel: 'CC0 1.0 Public Domain',
    archiveId: 'OpenGoldbergVariations',
    sourceUrl: 'https://archive.org/details/OpenGoldbergVariations',
    linerNote:
      'Dedicated strictly to the Public Domain under CC0 1.0. Performed on a Bösendorfer 290 Imperial grand piano for permanent open cultural preservation.',
    credits: 'Public Domain Score (1741) · Open Goldberg CC0 Master.',
    bpm: 74,
    synthScale: [67, 69, 71, 72, 74, 76, 78],
    tracks: [
      { number: 1, title: 'Aria', duration: '04:12', seconds: 252 },
      { number: 2, title: 'Variatio 1 a 1 Clav.', duration: '01:58', seconds: 118 },
      { number: 3, title: 'Variatio 7 al tempo di Giga', duration: '02:14', seconds: 134 },
      { number: 4, title: 'Variatio 25 (Adagio)', duration: '05:44', seconds: 344 },
      { number: 5, title: 'Aria da Capo', duration: '03:58', seconds: 238 },
    ],
  },
  {
    id: 'pd-voyager-golden-record',
    title: 'Voyager Sounds of Earth',
    artist: 'NASA Deep Space Archive',
    year: '1977',
    label: 'NASA · Public Domain',
    catalogNo: 'VGR-1977',
    genre: 'Space Archive · Public Domain',
    upc: '1 977082 00102 4',
    accentColor: '#D97706',
    secondaryColor: '#0284C7',
    bgStart: '#0E1320',
    bgEnd: '#05070D',
    textColor: '#F8FAFC',
    artworkStyle: 'nocturne',
    discType: 'gold',
    caseFormat: 'jewel',
    defaultCaseFinish: 'smoked',
    defaultTrayFinish: 'charcoal',
    defaultDiscFinish: 'gold',
    isPublicDomain: true,
    licenseLabel: 'Public Domain (US Gov / NASA)',
    archiveId: 'VoyagerGoldenRecord',
    sourceUrl: 'https://archive.org/details/VoyagerGoldenRecord',
    linerNote:
      'Public domain greetings, Earth acoustic signatures, and cosmic radio telemetry compiled for humanity’s interstellar time capsule aboard Voyager 1 & 2.',
    credits: 'NASA / JPL Public Domain Audio Archive.',
    bpm: 78,
    synthScale: [60, 62, 65, 67, 70, 72, 77],
    tracks: [
      { number: 1, title: 'Greetings in 55 Languages', duration: '04:08', seconds: 248 },
      { number: 2, title: 'Pulsar & Earth Rain', duration: '03:40', seconds: 220 },
      { number: 3, title: 'Whale Song Frequencies', duration: '04:22', seconds: 262 },
      { number: 4, title: 'Orbital Telemetry Chime', duration: '03:15', seconds: 195 },
    ],
  },
  {
    id: 'pd-moonlight-sonata',
    title: 'Moonlight Sonata Op. 27 No. 2',
    artist: 'Ludwig van Beethoven',
    year: '1801',
    label: 'Musopen Public Domain',
    catalogNo: 'MUS-027',
    genre: 'Classical Piano · PD',
    upc: '0 180102 70021 1',
    accentColor: '#334155',
    secondaryColor: '#64748B',
    bgStart: '#EEF2F6',
    bgEnd: '#D4DCE6',
    textColor: '#0F172A',
    artworkStyle: 'architectural',
    discType: 'vinyl',
    caseFormat: 'jewel',
    defaultCaseFinish: 'clear',
    defaultTrayFinish: 'charcoal',
    defaultDiscFinish: 'obsidian',
    isPublicDomain: true,
    licenseLabel: 'Public Domain Mark 1.0',
    linerNote:
      'Complete three-movement C-sharp minor sonata sourced from public-domain conservatory recordings, pressed on a vinyl-groove polycarbonate disc.',
    credits: 'Public Domain Recording · Musopen Classical Commons.',
    bpm: 64,
    synthScale: [61, 63, 64, 68, 69, 73, 76],
    tracks: [
      { number: 1, title: 'I. Adagio sostenuto', duration: '06:04', seconds: 364 },
      { number: 2, title: 'II. Allegretto', duration: '02:26', seconds: 146 },
      { number: 3, title: 'III. Presto agitato', duration: '07:18', seconds: 438 },
    ],
  },
  {
    id: 'pd-clair-de-lune',
    title: 'Suite Bergamasque · Clair de Lune',
    artist: 'Claude Debussy',
    year: '1905',
    label: 'Archive Commons',
    catalogNo: 'DEB-1905',
    genre: 'Impressionist Piano · PD',
    upc: '0 190503 11420 9',
    accentColor: '#2563EB',
    secondaryColor: '#38BDF8',
    bgStart: '#EFF6FF',
    bgEnd: '#DBEAFE',
    textColor: '#0F172A',
    artworkStyle: 'prismatic',
    discType: 'standard',
    caseFormat: 'jewel',
    defaultCaseFinish: 'frosted',
    defaultTrayFinish: 'clear',
    defaultDiscFinish: 'silver',
    isPublicDomain: true,
    licenseLabel: 'Public Domain',
    linerNote:
      'Impressionist nocturnal piano suite in the public domain, mastered with subtle ribbon-mic warmth for optical CD playback.',
    credits: 'Public Domain Classical Heritage · Frosted Jewel Edition.',
    bpm: 68,
    synthScale: [61, 65, 68, 70, 73, 75, 80],
    tracks: [
      { number: 1, title: 'Prélude', duration: '04:06', seconds: 246 },
      { number: 2, title: 'Menuet', duration: '04:28', seconds: 268 },
      { number: 3, title: 'Clair de Lune', duration: '05:12', seconds: 312 },
      { number: 4, title: 'Passepied', duration: '03:54', seconds: 234 },
    ],
  },
  {
    id: 'pd-satie-gymnopedies',
    title: 'Trois Gymnopédies',
    artist: 'Erik Satie',
    year: '1888',
    label: 'Mini-CD Pocket Press',
    catalogNo: 'SAT-080',
    genre: '80mm Mini-CD · PD',
    upc: '0 188808 00310 5',
    accentColor: '#9A3412',
    secondaryColor: '#0D9488',
    bgStart: '#F3EFE7',
    bgEnd: '#DED6C6',
    textColor: '#1C1917',
    artworkStyle: 'analog',
    discType: 'mini',
    caseFormat: 'jewel',
    defaultCaseFinish: 'clear',
    defaultTrayFinish: 'cream',
    defaultDiscFinish: 'silver',
    isPublicDomain: true,
    licenseLabel: 'Public Domain',
    linerNote:
      'Satie’s spare, meditative piano miniatures fit naturally on a 21-minute 80mm pocket Mini-CD.',
    credits: 'Public Domain Score (1888) · 80mm Mini-CD Pressing.',
    bpm: 62,
    synthScale: [62, 66, 69, 73, 74, 78, 81],
    tracks: [
      { number: 1, title: 'Gymnopédie No. 1', duration: '03:18', seconds: 198 },
      { number: 2, title: 'Gymnopédie No. 2', duration: '02:49', seconds: 169 },
      { number: 3, title: 'Gymnopédie No. 3', duration: '02:36', seconds: 156 },
    ],
  },
  {
    id: 'pd-vivaldi-four-seasons',
    title: 'The Four Seasons (Le Quattro Stagioni)',
    artist: 'Antonio Vivaldi',
    year: '1725',
    label: 'Open Baroque Archive',
    catalogNo: 'VIV-1725',
    genre: 'Baroque Strings · PD',
    upc: '0 172504 00412 8',
    accentColor: '#E15A3B',
    secondaryColor: '#059669',
    bgStart: '#FDF6EC',
    bgEnd: '#EAD8BE',
    textColor: '#1C1917',
    artworkStyle: 'prismatic',
    discType: 'picture',
    caseFormat: 'jewel',
    defaultCaseFinish: 'amber',
    defaultTrayFinish: 'cream',
    defaultDiscFinish: 'prism',
    isPublicDomain: true,
    licenseLabel: 'CC BY / Public Domain',
    linerNote:
      'Four violin concerti celebrating Spring, Summer, Autumn, and Winter—presented on a full-bleed optical picture disc.',
    credits: 'Public Domain Baroque Score (1725) · Amber Shell Edition.',
    bpm: 112,
    synthScale: [64, 66, 68, 71, 73, 76, 80],
    tracks: [
      { number: 1, title: 'La Primavera (Spring)', duration: '03:32', seconds: 212 },
      { number: 2, title: "L'Estate (Summer)", duration: '02:58', seconds: 178 },
      { number: 3, title: "L'Autunno (Autumn)", duration: '03:20', seconds: 200 },
      { number: 4, title: "L'Inverno (Winter)", duration: '03:28', seconds: 208 },
    ],
  },
  {
    id: 'pd-psx-netyaroze',
    title: 'NetYaroze Homebrew Vol. 1',
    artist: 'Open Hobbyist Archive',
    year: '1998',
    label: 'PSX Black Disc · Open Dev',
    catalogNo: 'NYZ-001',
    genre: 'PSX Homebrew · Freeware',
    upc: '4 948872 19980 1',
    accentColor: '#2563EB',
    secondaryColor: '#EC4899',
    bgStart: '#121521',
    bgEnd: '#07090F',
    textColor: '#F8FAFC',
    artworkStyle: 'nocturne',
    discType: 'psx',
    caseFormat: 'jewel',
    defaultCaseFinish: 'smoked',
    defaultTrayFinish: 'charcoal',
    defaultDiscFinish: 'obsidian',
    isPublicDomain: true,
    licenseLabel: 'Open Homebrew / Freeware',
    linerNote:
      'Preserved collection of community 32-bit homebrew games and real-time demoscene shaders compiled onto a black-substrate PSX disc.',
    credits: '32-Bit Open Homebrew Preservation · Red Book Audio Tracks.',
    bpm: 124,
    synthScale: [60, 63, 67, 70, 72, 75, 79],
    tracks: [
      { number: 1, title: 'Homebrew Launcher Theme', duration: '02:14', seconds: 134 },
      { number: 2, title: 'Wireframe Tunnel 60fps', duration: '03:45', seconds: 225 },
      { number: 3, title: 'Sprite Arena Boss', duration: '04:02', seconds: 242 },
    ],
  },
  {
    id: 'pd-psx-open-rally',
    title: 'Voxel Drift 32-Bit',
    artist: 'Libre Console Lab',
    year: '1999',
    label: 'PAL / NTSC Open Disc',
    catalogNo: 'LIB-3299',
    genre: 'PSX Racing · CC0',
    upc: '0 329901 44012 7',
    accentColor: '#EF4444',
    secondaryColor: '#F59E0B',
    bgStart: '#18181B',
    bgEnd: '#09090B',
    textColor: '#F8FAFC',
    artworkStyle: 'nocturne',
    discType: 'psx',
    caseFormat: 'jewel',
    defaultCaseFinish: 'clear',
    defaultTrayFinish: 'charcoal',
    defaultDiscFinish: 'obsidian',
    isPublicDomain: true,
    licenseLabel: 'CC0 Public Domain',
    linerNote:
      'Open-source retro arcade racer prototype showcasing Gouraud-shaded tracks, CRT scanline menus, and live synth-rock stage music.',
    credits: 'CC0 32-Bit Optical Game Edition.',
    bpm: 130,
    synthScale: [57, 60, 62, 64, 67, 69, 72],
    tracks: [
      { number: 1, title: 'Coastline Circuit', duration: '03:22', seconds: 202 },
      { number: 2, title: 'Alpine Hairpin', duration: '03:54', seconds: 234 },
      { number: 3, title: 'Replay Telemetry', duration: '02:41', seconds: 161 },
    ],
  },
  {
    id: 'pd-dvd-night-living-dead',
    title: 'Night of the Living Dead',
    artist: 'George A. Romero (1968)',
    year: '1968',
    label: 'Public Domain Cinema DVD',
    catalogNo: 'PDC-1968',
    genre: 'DVD Classic · Public Domain',
    upc: '0 196810 01968 0',
    accentColor: '#DC2626',
    secondaryColor: '#71717A',
    bgStart: '#141416',
    bgEnd: '#070709',
    textColor: '#F4F4F5',
    artworkStyle: 'nocturne',
    discType: 'dvd',
    caseFormat: 'dvd',
    defaultCaseFinish: 'clear',
    defaultTrayFinish: 'charcoal',
    defaultDiscFinish: 'prism',
    isPublicDomain: true,
    licenseLabel: 'Public Domain Cinema',
    archiveId: 'night_of_the_living_dead',
    sourceUrl: 'https://archive.org/details/night_of_the_living_dead',
    linerNote:
      'The landmark 1968 monochrome independent film preserved in the United States Public Domain, packaged in a classic tall DVD keep-case.',
    credits: 'Public Domain Feature Film · DVD-9 Restoration Edition.',
    bpm: 72,
    synthScale: [55, 58, 60, 62, 65, 67, 70],
    tracks: [
      { number: 1, title: 'Main Title (Monochrome)', duration: '03:10', seconds: 190 },
      { number: 2, title: 'Pennsylvania Farmhouse', duration: '04:30', seconds: 270 },
      { number: 3, title: 'Radio Broadcast Cue', duration: '03:45', seconds: 225 },
    ],
  },
  {
    id: 'pd-dvd-metropolis',
    title: 'Metropolis (1927)',
    artist: 'Fritz Lang · Silent Classic',
    year: '1927',
    label: 'UFA Public Domain DVD',
    catalogNo: 'UFA-1927',
    genre: 'DVD Silent Sci-Fi · PD',
    upc: '0 192701 10200 3',
    accentColor: '#D97706',
    secondaryColor: '#0EA5E9',
    bgStart: '#F2EDE2',
    bgEnd: '#D6CCB9',
    textColor: '#18181B',
    artworkStyle: 'architectural',
    discType: 'dvd',
    caseFormat: 'dvd',
    defaultCaseFinish: 'clear',
    defaultTrayFinish: 'charcoal',
    defaultDiscFinish: 'gold',
    isPublicDomain: true,
    licenseLabel: 'Public Domain (US Pre-1928)',
    archiveId: 'Metropolis1927',
    sourceUrl: 'https://archive.org/details/Metropolis1927',
    linerNote:
      'Monumental 1927 expressionist sci-fi masterpiece in the US Public Domain, accompanied by an electronic chamber score.',
    credits: 'Public Domain Silent Film Archive · Tall DVD Keep-Case.',
    bpm: 92,
    synthScale: [60, 62, 63, 67, 68, 71, 74],
    tracks: [
      { number: 1, title: 'New Tower of Babel', duration: '04:40', seconds: 280 },
      { number: 2, title: 'Machine Hall Shift', duration: '04:12', seconds: 252 },
      { number: 3, title: 'Cathedral Finale', duration: '05:05', seconds: 305 },
    ],
  },
  {
    id: 'pd-bluray-apollo-11',
    title: 'Apollo 11 · Lunar Archive',
    artist: 'NASA Historical Film Unit',
    year: '1969',
    label: 'NASA Public Domain · BD-50',
    catalogNo: 'APL-11HD',
    genre: 'Blu-ray Documentary · PD',
    upc: '0 196907 20110 8',
    accentColor: '#1D4ED8',
    secondaryColor: '#38BDF8',
    bgStart: '#E8F0FB',
    bgEnd: '#C8DBF5',
    textColor: '#0F172A',
    artworkStyle: 'architectural',
    discType: 'bluray',
    caseFormat: 'bluray',
    defaultCaseFinish: 'cobalt',
    defaultTrayFinish: 'clear',
    defaultDiscFinish: 'prism',
    isPublicDomain: true,
    licenseLabel: 'Public Domain (NASA)',
    archiveId: 'Apollo11Moonwalk',
    sourceUrl: 'https://archive.org/details/Apollo11',
    linerNote:
      '70mm mission reels and lunar surface EVA footage scanned in 4K and pressed to a cobalt-blue Blu-ray collector case.',
    credits: 'NASA Public Domain Motion Picture Archive · 405nm BD-50.',
    bpm: 78,
    synthScale: [60, 64, 67, 69, 72, 74, 79],
    tracks: [
      { number: 1, title: 'Saturn V Liftoff', duration: '03:56', seconds: 236 },
      { number: 2, title: 'Tranquility Base Descent', duration: '04:48', seconds: 288 },
      { number: 3, title: 'Lunar Horizon Panorama', duration: '05:14', seconds: 314 },
    ],
  },
  {
    id: 'pd-bluray-james-webb',
    title: 'Cosmic Cliffs & Deep Field',
    artist: 'Space Telescope Science Archive',
    year: '2024',
    label: 'Open Space Media · BD',
    catalogNo: 'JWST-405',
    genre: 'Blu-ray Ultra HD · CC0',
    upc: '0 202404 05900 1',
    accentColor: '#0284C7',
    secondaryColor: '#F59E0B',
    bgStart: '#0E1424',
    bgEnd: '#060811',
    textColor: '#F8FAFC',
    artworkStyle: 'nocturne',
    discType: 'bluray',
    caseFormat: 'bluray',
    defaultCaseFinish: 'cobalt',
    defaultTrayFinish: 'clear',
    defaultDiscFinish: 'prism',
    isPublicDomain: true,
    licenseLabel: 'Public Domain (STScI / NASA)',
    linerNote:
      'Infrared deep-sky mosaics rendered onto a 405nm sapphire-coated Blu-ray disc with ambient spectral soundscapes.',
    credits: 'NASA / ESA / CSA Public Domain Imagery · Blu-ray Keep-Case.',
    bpm: 74,
    synthScale: [58, 62, 65, 69, 72, 74, 79],
    tracks: [
      { number: 1, title: 'Carina Nebula Sweep', duration: '04:30', seconds: 270 },
      { number: 2, title: 'Stephan’s Quintet', duration: '04:05', seconds: 245 },
      { number: 3, title: 'First Deep Field', duration: '05:18', seconds: 318 },
    ],
  },
];

interface ArchiveDoc {
  identifier?: string;
  title?: string | string[];
  creator?: string | string[];
  year?: string | number;
  mediatype?: string;
  licenseurl?: string;
  description?: string | string[];
}

function pickStr(val: string | string[] | number | undefined, fallback: string): string {
  if (Array.isArray(val)) return String(val[0] || fallback);
  if (val !== undefined && val !== null && String(val).trim()) return String(val);
  return fallback;
}

function formatDuration(sec: number): string {
  const safe = Math.max(30, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function licenseFromUrl(url?: string): string {
  if (!url) return 'Public Domain';
  const low = url.toLowerCase();
  if (low.includes('zero') || low.includes('cc0')) return 'CC0 1.0 Public Domain';
  if (low.includes('publicdomain')) return 'Public Domain';
  if (low.includes('by-sa')) return 'CC BY-SA';
  if (low.includes('by')) return 'CC BY';
  return 'Open Archive';
}

export async function searchInternetArchivePublicCds(
  query: string,
  category: PublicArchiveCategory
): Promise<AlbumPreset[]> {
  const cleanQ = query.trim();
  if (!cleanQ) return [];

  const mediaFilter =
    category === 'dvd' || category === 'bluray'
      ? 'mediatype:(movies OR audio)'
      : category === 'psx'
      ? 'mediatype:(software OR audio)'
      : 'mediatype:audio';

  const searchExpr = `(${cleanQ}) AND ${mediaFilter} AND (licenseurl:*publicdomain* OR licenseurl:*zero* OR licenseurl:*creativecommons*)`;
  const params = new URLSearchParams({
    q: searchExpr,
    'fl[]': 'identifier,title,creator,year,mediatype,licenseurl,description',
    rows: '12',
    page: '1',
    output: 'json',
  });

  // Ensure multiple fl fields are passed cleanly
  const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(
    searchExpr
  )}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=mediatype&fl[]=licenseurl&fl[]=description&rows=12&page=1&output=json`;
  void params;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Archive lookup returned ${res.status}`);
  }
  const json = (await res.json()) as { response?: { docs?: ArchiveDoc[] } };
  const docs = json.response?.docs ?? [];

  const palettes: Array<{
    style: AlbumPreset['artworkStyle'];
    accent: string;
    secondary: string;
    bgStart: string;
    bgEnd: string;
    text: string;
  }> = [
    {
      style: 'prismatic',
      accent: '#E15A3B',
      secondary: '#3A7CA5',
      bgStart: '#F6EDE4',
      bgEnd: '#D9C4B1',
      text: '#191716',
    },
    {
      style: 'architectural',
      accent: '#1E40AF',
      secondary: '#0EA5E9',
      bgStart: '#F4F6F9',
      bgEnd: '#DCE2EC',
      text: '#0F172A',
    },
    {
      style: 'nocturne',
      accent: '#F59E0B',
      secondary: '#06B6D4',
      bgStart: '#111625',
      bgEnd: '#090B12',
      text: '#F8FAFC',
    },
    {
      style: 'analog',
      accent: '#9A3412',
      secondary: '#65A30D',
      bgStart: '#EAE6DF',
      bgEnd: '#D5CEC2',
      text: '#1C1917',
    },
  ];

  return docs
    .filter((d) => Boolean(d.identifier))
    .map((doc, idx): AlbumPreset => {
      const id = doc.identifier!;
      const pal = palettes[idx % palettes.length];
      const title = pickStr(doc.title, id).slice(0, 48);
      const artist = pickStr(doc.creator, 'Internet Archive').slice(0, 42);
      const year = pickStr(doc.year, 'Archive');
      const desc = pickStr(
        doc.description,
        'Open-license cultural recording retrieved from the Internet Archive public catalog.'
      )
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 180);

      let discType: CdDiscType = 'standard';
      let caseFormat: CaseFormat = 'jewel';
      if (category === 'psx') {
        discType = 'psx';
        caseFormat = 'jewel';
      } else if (category === 'dvd') {
        discType = 'dvd';
        caseFormat = 'dvd';
      } else if (category === 'bluray') {
        discType = 'bluray';
        caseFormat = 'bluray';
      }

      return {
        id: `ia-${id}`,
        title,
        artist,
        year,
        label: 'Internet Archive',
        catalogNo: `IA-${String(idx + 1).padStart(3, '0')}`,
        genre: licenseFromUrl(doc.licenseurl),
        upc: '0 746400 00001 9',
        accentColor: pal.accent,
        secondaryColor: pal.secondary,
        bgStart: pal.bgStart,
        bgEnd: pal.bgEnd,
        textColor: pal.text,
        artworkStyle: pal.style,
        discType,
        caseFormat,
        defaultCaseFinish: caseFormat === 'bluray' ? 'cobalt' : 'clear',
        defaultTrayFinish: caseFormat === 'bluray' ? 'clear' : 'charcoal',
        defaultDiscFinish: discType === 'psx' ? 'obsidian' : discType === 'dvd' || discType === 'bluray' ? 'prism' : 'silver',
        isPublicDomain: true,
        licenseLabel: licenseFromUrl(doc.licenseurl),
        archiveId: id,
        sourceUrl: `https://archive.org/details/${encodeURIComponent(id)}`,
        linerNote: desc || 'Open-license release from Internet Archive.',
        credits: `Source: archive.org/details/${id}`,
        bpm: 88,
        synthScale: [60, 64, 67, 71, 72, 74, 79],
        tracks: [
          { number: 1, title: `${title.slice(0, 26)} (Part I)`, duration: '03:30', seconds: 210 },
          { number: 2, title: 'Archive Transfer II', duration: '04:05', seconds: 245 },
        ],
      };
    });
}

export async function hydrateArchiveTracks(album: AlbumPreset): Promise<AlbumPreset> {
  if (!album.archiveId) return album;
  try {
    const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(album.archiveId)}`);
    if (!res.ok) return album;
    const data = (await res.json()) as {
      files?: Array<{
        name?: string;
        format?: string;
        title?: string;
        length?: string | number;
      }>;
    };
    const mp3s = (data.files ?? [])
      .filter((f) => f.name && /\.mp3$/i.test(f.name) && !f.name.includes('_64kb'))
      .slice(0, 8);

    if (mp3s.length === 0) return album;

    const tracks: AlbumTrack[] = mp3s.map((f, idx) => {
      const lenNum =
        typeof f.length === 'number'
          ? f.length
          : typeof f.length === 'string'
          ? parseFloat(f.length) || 210
          : 210;
      const cleanName = (f.title || f.name || `Track ${idx + 1}`)
        .replace(/\.mp3$/i, '')
        .replace(/[_-]+/g, ' ')
        .slice(0, 38);
      return {
        number: idx + 1,
        title: cleanName,
        duration: formatDuration(lenNum),
        seconds: Math.round(lenNum),
        streamUrl: `https://archive.org/download/${encodeURIComponent(album.archiveId!)}/${encodeURIComponent(
          f.name!
        )}`,
      };
    });

    return {
      ...album,
      audioFileUrl: tracks[0]?.streamUrl ?? album.audioFileUrl,
      tracks,
    };
  } catch {
    return album;
  }
}
