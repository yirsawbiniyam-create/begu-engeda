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

async function downscaleDataUrl(
  dataUrl: string,
  maxWidth: number,
  maxHeight: number,
  outputFormat: 'PNG' | 'JPEG',
  quality = 0.8
): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' }> {
  if (typeof document === 'undefined') {
    return { dataUrl, format: outputFormat };
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const srcW = img.naturalWidth || maxWidth;
      const srcH = img.naturalHeight || maxHeight;
      const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
      const dstW = Math.max(1, Math.round(srcW * scale));
      const dstH = Math.max(1, Math.round(srcH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = dstW;
      canvas.height = dstH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ dataUrl, format: outputFormat });
        return;
      }
      if (outputFormat === 'JPEG') {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, dstW, dstH);
      }
      ctx.drawImage(img, 0, 0, dstW, dstH);
      const mime = outputFormat === 'PNG' ? 'image/png' : 'image/jpeg';
      resolve({
        dataUrl: canvas.toDataURL(mime, outputFormat === 'JPEG' ? quality : undefined),
        format: outputFormat,
      });
    };
    img.onerror = () => resolve({ dataUrl, format: outputFormat });
    img.src = dataUrl;
  });
}

async function fetchAsDataUrl(
  src: string,
  maxWidth = 960,
  maxHeight = 720,
  preferFormat?: 'PNG' | 'JPEG'
): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' } | null> {
  try {
    let rawDataUrl = '';
    let detectedFormat: 'PNG' | 'JPEG' = 'JPEG';

    if (src.startsWith('data:image/')) {
      detectedFormat = src.includes('image/png') ? 'PNG' : 'JPEG';
      if (src.includes('image/webp')) {
        const converted = await convertSrcViaCanvas(src);
        if (!converted) return null;
        rawDataUrl = converted.dataUrl;
        detectedFormat = converted.format;
      } else {
        rawDataUrl = src;
      }
    } else {
      const resp = await fetch(src);
      if (!resp.ok) return null;
      const blob = await resp.blob();
      if (blob.type.includes('webp') || blob.type.includes('svg')) {
        const objUrl = URL.createObjectURL(blob);
        const converted = await convertSrcViaCanvas(objUrl);
        URL.revokeObjectURL(objUrl);
        if (!converted) return null;
        rawDataUrl = converted.dataUrl;
        detectedFormat = converted.format;
      } else {
        rawDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        detectedFormat = rawDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      }
    }

    const targetFormat = preferFormat || detectedFormat;
    return await downscaleDataUrl(rawDataUrl, maxWidth, maxHeight, targetFormat, 0.78);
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

export interface DocumentVisualAssets {
  ethFlag: string;
  beguFlag: string;
  logo: string;
  logoFormat: 'PNG' | 'JPEG';
  commandCenter: string;
  hotelCheckin: string;
  mobileAlert: string;
  coverBg: string;
}

async function loadDocumentVisualAssets(customLogoUrl?: string | null): Promise<DocumentVisualAssets> {
  const safeCustomLogo = isSafeImageSrc(customLogoUrl) ? customLogoUrl! : null;
  const [customLogoRes, fallbackLogoRes, commandCenter, hotelCheckin, mobileAlert, coverBg] =
    await Promise.all([
      safeCustomLogo ? fetchAsDataUrl(safeCustomLogo, 280, 280) : Promise.resolve(null),
      fetchAsDataUrl(SYSTEM_IMAGES.emblemFallback, 280, 280, 'JPEG'),
      fetchAsDataUrl(SYSTEM_IMAGES.commandCenter, 960, 600, 'JPEG'),
      fetchAsDataUrl(SYSTEM_IMAGES.hotelCheckin, 800, 600, 'JPEG'),
      fetchAsDataUrl(SYSTEM_IMAGES.mobileAlert, 800, 600, 'JPEG'),
      fetchAsDataUrl(SYSTEM_IMAGES.coverBg, 1024, 576, 'JPEG'),
    ]);

  const logo = customLogoRes || fallbackLogoRes;

  return {
    ethFlag: getEthiopiaFlagDataUrl(),
    beguFlag: getBeguFlagDataUrl(),
    logo: logo?.dataUrl || '',
    logoFormat: logo?.format || 'JPEG',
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

function extractAnimatableShapeIds(slideXml: string): string[] {
  // Match ONLY <p:sp> and <p:pic> shapes (skipping <p:graphicFrame> tables & <p:cxnSp> lines)
  const spAndPicBlocks = slideXml.match(/<(?:p:sp|p:pic)\b[\s\S]*?<\/(?:p:sp|p:pic)>/g) || [];
  const ids: string[] = [];
  for (const block of spAndPicBlocks) {
    const idMatch = block.match(/<p:cNvPr\b[^>]*\bid="(\d+)"/);
    if (idMatch && idMatch[1] !== '1') {
      ids.push(idMatch[1]);
    }
  }
  return Array.from(new Set(ids));
}

function buildSlideTimingXml(shapeIds: string[]): string {
  // Keep background & top header bar immediately visible; animate content cards & photos smoothly
  const animatedIds = shapeIds.slice(4, 15);
  if (animatedIds.length === 0) return '';

  let nextId = 5;
  const animNodes = animatedIds
    .map((spid, index) => {
      const parId = nextId++;
      const cTnId = nextId++;
      const setParId = nextId++;
      const animParId = nextId++;
      const delayMs = index * 110;
      const nodeType = index === 0 ? 'afterEffect' : 'withEffect';

      return `<p:par><p:cTn id="${parId}" fill="hold"><p:stCondLst><p:cond delay="${delayMs}"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="${cTnId}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="${nodeType}"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="${setParId}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set><p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${animParId}" dur="420"/><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
    })
    .join('');

  const bldNodes = animatedIds
    .map((spid) => `<p:bldP spid="${spid}" grpId="0" animBg="1"/>`)
    .join('');

  return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${animNodes}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst><p:bldLst>${bldNodes}</p:bldLst></p:timing>`;
}

export async function injectPptxAnimations(rawData: Blob | Uint8Array | ArrayBuffer): Promise<Blob> {
  const zip = await JSZip.loadAsync(rawData);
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

    const shapeIds = extractAnimatableShapeIds(xml);
    const transitionXml = SLIDE_TRANSITIONS[i % SLIDE_TRANSITIONS.length];
    const timingXml = buildSlideTimingXml(shapeIds);

    if (xml.includes('</p:sld>') && !xml.includes('<p:timing>')) {
      xml = xml.replace('</p:sld>', `${transitionXml}${timingXml}</p:sld>`);
      zip.file(fileName, xml);
    }
  }

  return await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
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

function createPptxPresentation(assets: DocumentVisualAssets): PptxGenJS {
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
    ['01 • ቅጽበታዊ ፍጥነት', 'ሪፖርቶች በሰከንዶች ውስጥ ለፖሊስ ስለሚደርሱ ወንጀለኞችን በጊዜ ለመያዝ ያስችላል።', '1D4ED8'],
    ['02 • ፈጣን ፍለጋና ታሪክ', 'በስም፣ በቀንና በመታወቂያ ቁጥር የወራት መረጃን በአንድ ሰከንድ መፈለግ ይቻላል።', '047857'],
    ['03 • የተፈላጊዎች ማንቂያ', 'በሕግ የሚፈለግ ሰው ሲገባ ወዲያውኑ ቀይ ማስጠንቀቂያና የድምፅ ምልክት ይሰጣል።', 'DC2626'],
    ['04 • በየቀኑ የተሰበሰበ እይታ', 'በየቀኑ የገቡ እንግዶችን ብዛት በቻርትና በላይቭ ሰንጠረዥ በግልጽ ያሳያል።', 'B45309'],
    ['05 • ዝቅተኛ ዳታና ሁሉም ስልክ', 'ምስሎችን ስለሚያሳንስ ኢንተርኔት አይፈጅም፤ በሁሉም ስልኮች ስክሪን በጥራት ይሰራል።', '7C3AED'],
    ['06 • የወረቀትና የወጪ ቁጠባ', 'የወረቀት መዝገብ፣ የነዳጅና የፖሊስ የአካል ጉዞ ወጪን በእጅጉ ይቀንሳል።', '0F766E'],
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
    ['01 • የመዳረሻ ቁጥጥር (Access Control)', 'የፖሊስ መለያዎች በክልል አድሚን ብቻ ይከፈታሉ፤ ማንም ሰው በራሱ ምዝገባ የፖሊስ ስልጣን መውሰድ አይችልም።'],
    ['02 • የክልል/ቀበሌ ወሰን ጥበቃ', 'እያንዳንዱ ፖሊስ በዳታቤዝ ሕግ በተመደበበት ቀበሌ፣ ወረዳ፣ ከተማ ወይም ዞን ውስጥ ያለውን ሪፖርት ብቻ ያያል።'],
    ['03 • የምስልና የጽሑፍ ማጣሪያ', 'የሚጫኑ የመታወቂያ ፎቶዎች፣ ሎጎዎችና የስልክ ቁጥሮች ደህንነታቸው ተጣርቶ እንዲቀመጡ ተደርጓል።'],
    ['04 • ፈጣን አከፋፈት (Code Splitting)', 'ሲስተሙ ሲከፈት አላስፈላጊ ክፍሎችን ሳይጭን በፍጥነት ይከፍታል፤ ፎቶዎችንም በማሳነስ ዳታ ይቆጥባል።'],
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

  return pptx;
}

export interface GeneratedDownloadResult {
  url: string;
  filename: string;
  sizeKb: number;
}

export async function buildPptxBlobFromAssets(assets: DocumentVisualAssets): Promise<Blob> {
  const pptx = createPptxPresentation(assets);
  const rawBlob = (await pptx.write({ outputType: 'blob' })) as Blob;
  return await injectPptxAnimations(rawBlob);
}

export async function buildPptxBufferFromAssets(assets: DocumentVisualAssets): Promise<Uint8Array> {
  const pptx = createPptxPresentation(assets);
  const rawBuf = (await pptx.write({ outputType: 'uint8array' })) as Uint8Array;
  const animatedBlob = await injectPptxAnimations(rawBuf);
  const ab = await animatedBlob.arrayBuffer();
  return new Uint8Array(ab);
}

function triggerBlobDownload(blob: Blob, filename: string): GeneratedDownloadResult {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Keep URL alive 2 minutes so Android DownloadManager / slow mobile connections finish cleanly
  setTimeout(() => URL.revokeObjectURL(url), 120000);
  return {
    url,
    filename,
    sizeKb: Math.max(1, Math.round(blob.size / 1024)),
  };
}

export async function generateSystemPptx(
  customLogoUrl?: string | null
): Promise<GeneratedDownloadResult> {
  const assets = await loadDocumentVisualAssets(customLogoUrl);
  const animatedBlob = await buildPptxBlobFromAssets(assets);
  const filename = `Begu_Engeda_Presentation_${new Date().toISOString().slice(0, 10)}.pptx`;
  return triggerBlobDownload(animatedBlob, filename);
}

// ============================================================================
// 3. Official Multi-Page PDF & 16:9 Slides PDF Generators
// ============================================================================

export interface LoadedPdfFonts {
  ethReg: string;
  ethBold: string;
  djReg: string;
  djBold: string;
}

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

async function loadBrowserPdfFonts(): Promise<LoadedPdfFonts> {
  const [ethReg, ethBold, djReg, djBold] = await Promise.all([
    loadFontBase64('/fonts/NotoSansEthiopic-Regular.ttf'),
    loadFontBase64('/fonts/NotoSansEthiopic-Bold.ttf'),
    loadFontBase64('/fonts/DejaVuSans.ttf'),
    loadFontBase64('/fonts/DejaVuSans-Bold.ttf'),
  ]);
  return { ethReg, ethBold, djReg, djBold };
}

function registerPdfFonts(doc: jsPDF, fonts: LoadedPdfFonts) {
  doc.addFileToVFS('NotoSansEthiopic-Regular.ttf', fonts.ethReg);
  doc.addFont('NotoSansEthiopic-Regular.ttf', 'NotoEthiopic', 'normal');
  doc.addFileToVFS('NotoSansEthiopic-Bold.ttf', fonts.ethBold);
  doc.addFont('NotoSansEthiopic-Bold.ttf', 'NotoEthiopic', 'bold');

  doc.addFileToVFS('DejaVuSans.ttf', fonts.djReg);
  doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
  doc.addFileToVFS('DejaVuSans-Bold.ttf', fonts.djBold);
  doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');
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

export function buildSystemPdfDoc(assets: DocumentVisualAssets, fonts: LoadedPdfFonts): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  registerPdfFonts(doc, fonts);

  const pageW = 210;
  const pageH = 297;
  const marginX = 16;
  const contentW = pageW - marginX * 2;

  // PAGE 1: OFFICIAL COVER PAGE
  doc.setFillColor(11, 19, 43);
  doc.rect(0, 0, pageW, pageH, 'F');

  doc.setFillColor(7, 137, 48);
  doc.rect(0, 0, pageW / 3, 4, 'F');
  doc.setFillColor(252, 221, 9);
  doc.rect(pageW / 3, 0, pageW / 3, 4, 'F');
  doc.setFillColor(218, 18, 26);
  doc.rect((2 * pageW) / 3, 0, pageW / 3, 4, 'F');

  if (assets.ethFlag) doc.addImage(assets.ethFlag, 'PNG', 16, 14, 28, 17, 'eth-flag', 'FAST');
  if (assets.beguFlag) doc.addImage(assets.beguFlag, 'PNG', pageW - 44, 14, 28, 17, 'begu-flag', 'FAST');

  if (assets.logo) {
    doc.setFillColor(15, 23, 42);
    doc.setDrawColor(245, 158, 11);
    doc.setLineWidth(0.8);
    doc.roundedRect(pageW / 2 - 20, 20, 40, 40, 5, 5, 'FD');
    doc.addImage(assets.logo, assets.logoFormat, pageW / 2 - 17, 23, 34, 34, 'police-logo', 'FAST');
  }

  doc.setTextColor(253, 230, 138);
  drawMixedLine(doc, SYSTEM_DOC_META.organizationAm, pageW / 2, 74, 17, true, 'center');
  doc.setTextColor(245, 158, 11);
  drawMixedLine(doc, SYSTEM_DOC_META.organizationEn.toUpperCase(), pageW / 2, 82, 9.5, true, 'center');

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

  if (assets.commandCenter) {
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(24, 148, pageW - 48, 86, 3, 3, 'D');
    doc.addImage(assets.commandCenter, 'JPEG', 25, 149, pageW - 50, 84, 'cmd-center', 'FAST');
  }

  doc.setFillColor(180, 83, 9);
  doc.roundedRect(36, 248, pageW - 72, 14, 3, 3, 'F');
  doc.setTextColor(254, 243, 199);
  drawMixedLine(doc, SYSTEM_DOC_META.mottoAm, pageW / 2, 257, 11.5, true, 'center');

  doc.setTextColor(148, 163, 184);
  drawMixedLine(doc, `${SYSTEM_DOC_META.centerAm} • ${SYSTEM_DOC_META.version}`, pageW / 2, 275, 9.5, true, 'center');
  drawMixedLine(doc, `Prepared on ${new Date().toISOString().slice(0, 10)}`, pageW / 2, 282, 8.5, false, 'center');

  let pageNumber = 1;
  let cursorY = 34;

  const startNewPage = () => {
    doc.addPage();
    pageNumber += 1;

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageW, 20, 'F');
    doc.setFillColor(217, 119, 6);
    doc.rect(0, 20, pageW, 1.2, 'F');

    if (assets.ethFlag) doc.addImage(assets.ethFlag, 'PNG', 14, 4.5, 15, 9.5, 'eth-flag', 'FAST');
    if (assets.beguFlag) doc.addImage(assets.beguFlag, 'PNG', 31, 4.5, 15, 9.5, 'begu-flag', 'FAST');
    if (assets.logo) doc.addImage(assets.logo, assets.logoFormat, pageW - 26, 3, 13, 13, 'police-logo', 'FAST');

    doc.setTextColor(253, 230, 138);
    drawMixedLine(doc, 'ቤጉ እንግዳ | Begu Engeda — የሲስተም ሙሉ ሰነድ', 52, 11.5, 10.5, true, 'left');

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

    if (section.id === 'usage' && assets.hotelCheckin && assets.mobileAlert) {
      ensureSpace(54);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(marginX, cursorY, 84, 50, 2, 2, 'D');
      doc.addImage(assets.hotelCheckin, 'JPEG', marginX + 1, cursorY + 1, 82, 48, 'hotel-checkin', 'FAST');

      doc.roundedRect(marginX + 90, cursorY, 84, 50, 2, 2, 'D');
      doc.addImage(assets.mobileAlert, 'JPEG', marginX + 91, cursorY + 1, 82, 48, 'mobile-alert', 'FAST');
      cursorY += 56;
    }

    cursorY += 4;
  }

  return doc;
}

export async function generateSystemPdf(
  customLogoUrl?: string | null
): Promise<GeneratedDownloadResult> {
  const [assets, fonts] = await Promise.all([
    loadDocumentVisualAssets(customLogoUrl),
    loadBrowserPdfFonts(),
  ]);
  const doc = buildSystemPdfDoc(assets, fonts);
  const pdfBlob = doc.output('blob');
  const filename = `Begu_Engeda_Full_Documentation_${new Date().toISOString().slice(0, 10)}.pdf`;
  return triggerBlobDownload(pdfBlob, filename);
}

// ============================================================================
// 4. Universal 16:9 Slide Deck PDF Generator (Opens on EVERY Phone Without PPT App)
// ============================================================================

export function buildSlidesPdfDoc(assets: DocumentVisualAssets, fonts: LoadedPdfFonts): jsPDF {
  // 16:9 widescreen landscape PDF (297 x 167 mm) so every phone/tablet/PC opens all visual slides natively
  const w = 297;
  const h = 167;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [w, h], compress: true });
  registerPdfFonts(doc, fonts);

  const drawSlideChrome = (slideNum: string, titleAm: string, subtitleEn: string, dark: boolean) => {
    if (dark) {
      doc.setFillColor(11, 19, 43);
    } else {
      doc.setFillColor(248, 250, 252);
    }
    doc.rect(0, 0, w, h, 'F');

    // Top tricolor strip
    doc.setFillColor(7, 137, 48);
    doc.rect(0, 0, w / 3, 2.5, 'F');
    doc.setFillColor(252, 221, 9);
    doc.rect(w / 3, 0, w / 3, 2.5, 'F');
    doc.setFillColor(218, 18, 26);
    doc.rect((2 * w) / 3, 0, w / 3, 2.5, 'F');

    // Badge
    doc.setFillColor(217, 119, 6);
    doc.roundedRect(12, 7, 14, 12, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    drawMixedLine(doc, slideNum, 19, 15, 11, true, 'center');

    // Title + Subtitle
    doc.setTextColor(dark ? 252 : 15, dark ? 211 : 23, dark ? 77 : 42);
    drawMixedLine(doc, titleAm, 30, 13.5, 15, true, 'left');
    doc.setTextColor(dark ? 148 : 100, dark ? 163 : 116, dark ? 184 : 139);
    drawMixedLine(doc, subtitleEn.toUpperCase(), 30, 19, 8.5, true, 'left');

    // Flags + Logo top-right
    if (assets.ethFlag) doc.addImage(assets.ethFlag, 'PNG', w - 58, 7, 15, 9, 'eth-flag', 'FAST');
    if (assets.beguFlag) doc.addImage(assets.beguFlag, 'PNG', w - 41, 7, 15, 9, 'begu-flag', 'FAST');
    if (assets.logo) doc.addImage(assets.logo, assets.logoFormat, w - 23, 5.5, 13, 13, 'police-logo', 'FAST');

    // Divider
    doc.setDrawColor(dark ? 30 : 226, dark ? 41 : 232, dark ? 59 : 240);
    doc.line(12, 23, w - 12, 23);

    // Footer
    doc.setTextColor(100, 116, 139);
    drawMixedLine(doc, `${SYSTEM_DOC_META.organizationAm} • ቤጉ እንግዳ | Begu Engeda`, 12, h - 6, 8.5, false, 'left');
    drawMixedLine(doc, `Slide ${slideNum}`, w - 12, h - 6, 8.5, true, 'right');
  };

  // SLIDE 1: Cover
  doc.setFillColor(7, 13, 31);
  doc.rect(0, 0, w, h, 'F');
  if (assets.coverBg) {
    doc.addImage(assets.coverBg, 'JPEG', 0, 0, w, h, 'cover-bg', 'FAST');
    doc.setFillColor(7, 13, 31);
  }
  doc.setFillColor(7, 137, 48);
  doc.rect(0, 0, w / 3, 2.8, 'F');
  doc.setFillColor(252, 221, 9);
  doc.rect(w / 3, 0, w / 3, 2.8, 'F');
  doc.setFillColor(218, 18, 26);
  doc.rect((2 * w) / 3, 0, w / 3, 2.8, 'F');

  if (assets.ethFlag) doc.addImage(assets.ethFlag, 'PNG', 14, 10, 30, 18, 'eth-flag', 'FAST');
  if (assets.beguFlag) doc.addImage(assets.beguFlag, 'PNG', w - 44, 10, 30, 18, 'begu-flag', 'FAST');
  if (assets.logo) {
    doc.setFillColor(11, 19, 43);
    doc.setDrawColor(251, 191, 36);
    doc.roundedRect(w / 2 - 17, 12, 34, 34, 4, 4, 'FD');
    doc.addImage(assets.logo, assets.logoFormat, w / 2 - 14.5, 14.5, 29, 29, 'police-logo', 'FAST');
  }

  doc.setFillColor(11, 19, 43);
  doc.roundedRect(36, 49, w - 72, 20, 3, 3, 'F');
  doc.setTextColor(253, 230, 138);
  drawMixedLine(doc, SYSTEM_DOC_META.organizationAm, w / 2, 57, 18, true, 'center');
  doc.setTextColor(245, 158, 11);
  drawMixedLine(doc, SYSTEM_DOC_META.organizationEn.toUpperCase(), w / 2, 65, 10, true, 'center');

  doc.setFillColor(15, 23, 42);
  doc.setDrawColor(217, 119, 6);
  doc.roundedRect(24, 74, w - 48, 44, 4, 4, 'FD');
  doc.setTextColor(255, 255, 255);
  drawMixedLine(doc, 'ቤጉ እንግዳ | BEGU ENGEDA', w / 2, 90, 22, true, 'center');
  doc.setTextColor(252, 211, 77);
  drawMixedLine(doc, 'ዲጂታል የሆቴሎችና የእንግዶች መቆጣጠሪያ ሲስተም — ሙሉ ሰነድ', w / 2, 102, 13.5, true, 'center');
  doc.setTextColor(203, 213, 225);
  drawMixedLine(doc, SYSTEM_DOC_META.subtitleAm, w / 2, 111, 10, false, 'center');

  doc.setFillColor(180, 83, 9);
  doc.roundedRect(w / 2 - 65, 128, 130, 13, 4, 4, 'F');
  doc.setTextColor(254, 243, 199);
  drawMixedLine(doc, SYSTEM_DOC_META.mottoAm, w / 2, 136.5, 11.5, true, 'center');
  doc.setTextColor(203, 213, 225);
  drawMixedLine(doc, `${SYSTEM_DOC_META.centerAm} • ${SYSTEM_DOC_META.version}`, w / 2, 153, 10, true, 'center');

  // Render all 14 structured document sections cleanly onto widescreen presentation slides
  FULL_DOCUMENT_SECTIONS.forEach((sec, idx) => {
    doc.addPage([w, h], 'landscape');
    const dark = idx % 2 === 1;
    drawSlideChrome(sec.number, sec.amharicTitle, sec.englishTitle, dark);

    const hasPhoto = sec.id === 'introduction' || sec.id === 'usage' || sec.id === 'workflow';
    const textBoxW = hasPhoto ? 155 : w - 24;

    doc.setFillColor(dark ? 19 : 255, dark ? 32 : 255, dark ? 67 : 255);
    doc.setDrawColor(dark ? 245 : 203, dark ? 158 : 213, dark ? 11 : 225);
    doc.roundedRect(12, 28, textBoxW, h - 42, 3.5, 3.5, 'FD');

    let y = 37;
    doc.setTextColor(dark ? 251 : 180, dark ? 191 : 83, dark ? 36 : 9);
    drawMixedLine(doc, sec.summary, 18, y, 11, true, 'left');
    y += 8;

    for (const para of sec.paragraphs) {
      const lines = wrapMixedLines(doc, para, textBoxW - 14, 10.5, false);
      for (const line of lines) {
        if (y > h - 20) break;
        doc.setTextColor(dark ? 241 : 30, dark ? 245 : 41, dark ? 249 : 59);
        drawMixedLine(doc, line, 18, y, 10.5, false, 'left');
        y += 5.8;
      }
      y += 2;
    }

    if (sec.bullets) {
      for (const b of sec.bullets) {
        const lines = wrapMixedLines(doc, b, textBoxW - 20, 10, false);
        if (y > h - 20) break;
        doc.setFillColor(217, 119, 6);
        doc.circle(19, y - 1.3, 1.1, 'F');
        for (const line of lines) {
          if (y > h - 20) break;
          doc.setTextColor(dark ? 226 : 51, dark ? 232 : 65, dark ? 240 : 85);
          drawMixedLine(doc, line, 23, y, 10, false, 'left');
          y += 5.4;
        }
        y += 1.5;
      }
    }

    if (hasPhoto) {
      const photoX = 173;
      const photoW = w - photoX - 12;
      if (sec.id === 'introduction' && assets.commandCenter) {
        doc.setDrawColor(217, 119, 6);
        doc.roundedRect(photoX, 28, photoW, 74, 3, 3, 'D');
        doc.addImage(assets.commandCenter, 'JPEG', photoX + 1, 29, photoW - 2, 72, 'cmd-center', 'FAST');
      } else if (sec.id === 'usage' && assets.hotelCheckin) {
        doc.setDrawColor(5, 150, 105);
        doc.roundedRect(photoX, 28, photoW, 74, 3, 3, 'D');
        doc.addImage(assets.hotelCheckin, 'JPEG', photoX + 1, 29, photoW - 2, 72, 'hotel-checkin', 'FAST');
      } else if (sec.id === 'workflow' && assets.mobileAlert) {
        doc.setDrawColor(56, 189, 248);
        doc.roundedRect(photoX, 28, photoW, 74, 3, 3, 'D');
        doc.addImage(assets.mobileAlert, 'JPEG', photoX + 1, 29, photoW - 2, 72, 'mobile-alert', 'FAST');
      }

      doc.setFillColor(15, 23, 42);
      doc.roundedRect(photoX, 106, photoW, 47, 3, 3, 'F');
      doc.setTextColor(251, 191, 36);
      drawMixedLine(doc, 'ቤጉ እንግዳ | BEGU ENGEDA', photoX + photoW / 2, 120, 12, true, 'center');
      doc.setTextColor(226, 232, 240);
      drawMixedLine(doc, SYSTEM_DOC_META.mottoAm, photoX + photoW / 2, 132, 10, false, 'center');
      drawMixedLine(doc, SYSTEM_DOC_META.organizationAm, photoX + photoW / 2, 142, 9.5, true, 'center');
    }
  });

  return doc;
}

export async function generateSlidesPdf(
  customLogoUrl?: string | null
): Promise<GeneratedDownloadResult> {
  const [assets, fonts] = await Promise.all([
    loadDocumentVisualAssets(customLogoUrl),
    loadBrowserPdfFonts(),
  ]);
  const doc = buildSlidesPdfDoc(assets, fonts);
  const pdfBlob = doc.output('blob');
  const filename = `Begu_Engeda_Slides_Deck_${new Date().toISOString().slice(0, 10)}.pdf`;
  return triggerBlobDownload(pdfBlob, filename);
}

