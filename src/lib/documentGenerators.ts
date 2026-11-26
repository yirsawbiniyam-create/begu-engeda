import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import { FULL_DOCUMENT_SECTIONS, SYSTEM_DOC_META, SYSTEM_IMAGES } from './systemDocsContent';
import { isSafeImageSrc } from './utils';

// ============================================================================
// 1. Flag & Image Asset Loaders (Canvas PNG for Vector-Sharp Flags)
// ============================================================================

let cachedEthiopiaFlag: string | null = null;
let cachedBeguFlag: string | null = null;

export function getEthiopiaFlagDataUrl(): string {
  if (cachedEthiopiaFlag) return cachedEthiopiaFlag;
  if (typeof document === 'undefined') return '';
  const w = 360;
  const h = 216;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Three horizontal stripes: Green, Yellow, Red
  ctx.fillStyle = '#078930';
  ctx.fillRect(0, 0, w, h / 3);
  ctx.fillStyle = '#FCDD09';
  ctx.fillRect(0, h / 3, w, h / 3);
  ctx.fillStyle = '#DA121A';
  ctx.fillRect(0, (2 * h) / 3, w, h / 3);

  // Centered blue emblem disc
  const cx = w / 2;
  const cy = h / 2;
  const r = h * 0.28;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0F47AF';
  ctx.fill();

  // Golden rays between pentagram points
  ctx.strokeStyle = '#FCDD09';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / 5 + Math.PI / 5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * (r * 0.34), cy + Math.sin(angle) * (r * 0.34));
    ctx.lineTo(cx + Math.cos(angle) * (r * 0.82), cy + Math.sin(angle) * (r * 0.82));
    ctx.stroke();
  }

  // Golden pentagram outline
  ctx.strokeStyle = '#FCDD09';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  const starOrder = [0, 2, 4, 1, 3, 0];
  starOrder.forEach((ptIdx, idx) => {
    const angle = -Math.PI / 2 + (ptIdx * 2 * Math.PI) / 5;
    const px = cx + Math.cos(angle) * (r * 0.78);
    const py = cy + Math.sin(angle) * (r * 0.78);
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();

  cachedEthiopiaFlag = canvas.toDataURL('image/png');
  return cachedEthiopiaFlag;
}

export function getBeguFlagDataUrl(): string {
  if (cachedBeguFlag) return cachedBeguFlag;
  if (typeof document === 'undefined') return '';
  const w = 360;
  const h = 216;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Benishangul-Gumuz Regional Flag: Black top, Yellow middle, Green bottom, Red hoist triangle
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, w, h / 3);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, h / 3, w, h / 3);
  ctx.fillStyle = '#15803D';
  ctx.fillRect(0, (2 * h) / 3, w, h / 3);

  // Red triangle at hoist
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.44, h / 2);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = '#DC2626';
  ctx.fill();

  cachedBeguFlag = canvas.toDataURL('image/png');
  return cachedBeguFlag;
}

async function fetchAsDataUrl(src: string): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' } | null> {
  try {
    if (src.startsWith('data:image/')) {
      const format = src.includes('image/png') ? 'PNG' : 'JPEG';
      if (src.includes('image/webp')) {
        // Convert WebP dataURL to PNG via canvas for full PPTX/PDF compatibility
        return await convertSrcViaCanvas(src);
      }
      return { dataUrl: src, format };
    }
    const resp = await fetch(src);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    if (blob.type.includes('webp') || blob.type.includes('svg')) {
      const objUrl = URL.createObjectURL(blob);
      const converted = await convertSrcViaCanvas(objUrl);
      URL.revokeObjectURL(objUrl);
      return converted;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const format = dataUrl.includes('image/png') ? 'PNG' : 'JPEG';
    return { dataUrl, format };
  } catch {
    return null;
  }
}

async function convertSrcViaCanvas(src: string): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 512;
      canvas.height = img.naturalHeight || 512;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0);
      resolve({ dataUrl: canvas.toDataURL('image/png'), format: 'PNG' });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadDocumentVisualAssets(customLogoUrl?: string | null) {
  const safeCustomLogo = isSafeImageSrc(customLogoUrl) ? customLogoUrl! : null;
  const [logo, commandCenter, hotelCheckin, mobileAlert, coverBg] = await Promise.all([
    fetchAsDataUrl(safeCustomLogo || SYSTEM_IMAGES.emblemFallback),
    fetchAsDataUrl(SYSTEM_IMAGES.commandCenter),
    fetchAsDataUrl(SYSTEM_IMAGES.hotelCheckin),
    fetchAsDataUrl(SYSTEM_IMAGES.mobileAlert),
    fetchAsDataUrl(SYSTEM_IMAGES.coverBg),
  ]);

  return {
    ethFlag: getEthiopiaFlagDataUrl(),
    beguFlag: getBeguFlagDataUrl(),
    logo: logo?.dataUrl || '',
    logoFormat: logo?.format || ('JPEG' as const),
    commandCenter: commandCenter?.dataUrl || '',
    hotelCheckin: hotelCheckin?.dataUrl || '',
    mobileAlert: mobileAlert?.dataUrl || '',
    coverBg: coverBg?.dataUrl || '',
  };
}

// ============================================================================
// 2. Native PowerPoint (.pptx) Generator with OOXML Animations & Varied Layouts
// ============================================================================

const SLIDE_TRANSITIONS = [
  '<p:transition spd="med" advClick="1"><p:fade/></p:transition>',
  '<p:transition spd="med" advClick="1"><p:wipe dir="r"/></p:transition>',
  '<p:transition spd="med" advClick="1"><p:push dir="u"/></p:transition>',
  '<p:transition spd="med" advClick="1"><p:cover dir="l"/></p:transition>',
  '<p:transition spd="med" advClick="1"><p:split orient="vert" dir="out"/></p:transition>',
];

function buildSlideTimingXml(shapeIds: string[]): string {
  // Keep background & header bar immediately visible, and stagger entrance animations on content shapes
  const animatedIds = shapeIds.slice(4, 16);
  if (animatedIds.length === 0) return '';

  let nextId = 3;
  const animNodes = animatedIds
    .map((spid, index) => {
      const parId = nextId++;
      const cTnId = nextId++;
      const setParId = nextId++;
      const animParId = nextId++;
      const delayMs = index * 120;
      const useWipe = index % 2 === 1;
      const presetId = useWipe ? '22' : '10'; // 22 = Wipe, 10 = Fade
      const filterAttr = useWipe ? 'wipe(right)' : 'fade';

      return `<p:par><p:cTn id="${parId}" fill="hold"><p:stCondLst><p:cond delay="${delayMs}"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="${cTnId}" presetID="${presetId}" presetClass="entr" presetSubtype="0" fill="hold" nodeType="withEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="${setParId}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set><p:animEffect transition="in" filter="${filterAttr}"><p:cBhvr><p:cTn id="${animParId}" dur="420"/><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par></p:childTnLst></p:par>`;
    })
    .join('');

  return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="${nextId++}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${animNodes}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
}

async function injectPptxAnimations(rawBlob: Blob): Promise<Blob> {
  const zip = await JSZip.loadAsync(rawBlob);
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/\d+/)?.[0] || '0', 10);
      const numB = parseInt(b.match(/\d+/)?.[0] || '0', 10);
      return numA - numB;
    });

  for (let i = 0; i < slideFiles.length; i++) {
    const fileName = slideFiles[i];
    let xml = await zip.file(fileName)!.async('string');

    // Collect actual shape/picture IDs from <p:cNvPr id="..."/> inside <p:spTree> (skipping id="1" root group)
    const idMatches = Array.from(xml.matchAll(/<p:cNvPr\s+id="(\d+)"/g))
      .map((m) => m[1])
      .filter((id) => id !== '1');
    const uniqueIds = Array.from(new Set(idMatches));

    // Skip inserting heavy timing on slides if already present, inject transition + entrance animations cleanly before </p:sld>
    const transitionXml = SLIDE_TRANSITIONS[i % SLIDE_TRANSITIONS.length];
    const timingXml = buildSlideTimingXml(uniqueIds);

    if (xml.includes('</p:sld>') && !xml.includes('<p:timing>')) {
      xml = xml.replace('</p:sld>', `${transitionXml}${timingXml}</p:sld>`);
      zip.file(fileName, xml);
    }
  }

  return await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
}

function addSlideHeaderBar(
  slide: PptxGenJS.Slide,
  assets: Awaited<ReturnType<typeof loadDocumentVisualAssets>>,
  options: {
    slideNum: string;
    titleAm: string;
    subtitleEn: string;
    darkTheme?: boolean;
    accentHex?: string;
  }
) {
  const dark = Boolean(options.darkTheme);
  const accent = options.accentHex || 'D97706';

  // Top tricolor Ethiopian / Benishangul accent strip
  slide.addShape('rect', { x: 0, y: 0, w: 4.44, h: 0.08, fill: { color: '078930' } });
  slide.addShape('rect', { x: 4.44, y: 0, w: 4.45, h: 0.08, fill: { color: 'FACC15' } });
  slide.addShape('rect', { x: 8.89, y: 0, w: 4.443, h: 0.08, fill: { color: 'DC2626' } });

  // Section badge
  slide.addShape('roundRect', {
    x: 0.55,
    y: 0.3,
    w: 0.72,
    h: 0.54,
    fill: { color: accent },
    rectRadius: 0.12,
  });
  slide.addText(options.slideNum, {
    x: 0.55,
    y: 0.3,
    w: 0.72,
    h: 0.54,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 16,
    bold: true,
    color: dark ? '0F172A' : 'FFFFFF',
    align: 'center',
    valign: 'middle',
  });

  // Slide Title & English Subtitle
  slide.addText(options.titleAm, {
    x: 1.4,
    y: 0.25,
    w: 8.8,
    h: 0.38,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 22,
    bold: true,
    color: dark ? 'FBBF24' : '0F172A',
  });
  slide.addText(options.subtitleEn.toUpperCase(), {
    x: 1.4,
    y: 0.64,
    w: 8.8,
    h: 0.24,
    fontFace: 'Arial',
    fontSize: 10,
    bold: true,
    color: dark ? '94A3B8' : '64748B',
    charSpacing: 1.5,
  });

  // Top-right official crest + flags strip
  if (assets.ethFlag) {
    slide.addImage({ data: assets.ethFlag, x: 10.65, y: 0.3, w: 0.65, h: 0.4 });
  }
  if (assets.beguFlag) {
    slide.addImage({ data: assets.beguFlag, x: 11.4, y: 0.3, w: 0.65, h: 0.4 });
  }
  if (assets.logo) {
    slide.addImage({ data: assets.logo, x: 12.18, y: 0.22, w: 0.58, h: 0.58 });
  }

  // Divider line
  slide.addShape('line', {
    x: 0.55,
    y: 1.0,
    w: 12.23,
    h: 0,
    line: { color: dark ? '1E293B' : 'E2E8F0', width: 1.2 },
  });

  // Subtle footer
  slide.addText(
    `${SYSTEM_DOC_META.organizationAm} • ቤጉ እንግዳ | Begu Engeda`,
    {
      x: 0.55,
      y: 7.05,
      w: 9.5,
      h: 0.28,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 9,
      color: dark ? '64748B' : '64748B',
    }
  );
  slide.addText(options.slideNum, {
    x: 12.1,
    y: 7.05,
    w: 0.68,
    h: 0.28,
    fontFace: 'Arial',
    fontSize: 9,
    bold: true,
    align: 'right',
    color: dark ? '94A3B8' : '475569',
  });
}

export async function generateSystemPptx(customLogoUrl?: string | null): Promise<void> {
  const assets = await loadDocumentVisualAssets(customLogoUrl);
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
  pptx.author = SYSTEM_DOC_META.organizationEn;
  pptx.company = SYSTEM_DOC_META.organizationAm;
  pptx.title = SYSTEM_DOC_META.titleAm;
  pptx.subject = 'Begu Engeda Guest Monitoring System Official Presentation';

  // --------------------------------------------------------------------------
  // SLIDE 1: EXECUTIVE COVER SLIDE (Full-bleed Dark Gold Geometric + Flags + Logo)
  // --------------------------------------------------------------------------
  const s1 = pptx.addSlide();
  s1.background = { color: '070D1F' };
  if (assets.coverBg) {
    s1.addImage({ data: assets.coverBg, x: 0, y: 0, w: 13.333, h: 7.5 });
  }
  // Top tricolor bar
  s1.addShape('rect', { x: 0, y: 0, w: 4.44, h: 0.1, fill: { color: '078930' } });
  s1.addShape('rect', { x: 4.44, y: 0, w: 4.45, h: 0.1, fill: { color: 'FCDD09' } });
  s1.addShape('rect', { x: 8.89, y: 0, w: 4.443, h: 0.1, fill: { color: 'DA121A' } });

  // Ethiopian Flag (top-left) & Benishangul-Gumuz Flag (top-right)
  if (assets.ethFlag) {
    s1.addShape('roundRect', { x: 0.6, y: 0.38, w: 1.54, h: 0.96, fill: { color: '0F172A' }, line: { color: 'FBBF24', width: 1.5 }, rectRadius: 0.08 });
    s1.addImage({ data: assets.ethFlag, x: 0.67, y: 0.44, w: 1.4, h: 0.84 });
    s1.addText('ኢትዮጵያ / ETHIOPIA', { x: 0.6, y: 1.38, w: 1.54, h: 0.22, fontFace: 'Noto Sans Ethiopic', fontSize: 8.5, bold: true, color: 'CBD5E1', align: 'center' });
  }
  if (assets.beguFlag) {
    s1.addShape('roundRect', { x: 11.19, y: 0.38, w: 1.54, h: 0.96, fill: { color: '0F172A' }, line: { color: 'FBBF24', width: 1.5 }, rectRadius: 0.08 });
    s1.addImage({ data: assets.beguFlag, x: 11.26, y: 0.44, w: 1.4, h: 0.84 });
    s1.addText('ቤኒሻንጉል ጉሙዝ', { x: 11.19, y: 1.38, w: 1.54, h: 0.22, fontFace: 'Noto Sans Ethiopic', fontSize: 8.5, bold: true, color: 'CBD5E1', align: 'center' });
  }

  // Official Police Logo Emblem Centerpiece
  s1.addShape('roundRect', {
    x: 5.82,
    y: 0.55,
    w: 1.7,
    h: 1.7,
    fill: { color: '0B132B' },
    line: { color: 'FBBF24', width: 2.5 },
    rectRadius: 0.22,
  });
  if (assets.logo) {
    s1.addImage({ data: assets.logo, x: 5.95, y: 0.68, w: 1.44, h: 1.44 });
  }

  s1.addText(SYSTEM_DOC_META.organizationAm, {
    x: 0.8,
    y: 2.48,
    w: 11.73,
    h: 0.55,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 28,
    bold: true,
    color: 'FDE68A',
    align: 'center',
  });
  s1.addText(SYSTEM_DOC_META.organizationEn.toUpperCase(), {
    x: 1.2,
    y: 3.04,
    w: 10.93,
    h: 0.3,
    fontFace: 'Arial',
    fontSize: 12,
    bold: true,
    color: 'F59E0B',
    align: 'center',
    charSpacing: 2.5,
  });

  // Main System Title Card
  s1.addShape('roundRect', {
    x: 1.3,
    y: 3.55,
    w: 10.73,
    h: 1.75,
    fill: { color: '0F172A', transparency: 14 },
    line: { color: 'D97706', width: 1.6 },
    rectRadius: 0.18,
  });
  s1.addText('ቤጉ እንግዳ | BEGU ENGEDA', {
    x: 1.5,
    y: 3.72,
    w: 10.33,
    h: 0.55,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 30,
    bold: true,
    color: 'FFFFFF',
    align: 'center',
  });
  s1.addText('ዲጂታል የሆቴሎችና የእንግዶች መቆጣጠሪያ ሲስተም — አጠቃላይ ሰነድና ማብራሪያ', {
    x: 1.5,
    y: 4.32,
    w: 10.33,
    h: 0.45,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 16,
    bold: true,
    color: 'FCD34D',
    align: 'center',
  });
  s1.addText('Digital Hotel Guest Monitoring, Real-Time Police Alert & Jurisdiction Routing Platform', {
    x: 1.5,
    y: 4.82,
    w: 10.33,
    h: 0.32,
    fontFace: 'Arial',
    fontSize: 11,
    color: 'CBD5E1',
    align: 'center',
  });

  // Motto Pill & Footer Credit
  s1.addShape('roundRect', {
    x: 3.3,
    y: 5.6,
    w: 6.73,
    h: 0.56,
    fill: { color: 'B45309', transparency: 20 },
    line: { color: 'FBBF24', width: 1.2 },
    rectRadius: 0.25,
  });
  s1.addText(SYSTEM_DOC_META.mottoAm, {
    x: 3.3,
    y: 5.6,
    w: 6.73,
    h: 0.56,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 14,
    bold: true,
    color: 'FEF3C7',
    align: 'center',
    valign: 'middle',
  });
  s1.addText(`${SYSTEM_DOC_META.centerAm} • ${SYSTEM_DOC_META.version}`, {
    x: 1.2,
    y: 6.55,
    w: 10.93,
    h: 0.35,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 11,
    bold: true,
    color: '94A3B8',
    align: 'center',
  });

  // --------------------------------------------------------------------------
  // SLIDE 2: መግቢያ (Introduction — Light Alabaster Split Layout + Command Center Photo)
  // --------------------------------------------------------------------------
  const s2 = pptx.addSlide();
  s2.background = { color: 'F8FAFC' };
  addSlideHeaderBar(s2, assets, {
    slideNum: '01',
    titleAm: 'ርዕስ እና መግቢያ',
    subtitleEn: 'Title & Executive Introduction',
    darkTheme: false,
    accentHex: '0F172A',
  });

  s2.addShape('roundRect', {
    x: 0.55,
    y: 1.25,
    w: 6.35,
    h: 5.45,
    fill: { color: 'FFFFFF' },
    line: { color: 'CBD5E1', width: 1 },
    rectRadius: 0.16,
  });
  s2.addShape('rect', { x: 0.55, y: 1.25, w: 0.14, h: 5.45, fill: { color: 'D97706' } });

  s2.addText('«ቤጉ እንግዳ | Begu Engeda»', {
    x: 0.9,
    y: 1.45,
    w: 5.75,
    h: 0.45,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 20,
    bold: true,
    color: 'B45309',
  });
  s2.addText(
    'በቤኒሻንጉል ጉሙዝ ክልል ውስጥ የቱሪዝም፣ የንግድና የኢንቨስትመንት እንቅስቃሴዎች እየሰፉ በመምጣታቸው በሆቴሎች፣ በፔንሲዮኖችና በአልጋ ቤቶች የሚያርፉ እንግዶችን መረጃ በዘመናዊ ቴክኖሎጂ መቆጣጠር ወሳኝ ሆኗል።\n\nይህ ሲስተም በክልሉ ፖሊስ ኮሚሽን የቴክኖሎጂ ማስፋፊያና መረጃ ማዕከል የተገነባ ሲሆን፣ በማንኛውም ስልክና ኮምፒውተር ላይ በፍጥነት በመስራት በሆቴሎችና በየደረጃው ባለው የፖሊስ መዋቅር መካከል ቀጥተኛና አስተማማኝ የመረጃ ድልድይ ይፈጥራል።',
    {
      x: 0.9,
      y: 2.02,
      w: 5.75,
      h: 4.4,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 13.5,
      color: '1E293B',
      valign: 'top',
      lineSpacingMultiple: 1.25,
    }
  );

  // Command center photo frame on right
  s2.addShape('roundRect', {
    x: 7.15,
    y: 1.25,
    w: 5.63,
    h: 3.7,
    fill: { color: '0F172A' },
    line: { color: 'D97706', width: 2 },
    rectRadius: 0.16,
  });
  if (assets.commandCenter) {
    s2.addImage({ data: assets.commandCenter, x: 7.25, y: 1.35, w: 5.43, h: 3.5 });
  }
  s2.addShape('roundRect', {
    x: 7.15,
    y: 5.12,
    w: 5.63,
    h: 1.58,
    fill: { color: '0F172A' },
    rectRadius: 0.16,
  });
  s2.addText('ፈጣን ቁጥጥር • 24/7 የቀጥታ ክትትል', {
    x: 7.35,
    y: 5.28,
    w: 5.23,
    h: 0.35,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 14,
    bold: true,
    color: 'FBBF24',
  });
  s2.addText('ከሪሴፕሽን ዴስክ እስከ ክልል ፖሊስ ኮሚሽን ዋና ማዕከል በሰከንዶች ውስጥ የሚደርስ ዲጂታል የእንግዶች መረጃ ስርዓት።', {
    x: 7.35,
    y: 5.68,
    w: 5.23,
    h: 0.85,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 11.5,
    color: 'E2E8F0',
    lineSpacingMultiple: 1.2,
  });

  // --------------------------------------------------------------------------
  // SLIDE 3: ስያሜ እና መነሻ ሁኔታ (Deep Navy Theme + Dual Glass Panels)
  // --------------------------------------------------------------------------
  const s3 = pptx.addSlide();
  s3.background = { color: '0B132B' };
  addSlideHeaderBar(s3, assets, {
    slideNum: '02',
    titleAm: 'ስያሜ እና መነሻ ሁኔታ',
    subtitleEn: 'System Naming & Baseline Context',
    darkTheme: true,
    accentHex: 'F59E0B',
  });

  // Left card: Naming
  s3.addShape('roundRect', {
    x: 0.55,
    y: 1.28,
    w: 5.95,
    h: 5.4,
    fill: { color: '132043' },
    line: { color: 'F59E0B', width: 1.5 },
    rectRadius: 0.18,
  });
  s3.addText('የሲስተሙ ስያሜ ትርጉም', {
    x: 0.85,
    y: 1.5,
    w: 5.35,
    h: 0.42,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 18,
    bold: true,
    color: 'FBBF24',
  });
  s3.addText(
    '• «ቤጉ» (ቤኒሻንጉል ጉሙዝ)፦ ሲስተሙ የክልሉ ፖሊስ ኮሚሽን ይፋዊ ዲጂታል መገለጫና የክልሉ የቴክኖሎጂ ባለቤትነት ውጤት መሆኑን ያሳያል።\n\n• «እንግዳ»፦ ወደ ክልሉ የሚመጡ እንግዶችን በክብር መቀበልን፣ የአገልግሎት ጥራትንና ደህንነታቸውን በኃላፊነት መጠበቅን ይወክላል።\n\n• መሪ ቃል፦ «በጀግንነት መጠበቅ ፤ በሰብዓዊነት ማገልገል»።',
    {
      x: 0.85,
      y: 2.08,
      w: 5.35,
      h: 4.3,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 13.5,
      color: 'F1F5F9',
      lineSpacingMultiple: 1.25,
    }
  );

  // Right card: Baseline
  s3.addShape('roundRect', {
    x: 6.83,
    y: 1.28,
    w: 5.95,
    h: 5.4,
    fill: { color: '111827' },
    line: { color: '10B981', width: 1.5 },
    rectRadius: 0.18,
  });
  s3.addText('መነሻ ሁኔታ (Baseline Context)', {
    x: 7.13,
    y: 1.5,
    w: 5.35,
    h: 0.42,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 18,
    bold: true,
    color: '34D399',
  });
  s3.addText(
    '• ከሲስተሙ በፊት ሁሉም ሆቴሎችና አልጋ ቤቶች የእንግዶችን መረጃ በወረቀት ደብተር (መዝገብ) ላይ በእጅ ይመዘግቡ ነበር።\n\n• የፖሊስ አባላት ሪፖርት ለማግኘት በየሆቴሉ በአካል መዞር ወይም በስልክ መጠየቅ ግድ ይላቸው ነበር።\n\n• በአሶሳ፣ በባምባሲ፣ በግልገል በለስ፣ በከማሽ፣ በመተከልና በማዖና ኮሞ ያሉ መረጃዎች በአንድ ማዕከል ተሰብስበው አይታዩም ነበር።',
    {
      x: 7.13,
      y: 2.08,
      w: 5.35,
      h: 4.3,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 13.5,
      color: 'E2E8F0',
      lineSpacingMultiple: 1.25,
    }
  );

  // --------------------------------------------------------------------------
  // SLIDE 4: አላማ እና ግብ (Clean White Canvas + 4 Color-Coded Pillar Cards)
  // --------------------------------------------------------------------------
  const s4 = pptx.addSlide();
  s4.background = { color: 'FFFFFF' };
  addSlideHeaderBar(s4, assets, {
    slideNum: '03',
    titleAm: 'የሲስተሙ አላማ እና ስትራቴጂካዊ ግብ',
    subtitleEn: 'Objectives & Strategic Goals',
    darkTheme: false,
    accentHex: 'D97706',
  });

  const goalCards = [
    {
      title: '1. ሙሉ ዲጂታል ሽግግር (አላማ)',
      body: 'በወረቀት መዝገብ ላይ የተመሰረተውን የሆቴል እንግዶች ምዝገባ ወደ ዘመናዊና ደህንነቱ የተጠበቀ ዲጂታል ሥርዓት መቀየር።',
      color: '1D4ED8',
      bg: 'EFF6FF',
    },
    {
      title: '2. ቅጽበታዊ ማሳወቂያ (<3 ሰከንድ ግብ)',
      body: 'ሪሴፕሽኑ እንግዳ ሲመዘግብ በ3 ሰከንድ ውስጥ በተመሳሳይ አድራሻ ውስጥ ለሚገኘው የፖሊስ ጣቢያ በቀጥታ እንዲደርስ ማድረግ።',
      color: '047857',
      bg: 'ECFDF5',
    },
    {
      title: '3. የተፈላጊዎች ፈጣን ማጣሪያ',
      body: 'በሕግ የሚፈለጉ ተጠርጣሪዎች ማረፊያ ቤት ሲገቡ በራስ-ሰር ከተፈላጊ ዝርዝር ጋር በማመሳከር ቀይ ማስጠንቀቂያ መላክ።',
      color: 'B91C1C',
      bg: 'FEF2F2',
    },
    {
      title: '4. በየቀኑ የተሰበሰበ ትንተና',
      body: 'የእንግዶችን ዕለታዊ ፍሰት በሰንጠረዥና በግራፍ በመሰብሰብ ከቀበሌ እስከ ክልል ድረስ ለውሳኔ አሰጣጥ የተጣራ መረጃ ማቅረብ።',
      color: 'B45309',
      bg: 'FFFBEB',
    },
  ];

  goalCards.forEach((card, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.55 + col * 6.22;
    const y = 1.25 + row * 2.78;
    s4.addShape('roundRect', {
      x,
      y,
      w: 5.95,
      h: 2.52,
      fill: { color: card.bg },
      line: { color: card.color, width: 1.5 },
      rectRadius: 0.16,
    });
    s4.addShape('rect', { x, y, w: 0.14, h: 2.52, fill: { color: card.color } });
    s4.addText(card.title, {
      x: x + 0.3,
      y: y + 0.22,
      w: 5.4,
      h: 0.42,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 16,
      bold: true,
      color: card.color,
    });
    s4.addText(card.body, {
      x: x + 0.3,
      y: y + 0.78,
      w: 5.4,
      h: 1.5,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 13.5,
      color: '1E293B',
      lineSpacingMultiple: 1.25,
    });
  });

  // --------------------------------------------------------------------------
  // SLIDE 5: የነበሩ ችግሮች vs የሚፈታው ችግር (Contrast Comparison Cards)
  // --------------------------------------------------------------------------
  const s5 = pptx.addSlide();
  s5.background = { color: 'F1F5F9' };
  addSlideHeaderBar(s5, assets, {
    slideNum: '04',
    titleAm: 'የነበሩ ችግሮች እና ሲስተሙ የሚያመጣው መፍትሔ',
    subtitleEn: 'Legacy Challenges vs Begu Engeda Solutions',
    darkTheme: false,
    accentHex: 'DC2626',
  });

  // Left: Problems
  s5.addShape('roundRect', {
    x: 0.55,
    y: 1.25,
    w: 5.98,
    h: 5.45,
    fill: { color: 'FEF2F2' },
    line: { color: 'EF4444', width: 1.5 },
    rectRadius: 0.18,
  });
  s5.addShape('roundRect', { x: 0.8, y: 1.45, w: 5.48, h: 0.5, fill: { color: 'DC2626' }, rectRadius: 0.1 });
  s5.addText('የነበሩ ችግሮች (Before)', {
    x: 0.8,
    y: 1.45,
    w: 5.48,
    h: 0.5,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 15,
    bold: true,
    color: 'FFFFFF',
    align: 'center',
    valign: 'middle',
  });
  s5.addText(
    '✕ ሪፖርቶች በአካል እስኪሰበሰቡ ቀናት መውሰዱና መዘግየቱ\n\n✕ በእጅ የተጻፈ ጽሑፍ አለመነበብና የመታወቂያ ፎቶ አለመኖሩ\n\n✕ የሚፈለጉ ተጠርጣሪዎች ሲገቡ ወዲያውኑ አለመታወቁ\n\n✕ የወረቀት መዝገብ መጥፋት፣ መቀደድና ፍለጋ አስቸጋሪ መሆኑ\n\n✕ በየቀኑ የገቡ እንግዶችን ብዛት በቀላሉ መቁጠር አለመቻሉ',
    {
      x: 0.82,
      y: 2.15,
      w: 5.45,
      h: 4.35,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 13,
      color: '7F1D1D',
      lineSpacingMultiple: 1.2,
    }
  );

  // Right: Solutions
  s5.addShape('roundRect', {
    x: 6.8,
    y: 1.25,
    w: 5.98,
    h: 5.45,
    fill: { color: 'ECFDF5' },
    line: { color: '10B981', width: 1.5 },
    rectRadius: 0.18,
  });
  s5.addShape('roundRect', { x: 7.05, y: 1.45, w: 5.48, h: 0.5, fill: { color: '059669' }, rectRadius: 0.1 });
  s5.addText('ሲስተሙ የሚፈታው ችግር (After)', {
    x: 7.05,
    y: 1.45,
    w: 5.48,
    h: 0.5,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 15,
    bold: true,
    color: 'FFFFFF',
    align: 'center',
    valign: 'middle',
  });
  s5.addText(
    '✓ በሰከንዶች ውስጥ ፎቶና ሙሉ መረጃ ለፖሊስ መድረሱ\n\n✓ ግልጽ የመታወቂያ ፎቶና የተጣራ የእንግዳ መረጃ መያዙ\n\n✓ ከተፈላጊዎች ዝርዝር ጋር ሲገናኝ ቀይ የማንቂያ ድምፅ መስጠቱ\n\n✓ በክላውድ ዳታቤዝ በአስተማማኝ ሁኔታ ተቀምጦ በፍጥነት መፈለጉ\n\n✓ በዳሽቦርድ በየቀኑ መሰብሰቡና በላይቭ ሰንጠረዥ ክሊክ ተደርጎ መታየቱ',
    {
      x: 7.07,
      y: 2.15,
      w: 5.45,
      h: 4.35,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 13,
      color: '064E3B',
      lineSpacingMultiple: 1.2,
    }
  );

  // --------------------------------------------------------------------------
  // SLIDE 6: አሰራሩ (End-to-End Architecture & Workflow — Dark Tech Indigo)
  // --------------------------------------------------------------------------
  const s6 = pptx.addSlide();
  s6.background = { color: '0F172A' };
  addSlideHeaderBar(s6, assets, {
    slideNum: '05',
    titleAm: 'አጠቃላይ የሲስተሙ አሰራር (Workflow)',
    subtitleEn: 'End-to-End Architecture & Data Pipeline',
    darkTheme: true,
    accentHex: '38BDF8',
  });

  const steps = [
    {
      num: '01',
      head: 'የሆቴል ምዝገባና ፎቶ',
      desc: 'ሪሴፕሽኑ የእንግዳውን መረጃና መታወቂያ ፎቶ ይመዘግባል፤ ሲስተሙ ፎቶውን <160KB በማድረግ ዳታ ይቆጥባል።',
      color: 'F59E0B',
    },
    {
      num: '02',
      head: 'የደህንነት ማረጋገጫ',
      desc: 'የFirestore Security Rules ላኪው ትክክለኛ ሪሴፕሽን መሆኑንና መረጃው የተሟላ መሆኑን ያረጋግጣል።',
      color: '38BDF8',
    },
    {
      num: '03',
      head: 'የአድራሻ ራውቲንግ',
      desc: 'ሪፖርቱ በሆቴሉ ክልል፣ ዞን/ከተማ፣ ወረዳና ቀበሌ መሰረት ተዛምዶ ለሚመለከተው ፖሊስ ብቻ ይላካል።',
      color: '10B981',
    },
    {
      num: '04',
      head: 'ላይቭ ማንቂያና ዳሽቦርድ',
      desc: 'ተፈላጊ ሲገኝ ቀይ ማስጠንቀቂያና ድምፅ ያሰማል፤ ሪፖርቱ በየቀኑ ተሰብስቦ በላይቭ ሰንጠረዥ ላይ ይታያል።',
      color: 'F43F5E',
    },
  ];

  steps.forEach((st, idx) => {
    const x = 0.55 + idx * 3.12;
    s6.addShape('roundRect', {
      x,
      y: 1.5,
      w: 2.88,
      h: 4.5,
      fill: { color: '1E293B' },
      line: { color: st.color, width: 1.8 },
      rectRadius: 0.16,
    });
    s6.addShape('roundRect', {
      x: x + 0.94,
      y: 1.75,
      w: 1.0,
      h: 0.65,
      fill: { color: st.color },
      rectRadius: 0.12,
    });
    s6.addText(st.num, {
      x: x + 0.94,
      y: 1.75,
      w: 1.0,
      h: 0.65,
      fontFace: 'Arial',
      fontSize: 18,
      bold: true,
      color: '0F172A',
      align: 'center',
      valign: 'middle',
    });
    s6.addText(st.head, {
      x: x + 0.18,
      y: 2.65,
      w: 2.52,
      h: 0.55,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 14.5,
      bold: true,
      color: 'FFFFFF',
      align: 'center',
    });
    s6.addText(st.desc, {
      x: x + 0.2,
      y: 3.35,
      w: 2.48,
      h: 2.4,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 12,
      color: 'CBD5E1',
      align: 'center',
      lineSpacingMultiple: 1.25,
    });
  });

  s6.addShape('roundRect', {
    x: 0.55,
    y: 6.22,
    w: 12.23,
    h: 0.62,
    fill: { color: '0B132B' },
    line: { color: '334155', width: 1 },
    rectRadius: 0.12,
  });
  s6.addText(
    'ቴክኖሎጂ፦ React + TypeScript + Tailwind CSS • Firebase Auth & Cloud Firestore Real-time Sync • Browser Image Compression',
    {
      x: 0.75,
      y: 6.22,
      w: 11.83,
      h: 0.62,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 11,
      bold: true,
      color: 'FBBF24',
      align: 'center',
      valign: 'middle',
    }
  );

  // --------------------------------------------------------------------------
  // SLIDE 7: ተዋረዳዊ የአድራሻ አደራረስ (Hierarchical Jurisdiction Matrix — Light)
  // --------------------------------------------------------------------------
  const s7 = pptx.addSlide();
  s7.background = { color: 'FFFBEB' };
  addSlideHeaderBar(s7, assets, {
    slideNum: '06',
    titleAm: 'የክልሉ አድራሻ ተዋረድ እና የሪፖርት አደራረስ',
    subtitleEn: 'Benishangul-Gumuz Hierarchical Jurisdiction Routing',
    darkTheme: false,
    accentHex: 'B45309',
  });

  // Top Regional Box
  s7.addShape('roundRect', { x: 2.9, y: 1.2, w: 7.53, h: 0.65, fill: { color: '0F172A' }, rectRadius: 0.14 });
  s7.addText('ቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን (አድሚን — ሁሉንም ሪፖርቶች ይቀበላል)', {
    x: 2.9,
    y: 1.2,
    w: 7.53,
    h: 0.65,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 14,
    bold: true,
    color: 'FBBF24',
    align: 'center',
    valign: 'middle',
  });

  // Left Branch: City Administrations
  s7.addShape('roundRect', { x: 0.55, y: 2.1, w: 5.95, h: 4.6, fill: { color: 'FFFFFF' }, line: { color: 'D97706', width: 1.5 }, rectRadius: 0.16 });
  s7.addShape('rect', { x: 0.55, y: 2.1, w: 5.95, h: 0.52, fill: { color: 'D97706' } });
  s7.addText('ከተማ አስተዳደሮች (City Administrations)', {
    x: 0.75,
    y: 2.1,
    w: 5.55,
    h: 0.52,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 14,
    bold: true,
    color: 'FFFFFF',
    valign: 'middle',
  });
  s7.addText(
    '• አሶሳ ከተማ፦ ወረዳ አንድ እና ወረዳ ሁለት -> ቀበሌ 01 እስከ 10 + በራስ መጻፍ\n\n• ባምባሲ ከተማ፦ ወረዳ ካለ በራስ መጻፍ (ከሌለ መተው) -> ቀበሌ 01 እስከ 10 + በራስ መጻፍ\n\n• ግልገል በለስ ከተማ፦ ወረዳ ካለ በራስ መጻፍ -> ቀበሌ 01 እስከ 10 + በራስ መጻፍ\n\n• ከማሽ ከተማ፦ ወረዳ (Optional) -> ቀበሌ 01 እስከ 10 + በራስ መጻፍ',
    {
      x: 0.8,
      y: 2.8,
      w: 5.45,
      h: 3.7,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 12.5,
      color: '1E293B',
      lineSpacingMultiple: 1.2,
    }
  );

  // Right Branch: Zones & Special Wereda
  s7.addShape('roundRect', { x: 6.83, y: 2.1, w: 5.95, h: 4.6, fill: { color: 'FFFFFF' }, line: { color: '0F172A', width: 1.5 }, rectRadius: 0.16 });
  s7.addShape('rect', { x: 6.83, y: 2.1, w: 5.95, h: 0.52, fill: { color: '0F172A' } });
  s7.addText('ዞኖች እና ልዩ ወረዳ (Zones & Special Wereda)', {
    x: 7.03,
    y: 2.1,
    w: 5.55,
    h: 0.52,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 14,
    bold: true,
    color: 'FBBF24',
    valign: 'middle',
  });
  s7.addText(
    '• አሶሳ ዞን / መተከል ዞን / ከማሽ ዞን፦ ወረዳውንና ቀበሌውን በራስ መጻፍ\n\n• ማዖና ኮሞ ልዩ ወረዳ፦ ቀበሌ 01 እስከ 10 በዝርዝር + ከሌለ በራስ መጻፍ\n\n• የሪፖርት አደራረስ ሕግ፦\n  - የቀበሌ ፖሊስ -> በራሱ ቀበሌ ውስጥ ያሉ ሆቴሎችን ብቻ\n  - የወረዳ ፖሊስ -> በራሱ ወረዳ ውስጥ ያሉ ሁሉንም\n  - የከተማ / የዞን ፖሊስ -> በሙሉ ከተማው / ዞኑ ያሉ ሁሉንም',
    {
      x: 7.08,
      y: 2.8,
      w: 5.45,
      h: 3.7,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 12.5,
      color: '1E293B',
      lineSpacingMultiple: 1.2,
    }
  );

  // --------------------------------------------------------------------------
  // SLIDE 8: አጠቃቀም — የሆቴል ሪሴፕሽን (Hotel Check-in Photo + Step Cards)
  // --------------------------------------------------------------------------
  const s8 = pptx.addSlide();
  s8.background = { color: 'FFFFFF' };
  addSlideHeaderBar(s8, assets, {
    slideNum: '07',
    titleAm: 'አጠቃቀም — የሆቴልና አልጋ ቤት ሪሴፕሽን',
    subtitleEn: 'How Receptionists Use Begu Engeda',
    darkTheme: false,
    accentHex: '059669',
  });

  // Left Hotel Photo
  s8.addShape('roundRect', {
    x: 0.55,
    y: 1.25,
    w: 5.4,
    h: 4.5,
    fill: { color: '0F172A' },
    line: { color: '059669', width: 2 },
    rectRadius: 0.16,
  });
  if (assets.hotelCheckin) {
    s8.addImage({ data: assets.hotelCheckin, x: 0.65, y: 1.35, w: 5.2, h: 4.3 });
  }
  s8.addShape('roundRect', { x: 0.55, y: 5.9, w: 5.4, h: 0.85, fill: { color: 'ECFDF5' }, line: { color: '10B981', width: 1 }, rectRadius: 0.12 });
  s8.addText('በስልክ ካሜራ ወይም ጋለሪ መታወቂያ ፎቶ አንስቶ በቀጥታ መላክ ይቻላል።', {
    x: 0.72,
    y: 5.9,
    w: 5.06,
    h: 0.85,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 12,
    bold: true,
    color: '065F46',
    valign: 'middle',
  });

  // Right 4 Steps
  const recSteps = [
    ['1. የሆቴል ምዝገባ', '«Create Hotel Account» በመጫን የሆቴል ስም፣ ንግድ ፈቃድና ትክክለኛ አድራሻ (ክልል እስከ ቀበሌ) መርጦ መመዝገብ።'],
    ['2. ወደ ሲስተም መግባት', 'በተመዘገበው ኢሜልና የይለፍ ቃል በቀላሉ በስልክ ወይም በኮምፒውተር መግባት።'],
    ['3. አዲስ እንግዳ መመዝገብ', 'የእንግዳውን ስም፣ ስልክ፣ መታወቂያ ቁጥር፣ መነሻ፣ ምክንያት፣ አልጋ ቁጥርና የመታወቂያ ፎቶ ማስገባት።'],
    ['4. ቀጥታ መላክና መከታተል', '«Submit Report» ሲጫኑ ሪፖርቱ ወዲያውኑ ለአካባቢው ፖሊስ ይደርሳል፤ የተላኩትንም በየቀኑ ማየት ይቻላል።'],
  ];

  recSteps.forEach(([t, d], idx) => {
    const y = 1.25 + idx * 1.42;
    s8.addShape('roundRect', { x: 6.2, y, w: 6.58, h: 1.24, fill: { color: 'F8FAFC' }, line: { color: 'CBD5E1', width: 1 }, rectRadius: 0.12 });
    s8.addText(t, { x: 6.4, y: y + 0.1, w: 6.18, h: 0.32, fontFace: 'Noto Sans Ethiopic', fontSize: 13.5, bold: true, color: '047857' });
    s8.addText(d, { x: 6.4, y: y + 0.44, w: 6.18, h: 0.7, fontFace: 'Noto Sans Ethiopic', fontSize: 11.5, color: '334155', lineSpacingMultiple: 1.15 });
  });

  // --------------------------------------------------------------------------
  // SLIDE 9: አጠቃቀም — የፖሊስ መኮንኖችና አድሚን (Mobile Alert Photo + Role Guide)
  // --------------------------------------------------------------------------
  const s9 = pptx.addSlide();
  s9.background = { color: '0F172A' };
  addSlideHeaderBar(s9, assets, {
    slideNum: '08',
    titleAm: 'አጠቃቀም — የፖሊስ መኮንኖች እና የክልል አድሚን',
    subtitleEn: 'Police Officers & Regional Admin Operations',
    darkTheme: true,
    accentHex: 'FBBF24',
  });

  // Left cards
  s9.addShape('roundRect', { x: 0.55, y: 1.25, w: 6.85, h: 2.55, fill: { color: '1E293B' }, line: { color: '38BDF8', width: 1.5 }, rectRadius: 0.16 });
  s9.addText('የዞን / የከተማ / የወረዳ / የቀበሌ ፖሊስ ሚና', {
    x: 0.8,
    y: 1.4,
    w: 6.35,
    h: 0.38,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 15,
    bold: true,
    color: '38BDF8',
  });
  s9.addText(
    '• በአድሚን በተከፈተው ዩዘርኔምና ፓስዎርድ ይገባሉ።\n• በስራ ክልላቸው አዲስ እንግዳ ሲመዘገብ ቀጥታ የድምፅና የስክሪን ማንቂያ ይደርሳቸዋል።\n• በየቀኑ የተሰበሰቡ ሪፖርቶችንና ላይቭ ሰንጠረዥን ክሊክ አድርገው ያያሉ፤ በስም፣ በቀንና በመታወቂያ ይፈልጋሉ።',
    {
      x: 0.8,
      y: 1.85,
      w: 6.35,
      h: 1.8,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 12,
      color: 'E2E8F0',
      lineSpacingMultiple: 1.2,
    }
  );

  s9.addShape('roundRect', { x: 0.55, y: 4.02, w: 6.85, h: 2.68, fill: { color: '1E293B' }, line: { color: 'F59E0B', width: 1.5 }, rectRadius: 0.16 });
  s9.addText('የክልል ፖሊስ ኮሚሽን አድሚን ሚና', {
    x: 0.8,
    y: 4.17,
    w: 6.35,
    h: 0.38,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 15,
    bold: true,
    color: 'FBBF24',
  });
  s9.addText(
    '• የሁሉም ሆቴሎችና የሁሉም አካባቢዎች ሪፖርት ሙሉ በሙሉ ይደርሰዋል።\n• ለፖሊሶች መለያ ይከፍታል፣ አድራሻ ይመድባል፣ የተፈላጊዎችን ፎቶና ዝርዝር ይለጥፋል።\n• የይለፍ ቃል የረሱ ሪሴፕሽኖችንና ፖሊሶችን መረጃ በአንድ ክሊክ ኮፒ አድርጎ ይልካል፤ የኮሚሽኑን ሎጎ ያስተዳድራል፤ ወደ PDF/Excel ያወጣል።',
    {
      x: 0.8,
      y: 4.62,
      w: 6.35,
      h: 1.95,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 12,
      color: 'E2E8F0',
      lineSpacingMultiple: 1.2,
    }
  );

  // Right Mobile Alert Photo
  s9.addShape('roundRect', { x: 7.65, y: 1.25, w: 5.13, h: 4.4, fill: { color: '0B132B' }, line: { color: 'FBBF24', width: 2 }, rectRadius: 0.16 });
  if (assets.mobileAlert) {
    s9.addImage({ data: assets.mobileAlert, x: 7.75, y: 1.35, w: 4.93, h: 4.2 });
  }
  s9.addShape('roundRect', { x: 7.65, y: 5.82, w: 5.13, h: 0.88, fill: { color: 'B45309', transparency: 15 }, line: { color: 'FBBF24', width: 1 }, rectRadius: 0.12 });
  s9.addText('በሁሉም ስልኮች ላይ ቀላልና ፈጣን ማንቂያ (Real-Time Mobile Alert)', {
    x: 7.82,
    y: 5.82,
    w: 4.8,
    h: 0.88,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 12,
    bold: true,
    color: 'FEF3C7',
    align: 'center',
    valign: 'middle',
  });

  // --------------------------------------------------------------------------
  // SLIDE 10: ጥቅሙ (6 Bento Benefit Tiles on Slate Navy)
  // --------------------------------------------------------------------------
  const s10 = pptx.addSlide();
  s10.background = { color: 'F8FAFC' };
  addSlideHeaderBar(s10, assets, {
    slideNum: '09',
    titleAm: 'የሲስተሙ ዋና ዋና ጥቅሞች',
    subtitleEn: 'Operational, Security & Economic Benefits',
    darkTheme: false,
    accentHex: '0F172A',
  });

  const benefitTiles = [
    ['⚡ ቅጽበታዊ ፍጥነት', 'ሪፖርቶች በሰከንዶች ውስጥ ለፖሊስ ስለሚደርሱ ወንጀለኞችን በጊዜ ለመያዝ ያስችላል።', '1D4ED8'],
    ['🔍 ፈጣን ፍለጋና ታሪክ', 'በስም፣ በቀንና በመታወቂያ ቁጥር የወራት መረጃን በአንድ ሰከንድ መፈለግ ይቻላል።', '047857'],
    ['🚨 የተፈላጊዎች ማንቂያ', 'በሕግ የሚፈለግ ሰው ሲገባ ወዲያውኑ ቀይ ማስጠንቀቂያና የድምፅ ምልክት ይሰጣል።', 'DC2626'],
    ['📊 በየቀኑ የተሰበሰበ እይታ', 'በየቀኑ የገቡ እንግዶችን ብዛት በቻርትና በላይቭ ሰንጠረዥ በግልጽ ያሳያል።', 'B45309'],
    ['📱 ዝቅተኛ ዳታና ሁሉም ስልክ', 'ምስሎችን ስለሚያሳንስ ኢንተርኔት አይፈጅም፤ በሁሉም ስልኮች ስክሪን በጥራት ይሰራል።', '7C3AED'],
    ['💰 የወረቀትና የወጪ ቁጠባ', 'የወረቀት መዝገብ፣ የነዳጅና የፖሊስ የአካል ጉዞ ወጪን በእጅጉ ይቀንሳል።', '0F766E'],
  ];

  benefitTiles.forEach(([title, body, colHex], idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 0.55 + col * 4.15;
    const y = 1.28 + row * 2.75;
    s10.addShape('roundRect', { x, y, w: 3.92, h: 2.5, fill: { color: 'FFFFFF' }, line: { color: colHex, width: 1.5 }, rectRadius: 0.16 });
    s10.addShape('rect', { x, y, w: 3.92, h: 0.12, fill: { color: colHex } });
    s10.addText(title, { x: x + 0.2, y: y + 0.28, w: 3.52, h: 0.42, fontFace: 'Noto Sans Ethiopic', fontSize: 15, bold: true, color: colHex });
    s10.addText(body, { x: x + 0.2, y: y + 0.82, w: 3.52, h: 1.45, fontFace: 'Noto Sans Ethiopic', fontSize: 12.5, color: '334155', lineSpacingMultiple: 1.25 });
  });

  // --------------------------------------------------------------------------
  // SLIDE 11: የሚያስፈልገው ማቴሪያል (Required Materials Table + Cards)
  // --------------------------------------------------------------------------
  const s11 = pptx.addSlide();
  s11.background = { color: 'FFFFFF' };
  addSlideHeaderBar(s11, assets, {
    slideNum: '10',
    titleAm: 'ሲስተሙን ለመጠቀም የሚያስፈልጉ ማቴሪያሎች',
    subtitleEn: 'Required Hardware, Software & Human Resources',
    darkTheme: false,
    accentHex: '0369A1',
  });

  const matRows: PptxGenJS.TableRow[] = [
    [
      { text: 'ተ.ቁ', options: { bold: true, color: 'FFFFFF', fill: { color: '0F172A' }, align: 'center' } },
      { text: 'የማቴሪያል / ግብዓት አይነት', options: { bold: true, color: 'FFFFFF', fill: { color: '0F172A' } } },
      { text: 'ዝርዝር መግለጫ (Specification)', options: { bold: true, color: 'FFFFFF', fill: { color: '0F172A' } } },
      { text: 'ተጠቃሚ አካል', options: { bold: true, color: 'FFFFFF', fill: { color: '0F172A' } } },
    ],
    [
      { text: '1', options: { align: 'center', bold: true } },
      { text: 'ስማርት ስልክ / ታብሌት / ኮምፒውተር' },
      { text: 'ካሜራ ያለው Android/iPhone ስልክ ወይም PC (Browser ብቻ ይበቃዋል)' },
      { text: 'ሆቴሎችና ፖሊስ ጣቢያዎች' },
    ],
    [
      { text: '2', options: { align: 'center', bold: true } },
      { text: 'የኢንተርኔት ግንኙነት' },
      { text: 'መደበኛ 3G/4G ሞባይል ዳታ ወይም Wi-Fi (በቀን በጣም ትንሽ ዳታ ይጠቀማል)' },
      { text: 'ሁሉም ተጠቃሚዎች' },
    ],
    [
      { text: '3', options: { align: 'center', bold: true } },
      { text: 'የክላውድ ሲስተምና ዳታቤዝ' },
      { text: 'Begu Engeda Web Platform + Firebase Cloud Firestore & Auth' },
      { text: 'ክልል ፖሊስ ቴክኖሎጂ ማዕከል' },
    ],
    [
      { text: '4', options: { align: 'center', bold: true } },
      { text: 'ፕሪንተርና የኃይል መጠባበቂያ' },
      { text: 'Power Bank / UPS እና አስፈላጊ ሲሆን ሪፖርት ማተሚያ Printer (Optional)' },
      { text: 'የፖሊስ ቢሮዎች' },
    ],
    [
      { text: '5', options: { align: 'center', bold: true } },
      { text: 'የሰው ኃይልና አጭር ስልጠና' },
      { text: 'የ1 ሰዓት የተግባር ስልጠና ለአድሚን፣ ለፖሊስ አባላትና ለሪሴፕሽን ሰራተኞች' },
      { text: 'ሁሉም ባለድርሻዎች' },
    ],
  ];

  s11.addTable(matRows, {
    x: 0.55,
    y: 1.35,
    w: 12.23,
    colW: [0.85, 3.1, 5.78, 2.5],
    rowH: 0.84,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 12,
    color: '1E293B',
    border: { type: 'solid', pt: 1, color: 'CBD5E1' },
    valign: 'middle',
    fill: { color: 'F8FAFC' },
  });

  // --------------------------------------------------------------------------
  // SLIDE 12: ደህንነትና ቅልጥፍና (Cybersecurity & Performance — Dark)
  // --------------------------------------------------------------------------
  const s12 = pptx.addSlide();
  s12.background = { color: '070D1F' };
  addSlideHeaderBar(s12, assets, {
    slideNum: '11',
    titleAm: 'የሲስተሙ የደህንነት ጥበቃ እና የሞባይል ቅልጥፍና',
    subtitleEn: 'Zero-Trust Cybersecurity & Low-Bandwidth Speed',
    darkTheme: true,
    accentHex: '10B981',
  });

  const secItems = [
    ['🔒 የመዳረሻ ቁጥጥር (Access Control)', 'የፖሊስ መለያዎች በክልል አድሚን ብቻ ይከፈታሉ፤ ማንም ሰው በራሱ ምዝገባ የፖሊስ ስልጣን መውሰድ አይችልም።'],
    ['🗺️ የክልል/ቀበሌ ወሰን ጥበቃ', 'እያንዳንዱ ፖሊስ በዳታቤዝ ሕግ በተመደበበት ቀበሌ፣ ወረዳ፣ ከተማ ወይም ዞን ውስጥ ያለውን ሪፖርት ብቻ ያያል።'],
    ['🛡️ የምስልና የጽሑፍ ማጣሪያ', 'የሚጫኑ የመታወቂያ ፎቶዎች፣ ሎጎዎችና የስልክ ቁጥሮች ደህንነታቸው ተጣርቶ እንዲቀመጡ ተደርጓል።'],
    ['⚡ ፈጣን አከፋፈት (Code Splitting)', 'ሲስተሙ ሲከፈት አላስፈላጊ ክፍሎችን ሳይጭን በፍጥነት ይከፍታል፤ ፎቶዎችንም በማሳነስ ዳታ ይቆጥባል።'],
  ];

  secItems.forEach(([head, body], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.55 + col * 6.22;
    const y = 1.32 + row * 2.7;
    s12.addShape('roundRect', { x, y, w: 5.95, h: 2.45, fill: { color: '111C38' }, line: { color: '10B981', width: 1.5 }, rectRadius: 0.16 });
    s12.addText(head, { x: x + 0.25, y: y + 0.22, w: 5.45, h: 0.42, fontFace: 'Noto Sans Ethiopic', fontSize: 15.5, bold: true, color: '34D399' });
    s12.addText(body, { x: x + 0.25, y: y + 0.8, w: 5.45, h: 1.4, fontFace: 'Noto Sans Ethiopic', fontSize: 13, color: 'E2E8F0', lineSpacingMultiple: 1.25 });
  });

  // --------------------------------------------------------------------------
  // SLIDE 13: ተጨማሪ የባለሙያ ምክረ-ሃሳቦች (Roadmap & KPIs — Light Canvas)
  // --------------------------------------------------------------------------
  const s13 = pptx.addSlide();
  s13.background = { color: 'F8FAFC' };
  addSlideHeaderBar(s13, assets, {
    slideNum: '12',
    titleAm: 'ተጨማሪ የባለሙያ ምክረ-ሃሳቦች እና የወደፊት እቅድ',
    subtitleEn: 'Expert Recommendations, KPIs & Phase II Roadmap',
    darkTheme: false,
    accentHex: '7C3AED',
  });

  const phases = [
    ['ምዕራፍ 1 (አሁን በስራ ላይ)', 'ዲጂታል የእንግዳ ምዝገባ፣ ቀጥታ የፖሊስ ማንቂያ፣ ተፈላጊ ማመሳከሪያ፣ በየቀኑ የተሰበሰበ ሰንጠረዥና PDF/Excel ሪፖርት።', '059669'],
    ['ምዕራፍ 2 (ቀጣይ ማሻሻያ)', 'ከብሔራዊ መታወቂያ (Fayda ID) እና ከOCR አውቶማቲክ የመታወቂያ ንባብ ጋር በማገናኘት የሪሴፕሽን ስራን በእጥፍ ማፋጠን።', '2563EB'],
    ['ምዕራፍ 3 (ሙሉ ሽፋን)', 'ኢንተርኔት ሲጠፋ መረጃን አስቀምጦ የሚልክ Offline Sync እንዲሁም የSMS/Telegram ፈጣን ማሳወቂያ መጨመር።', '7C3AED'],
  ];

  phases.forEach(([t, d, c], idx) => {
    const x = 0.55 + idx * 4.15;
    s13.addShape('roundRect', { x, y: 1.32, w: 3.92, h: 3.45, fill: { color: 'FFFFFF' }, line: { color: c, width: 1.8 }, rectRadius: 0.16 });
    s13.addShape('roundRect', { x: x + 0.2, y: 1.5, w: 3.52, h: 0.48, fill: { color: c }, rectRadius: 0.1 });
    s13.addText(t, { x: x + 0.2, y: 1.5, w: 3.52, h: 0.48, fontFace: 'Noto Sans Ethiopic', fontSize: 13, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle' });
    s13.addText(d, { x: x + 0.25, y: 2.18, w: 3.42, h: 2.35, fontFace: 'Noto Sans Ethiopic', fontSize: 12.5, color: '334155', lineSpacingMultiple: 1.25 });
  });

  s13.addShape('roundRect', { x: 0.55, y: 5.05, w: 12.23, h: 1.65, fill: { color: '0F172A' }, rectRadius: 0.16 });
  s13.addText('የስኬት መለኪያዎች (Key Performance Indicators)', {
    x: 0.85,
    y: 5.2,
    w: 11.6,
    h: 0.35,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 14,
    bold: true,
    color: 'FBBF24',
  });
  s13.addText(
    '1) በክልሉ የተመዘገቡ ሆቴሎች ሽፋን (%)   •   2) ሪፖርት የሚደርስበት ፍጥነት (<3 ሰከንድ)   •   3) ዕለታዊ የሪፖርት ተሳትፎ   •   4) የተፈላጊዎች ምላሽ ፍጥነት',
    {
      x: 0.85,
      y: 5.68,
      w: 11.6,
      h: 0.8,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 13,
      color: 'F1F5F9',
    }
  );

  // --------------------------------------------------------------------------
  // SLIDE 14: ማጠቃለያ እና የምስጋና መልዕክት (Executive Closing Slide + Flags + Logo)
  // --------------------------------------------------------------------------
  const s14 = pptx.addSlide();
  s14.background = { color: '070D1F' };
  if (assets.coverBg) {
    s14.addImage({ data: assets.coverBg, x: 0, y: 0, w: 13.333, h: 7.5 });
  }
  s14.addShape('rect', { x: 0, y: 0, w: 4.44, h: 0.1, fill: { color: '078930' } });
  s14.addShape('rect', { x: 4.44, y: 0, w: 4.45, h: 0.1, fill: { color: 'FCDD09' } });
  s14.addShape('rect', { x: 8.89, y: 0, w: 4.443, h: 0.1, fill: { color: 'DA121A' } });

  if (assets.ethFlag) {
    s14.addImage({ data: assets.ethFlag, x: 0.7, y: 0.45, w: 1.4, h: 0.84 });
  }
  if (assets.beguFlag) {
    s14.addImage({ data: assets.beguFlag, x: 11.23, y: 0.45, w: 1.4, h: 0.84 });
  }
  if (assets.logo) {
    s14.addImage({ data: assets.logo, x: 6.02, y: 0.5, w: 1.3, h: 1.3 });
  }

  s14.addText('ማጠቃለያ / CONCLUSION', {
    x: 1.0,
    y: 2.05,
    w: 11.33,
    h: 0.55,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 28,
    bold: true,
    color: 'FBBF24',
    align: 'center',
  });

  s14.addShape('roundRect', {
    x: 1.1,
    y: 2.8,
    w: 11.13,
    h: 2.35,
    fill: { color: '0F172A', transparency: 15 },
    line: { color: 'D97706', width: 1.6 },
    rectRadius: 0.2,
  });
  s14.addText(
    '«ቤጉ እንግዳ» የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የህዝብን ሰላምና ደህንነት ለማስጠበቅ የሚያደርገውን ሥራ ከዘመናዊ ቴክኖሎጂ ጋር በማጣመር የእንግዶችን መረጃ ፈጣን፣ አስተማማኝና ተደራሽ የሚያደርግ ስትራቴጂካዊ ሲስተም ነው።\n\nበየደረጃው ያሉ የፖሊስ አባላትና የሆቴል ባለቤቶች ይህንን ሲስተም በጋራ በመተግበር የክልላችንን ሰላምና የቴክኖሎጂ ሽግግር እናረጋግጥ!',
    {
      x: 1.45,
      y: 3.05,
      w: 10.43,
      h: 1.9,
      fontFace: 'Noto Sans Ethiopic',
      fontSize: 15,
      color: 'F8FAFC',
      align: 'center',
      valign: 'middle',
      lineSpacingMultiple: 1.3,
    }
  );

  s14.addShape('roundRect', {
    x: 3.3,
    y: 5.5,
    w: 6.73,
    h: 0.58,
    fill: { color: 'B45309', transparency: 20 },
    line: { color: 'FBBF24', width: 1.2 },
    rectRadius: 0.25,
  });
  s14.addText(SYSTEM_DOC_META.mottoAm, {
    x: 3.3,
    y: 5.5,
    w: 6.73,
    h: 0.58,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 14,
    bold: true,
    color: 'FEF3C7',
    align: 'center',
    valign: 'middle',
  });
  s14.addText(`${SYSTEM_DOC_META.organizationAm} • ${SYSTEM_DOC_META.centerAm}`, {
    x: 1.0,
    y: 6.45,
    w: 11.33,
    h: 0.4,
    fontFace: 'Noto Sans Ethiopic',
    fontSize: 12,
    bold: true,
    color: 'CBD5E1',
    align: 'center',
  });

  const rawBlob = (await pptx.write({ outputType: 'blob' })) as Blob;
  const animatedBlob = await injectPptxAnimations(rawBlob);

  // Trigger browser download
  const url = URL.createObjectURL(animatedBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Begu_Engeda_Full_Presentation_${new Date().toISOString().slice(0, 10)}.pptx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ============================================================================
// 3. Official Multi-Page PDF Document Generator (NotoSansEthiopic + DejaVuSans)
// ============================================================================

const fontBase64Cache: Record<string, string> = {};

async function loadFontBase64(path: string): Promise<string> {
  if (fontBase64Cache[path]) return fontBase64Cache[path];
  const resp = await fetch(path);
  if (!resp.ok) throw new Error(`Font fetch failed: ${path}`);
  const buffer = await resp.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const b64 = btoa(binary);
  fontBase64Cache[path] = b64;
  return b64;
}

const ETHIOPIC_RUN_RE = /([\u1200-\u139F\u2D80-\u2DDF\uAB00-\uAB2F]+)/g;
const IS_ETHIOPIC_RE = /^[\u1200-\u139F\u2D80-\u2DDF\uAB00-\uAB2F]+$/;

function splitMixedRuns(text: string): { text: string; isEthiopic: boolean }[] {
  if (!text) return [];
  return text
    .split(ETHIOPIC_RUN_RE)
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      isEthiopic: IS_ETHIOPIC_RE.test(part),
    }));
}

function measureMixedWidth(doc: jsPDF, text: string, fontSize: number, bold: boolean): number {
  const style = bold ? 'bold' : 'normal';
  doc.setFontSize(fontSize);
  let total = 0;
  for (const run of splitMixedRuns(text)) {
    doc.setFont(run.isEthiopic ? 'NotoEthiopic' : 'DejaVuSans', style);
    total += doc.getTextWidth(run.text);
  }
  return total;
}

function wrapMixedLines(doc: jsPDF, text: string, maxWidth: number, fontSize: number, bold: boolean): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureMixedWidth(doc, candidate, fontSize, bold) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (measureMixedWidth(doc, word, fontSize, bold) <= maxWidth) {
          current = word;
        } else {
          // Break oversized unbroken token across lines
          let chunk = '';
          for (const ch of word) {
            if (measureMixedWidth(doc, chunk + ch, fontSize, bold) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawMixedLine(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  bold: boolean,
  align: 'left' | 'center' | 'right' = 'left'
) {
  const style = bold ? 'bold' : 'normal';
  doc.setFontSize(fontSize);
  const totalW = measureMixedWidth(doc, text, fontSize, bold);
  let cursorX = x;
  if (align === 'center') cursorX = x - totalW / 2;
  else if (align === 'right') cursorX = x - totalW;

  for (const run of splitMixedRuns(text)) {
    doc.setFont(run.isEthiopic ? 'NotoEthiopic' : 'DejaVuSans', style);
    doc.text(run.text, cursorX, y);
    cursorX += doc.getTextWidth(run.text);
  }
}

export async function generateSystemPdf(customLogoUrl?: string | null): Promise<void> {
  const [assets, ethReg, ethBold, djReg, djBold] = await Promise.all([
    loadDocumentVisualAssets(customLogoUrl),
    loadFontBase64('/fonts/NotoSansEthiopic-Regular.ttf'),
    loadFontBase64('/fonts/NotoSansEthiopic-Bold.ttf'),
    loadFontBase64('/fonts/DejaVuSans.ttf'),
    loadFontBase64('/fonts/DejaVuSans-Bold.ttf'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.addFileToVFS('NotoSansEthiopic-Regular.ttf', ethReg);
  doc.addFont('NotoSansEthiopic-Regular.ttf', 'NotoEthiopic', 'normal');
  doc.addFileToVFS('NotoSansEthiopic-Bold.ttf', ethBold);
  doc.addFont('NotoSansEthiopic-Bold.ttf', 'NotoEthiopic', 'bold');

  doc.addFileToVFS('DejaVuSans.ttf', djReg);
  doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
  doc.addFileToVFS('DejaVuSans-Bold.ttf', djBold);
  doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');

  const pageW = 210;
  const pageH = 297;
  const marginX = 16;
  const contentW = pageW - marginX * 2;

  // --------------------------------------------------------------------------
  // PAGE 1: OFFICIAL COVER PAGE
  // --------------------------------------------------------------------------
  doc.setFillColor(11, 19, 43);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Top tricolor bar
  doc.setFillColor(7, 137, 48);
  doc.rect(0, 0, pageW / 3, 4, 'F');
  doc.setFillColor(252, 221, 9);
  doc.rect(pageW / 3, 0, pageW / 3, 4, 'F');
  doc.setFillColor(218, 18, 26);
  doc.rect((2 * pageW) / 3, 0, pageW / 3, 4, 'F');

  // Flags top-left & top-right
  if (assets.ethFlag) doc.addImage(assets.ethFlag, 'PNG', 16, 14, 28, 17);
  if (assets.beguFlag) doc.addImage(assets.beguFlag, 'PNG', pageW - 44, 14, 28, 17);

  // Police Logo centered
  if (assets.logo) {
    doc.setFillColor(15, 23, 42);
    doc.setDrawColor(245, 158, 11);
    doc.setLineWidth(0.8);
    doc.roundedRect(pageW / 2 - 20, 20, 40, 40, 5, 5, 'FD');
    doc.addImage(assets.logo, assets.logoFormat, pageW / 2 - 17, 23, 34, 34);
  }

  doc.setTextColor(253, 230, 138);
  drawMixedLine(doc, SYSTEM_DOC_META.organizationAm, pageW / 2, 74, 17, true, 'center');
  doc.setTextColor(245, 158, 11);
  drawMixedLine(doc, SYSTEM_DOC_META.organizationEn.toUpperCase(), pageW / 2, 82, 9.5, true, 'center');

  // Title box
  doc.setFillColor(15, 23, 42);
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.6);
  doc.roundedRect(16, 92, contentW, 46, 4, 4, 'FD');

  doc.setTextColor(255, 255, 255);
  drawMixedLine(doc, 'ቤጉ እንግዳ | BEGU ENGEDA', pageW / 2, 108, 20, true, 'center');
  doc.setTextColor(252, 211, 77);
  drawMixedLine(doc, 'ዲጂታል የሆቴሎችና የእንግዶች መቆጣጠሪያ ሲስተም', pageW / 2, 119, 13, true, 'center');
  doc.setTextColor(203, 213, 225);
  drawMixedLine(doc, SYSTEM_DOC_META.subtitleAm, pageW / 2, 129, 10, false, 'center');

  // Embedded Command Center Photo on cover
  if (assets.commandCenter) {
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(24, 148, pageW - 48, 86, 3, 3, 'D');
    doc.addImage(assets.commandCenter, 'JPEG', 25, 149, pageW - 50, 84);
  }

  // Motto & Footer
  doc.setFillColor(180, 83, 9);
  doc.roundedRect(36, 248, pageW - 72, 14, 3, 3, 'F');
  doc.setTextColor(254, 243, 199);
  drawMixedLine(doc, SYSTEM_DOC_META.mottoAm, pageW / 2, 257, 11.5, true, 'center');

  doc.setTextColor(148, 163, 184);
  drawMixedLine(doc, `${SYSTEM_DOC_META.centerAm} • ${SYSTEM_DOC_META.version}`, pageW / 2, 275, 9.5, true, 'center');
  drawMixedLine(doc, `Prepared on ${new Date().toISOString().slice(0, 10)}`, pageW / 2, 282, 8.5, false, 'center');

  // --------------------------------------------------------------------------
  // CONTENT PAGES (Running Header + All 14 Sections + System Photos + Tables)
  // --------------------------------------------------------------------------
  let pageNumber = 1;
  let cursorY = 34;

  const startNewPage = () => {
    doc.addPage();
    pageNumber += 1;

    // Header strip
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageW, 20, 'F');
    doc.setFillColor(217, 119, 6);
    doc.rect(0, 20, pageW, 1.2, 'F');

    if (assets.ethFlag) doc.addImage(assets.ethFlag, 'PNG', 14, 4.5, 15, 9.5);
    if (assets.beguFlag) doc.addImage(assets.beguFlag, 'PNG', 31, 4.5, 15, 9.5);
    if (assets.logo) doc.addImage(assets.logo, assets.logoFormat, pageW - 26, 3, 13, 13);

    doc.setTextColor(253, 230, 138);
    drawMixedLine(doc, 'ቤጉ እንግዳ | Begu Engeda — የሲስተም ሙሉ ሰነድ', 52, 11.5, 10.5, true, 'left');

    // Footer
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageH - 14, pageW - marginX, pageH - 14);
    doc.setTextColor(100, 116, 139);
    drawMixedLine(doc, SYSTEM_DOC_META.organizationAm, marginX, pageH - 8, 8.5, false, 'left');
    drawMixedLine(doc, `Page ${pageNumber}`, pageW - marginX, pageH - 8, 8.5, true, 'right');

    cursorY = 30;
  };

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageH - 22) {
      startNewPage();
    }
  };

  startNewPage();

  for (const section of FULL_DOCUMENT_SECTIONS) {
    ensureSpace(34);

    // Section Banner
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(marginX, cursorY, contentW, 14, 2.5, 2.5, 'FD');
    doc.setFillColor(217, 119, 6);
    doc.roundedRect(marginX + 2, cursorY + 2, 11, 10, 2, 2, 'F');

    doc.setTextColor(255, 255, 255);
    drawMixedLine(doc, section.number, marginX + 7.5, cursorY + 8.8, 10, true, 'center');

    doc.setTextColor(15, 23, 42);
    drawMixedLine(doc, `${section.amharicTitle} (${section.englishTitle})`, marginX + 16, cursorY + 7.5, 12.5, true, 'left');
    doc.setTextColor(100, 116, 139);
    drawMixedLine(doc, section.summary, marginX + 16, cursorY + 12.2, 8.5, false, 'left');

    cursorY += 19;

    // Paragraphs
    for (const para of section.paragraphs) {
      const lines = wrapMixedLines(doc, para, contentW - 2, 10.2, false);
      for (const line of lines) {
        ensureSpace(6);
        doc.setTextColor(30, 41, 59);
        drawMixedLine(doc, line, marginX + 1, cursorY, 10.2, false, 'left');
        cursorY += 5.4;
      }
      cursorY += 2;
    }

    // Bullets
    if (section.bullets && section.bullets.length > 0) {
      for (const bullet of section.bullets) {
        const lines = wrapMixedLines(doc, bullet, contentW - 8, 9.8, false);
        ensureSpace(lines.length * 5.2 + 2);
        doc.setFillColor(217, 119, 6);
        doc.circle(marginX + 3, cursorY - 1.3, 1.1, 'F');
        for (const line of lines) {
          ensureSpace(5.5);
          doc.setTextColor(30, 41, 59);
          drawMixedLine(doc, line, marginX + 7, cursorY, 9.8, false, 'left');
          cursorY += 5.1;
        }
        cursorY += 1.5;
      }
    }

    // Visual photos inserted cleanly on Usage & Workflow sections
    if (section.id === 'usage' && assets.hotelCheckin && assets.mobileAlert) {
      ensureSpace(54);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(marginX, cursorY, 84, 50, 2, 2, 'D');
      doc.addImage(assets.hotelCheckin, 'JPEG', marginX + 1, cursorY + 1, 82, 48);

      doc.roundedRect(marginX + 90, cursorY, 84, 50, 2, 2, 'D');
      doc.addImage(assets.mobileAlert, 'JPEG', marginX + 91, cursorY + 1, 82, 48);
      cursorY += 56;
    }

    cursorY += 4;
  }

  doc.save(`Begu_Engeda_Full_Documentation_${new Date().toISOString().slice(0, 10)}.pdf`);
}
