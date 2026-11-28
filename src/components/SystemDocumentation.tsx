import React, { useState, useEffect } from 'react';
import {
  Presentation,
  Download,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Loader2,
  Check,
  Shield,
  BookOpen,
  Award,
  Sparkles,
  ExternalLink,
  Maximize2,
  Minimize2,
  FileSpreadsheet,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FULL_DOCUMENT_SECTIONS,
  SYSTEM_DOC_META,
  SYSTEM_IMAGES,
} from '../lib/systemDocsContent';
import {
  generateSystemPptx,
  generateSystemPdf,
  generateSlidesPdf,
  getEthiopiaFlagDataUrl,
  getBeguFlagDataUrl,
} from '../lib/documentGenerators';
import { cn, isSafeImageSrc } from '../lib/utils';

const STATIC_PPTX_URL = '/docs/Begu_Engeda_Presentation.pptx';
const STATIC_FULL_PDF_URL = '/docs/Begu_Engeda_Full_Documentation.pdf';
const STATIC_SLIDES_PDF_URL = '/docs/Begu_Engeda_Slides_Deck.pdf';

interface SystemDocumentationProps {
  logoUrl?: string | null;
  isFullScreen?: boolean;
  onSetFullScreen?: (next: boolean) => void;
}

interface SlidePreviewData {
  id: string;
  num: string;
  titleAm: string;
  subtitleEn: string;
  variant: 'cover' | 'split-light' | 'dark-cards' | 'goals' | 'compare' | 'workflow' | 'closing';
  image?: string;
  points: string[];
  secondaryPoints?: string[];
}

const SLIDE_PREVIEWS: SlidePreviewData[] = [
  {
    id: 'cover',
    num: '00',
    titleAm: 'ቤጉ እንግዳ | BEGU ENGEDA',
    subtitleEn: 'Benishangul-Gumuz Region Police Commission • Digital Guest Monitoring System',
    variant: 'cover',
    image: SYSTEM_IMAGES.coverBg,
    points: [
      'የቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን ዲጂታል የሆቴሎችና የእንግዶች መቆጣጠሪያ ሲስተም',
      SYSTEM_DOC_META.mottoAm,
    ],
  },
  {
    id: 'intro',
    num: '01',
    titleAm: 'ርዕስ እና መግቢያ',
    subtitleEn: 'System Title & Executive Introduction',
    variant: 'split-light',
    image: SYSTEM_IMAGES.commandCenter,
    points: [
      'በክልሉ ውስጥ በሆቴሎች፣ በፔንሲዮኖችና በአልጋ ቤቶች የሚያርፉ እንግዶችን መረጃ በዘመናዊ ቴክኖሎጂ መቆጣጠር ወቅታዊ ተግባር ነው።',
      '«ቤጉ እንግዳ» በሁሉም ስልኮችና ኮምፒውተሮች ላይ በፍጥነት በመስራት በሆቴሎችና በፖሊስ መዋቅር መካከል ቀጥተኛ የመረጃ ድልድይ ይፈጥራል።',
    ],
  },
  {
    id: 'naming-baseline',
    num: '02',
    titleAm: 'ስያሜ እና መነሻ ሁኔታ',
    subtitleEn: 'Identity, Motto & Baseline Context',
    variant: 'dark-cards',
    points: [
      '«ቤጉ» — የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን ይፋዊ ዲጂታል መገለጫ',
      '«እንግዳ» — እንግዶችን በክብር መቀበልና ደህንነታቸውን በኃላፊነት መጠበቅ',
    ],
    secondaryPoints: [
      'ቀድሞ ሁሉም ሆቴሎች በወረቀት ደብተር ይመዘግቡ ነበር',
      'ፖሊስ መረጃ ለማግኘት በየሆቴሉ በአካል መዞር ግድ ይለው ነበር',
    ],
  },
  {
    id: 'goals',
    num: '03',
    titleAm: 'አላማ እና ስትራቴጂካዊ ግብ',
    subtitleEn: 'Objectives & Measurable Goals',
    variant: 'goals',
    points: [
      '100% ዲጂታል የሆቴል እንግዶች ምዝገባና የተጠበቀ መረጃ',
      'ከ3 ሰከንድ ባነሰ ጊዜ ሪፖርት በቀጥታ ለሚመለከተው ፖሊስ መድረስ',
      'ተፈላጊ ሰው ሲገባ ወዲያውኑ ቀይ ማስጠንቀቂያና ድምፅ መስጠት',
      'በየቀኑ የተሰበሰበ ትንተናና ግራፍ ከቀበሌ እስከ ክልል ማቅረብ',
    ],
  },
  {
    id: 'problems-solutions',
    num: '04',
    titleAm: 'የነበሩ ችግሮች እና ሲስተሙ የሚፈታው ችግር',
    subtitleEn: 'Legacy Challenges vs Begu Engeda Solutions',
    variant: 'compare',
    points: [
      'ሪፖርቶች በአካል እስኪሰበሰቡ መዘግየትና መረጃ መጥፋት',
      'በእጅ የተጻፈ ጽሑፍ አለመነበብና የመታወቂያ ፎቶ አለመኖር',
      'ተፈላጊ ተጠርጣሪዎችን በጊዜ መለየት አለመቻል',
    ],
    secondaryPoints: [
      'በሰከንዶች ውስጥ መረጃና መታወቂያ ፎቶ መድረስ',
      'ራስ-ሰር የተፈላጊዎች ማመሳከሪያና ቀጥታ ማንቂያ',
      'በየቀኑ የተሰበሰቡ ሪፖርቶችና ክሊክ የሚደረግ ላይቭ ሰንጠረዥ',
    ],
  },
  {
    id: 'workflow',
    num: '05',
    titleAm: 'አሰራሩ እና ተዋረዳዊ አድራሻ ራውቲንግ',
    subtitleEn: 'Architecture & Jurisdiction Routing',
    variant: 'workflow',
    points: [
      '1. ሪሴፕሽን፦ መረጃ + የመታወቂያ ፎቶ (<160KB compression)',
      '2. የደህንነት ሕጎች፦ Zero-Trust Firestore Security Rules ማረጋገጫ',
      '3. አድራሻ ማዛመድ፦ ክልል -> ዞን/ከተማ -> ወረዳ -> ቀበሌ (01-10 + Custom)',
      '4. ላይቭ ፖሊስ ማዕከል፦ ለአድሚን ሁሉም፤ ለፖሊስ በራሱ ክልል ብቻ',
    ],
  },
  {
    id: 'usage-reception',
    num: '06',
    titleAm: 'አጠቃቀሙ — ሪሴፕሽን እና ፖሊስ መኮንኖች',
    subtitleEn: 'Receptionists, Local Police & Admin Guide',
    variant: 'split-light',
    image: SYSTEM_IMAGES.hotelCheckin,
    points: [
      'ሪሴፕሽን፦ በትክክለኛ አድራሻ መመዝገብ እና የእንግዳ መረጃ ከመታወቂያ ፎቶ ጋር በካሜራ መላክ።',
      'ፖሊስ እና አድሚን፦ ቀጥታ ማንቂያ መቀበል፣ በላይቭ ሰንጠረዥ ክሊክ አድርጎ ማየት፣ በስም/ቀን/መታወቂያ መፈለግ፣ እና ለተጠቃሚዎች የይለፍ ቃል እገዛ መስጠት።',
    ],
  },
  {
    id: 'mobile-benefits',
    num: '07',
    titleAm: 'ጥቅሙ፣ ማቴሪያል፣ ደህንነት እና የወደፊት እቅድ',
    subtitleEn: 'Benefits, Materials, Security & Roadmap',
    variant: 'split-light',
    image: SYSTEM_IMAGES.mobileAlert,
    points: [
      'ማቴሪያል፦ ስማርት ስልክ/ኮምፒውተር፣ 3G/4G ኢንተርኔት፣ Power Bank እና የ1 ሰዓት ስልጠና።',
      'ደህንነትና ተጨማሪ፦ ጠንካራ የመዳረሻ ቁጥጥር፣ Fayda ID/OCR እና Offline Sync የቀጣይ ምዕራፍ እቅድ።',
    ],
  },
  {
    id: 'conclusion',
    num: '08',
    titleAm: 'ማጠቃለያ / CONCLUSION',
    subtitleEn: SYSTEM_DOC_META.organizationEn,
    variant: 'closing',
    image: SYSTEM_IMAGES.coverBg,
    points: [
      '«ቤጉ እንግዳ» የክልላችንን ሰላም፣ የእንግዶችን ደህንነትና የቴክኖሎጂ ሽግግር የሚያረጋግጥ ስትራቴጂካዊ ሲስተም ነው።',
      SYSTEM_DOC_META.mottoAm,
    ],
  },
];

export const SystemDocumentation: React.FC<SystemDocumentationProps> = ({
  logoUrl,
  isFullScreen: controlledFullScreen,
  onSetFullScreen,
}) => {
  const [viewMode, setViewMode] = useState<'slides' | 'document'>('slides');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [internalFullScreen, setInternalFullScreen] = useState(false);
  const isFullScreen = controlledFullScreen !== undefined ? controlledFullScreen : internalFullScreen;
  const setIsFullScreen = (updater: boolean | ((prev: boolean) => boolean)) => {
    const nextVal = typeof updater === 'function' ? updater(isFullScreen) : updater;
    if (onSetFullScreen) {
      onSetFullScreen(nextVal);
    } else {
      setInternalFullScreen(nextVal);
    }
  };
  const [exportingPptx, setExportingPptx] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingSlidesPdf, setExportingSlidesPdf] = useState(false);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastDownload, setLastDownload] = useState<{ url: string; filename: string; isPdf?: boolean } | null>(null);

  const ethFlag = getEthiopiaFlagDataUrl();
  const beguFlag = getBeguFlagDataUrl();
  const hasCustomLogo = isSafeImageSrc(logoUrl);
  const activeLogo = hasCustomLogo ? logoUrl! : SYSTEM_IMAGES.emblemFallback;

  useEffect(() => {
    if (!isAutoPlaying || viewMode !== 'slides') return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % SLIDE_PREVIEWS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isAutoPlaying, viewMode]);

  useEffect(() => {
    if (viewMode !== 'slides') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullScreen && !onSetFullScreen) {
        setIsFullScreen(false);
      } else if (isFullScreen && e.key === 'ArrowRight') {
        setCurrentSlide((prev) => (prev + 1) % SLIDE_PREVIEWS.length);
      } else if (isFullScreen && e.key === 'ArrowLeft') {
        setCurrentSlide((prev) => (prev - 1 + SLIDE_PREVIEWS.length) % SLIDE_PREVIEWS.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, isFullScreen, onSetFullScreen]);

  const triggerStaticDownload = (url: string, filename: string, isPdf = false) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setLastDownload({ url, filename, isPdf });
  };

  const handleDownloadPptx = async () => {
    try {
      setExportingPptx(true);
      setExportSuccess(null);
      setExportError(null);
      if (!hasCustomLogo) {
        triggerStaticDownload(STATIC_PPTX_URL, 'Begu_Engeda_Presentation.pptx', false);
        setExportSuccess('የፓወርፖይንት ሰነድ (.pptx — 14 ስላይዶች ከአኒሜሽን፣ ከባንዲራዎችና ከሎጎ ጋር) በመውረድ ላይ ነው!');
      } else {
        const res = await generateSystemPptx(logoUrl);
        setLastDownload({ url: res.url, filename: res.filename, isPdf: false });
        setExportSuccess(`የፓወርፖይንት ሰነድ (${res.sizeKb} KB) በተሳካ ሁኔታ ተዘጋጅቷል!`);
      }
    } catch (err) {
      console.error('PPTX export error:', err);
      setExportError('PPTX ማውረድ አልተቻለም። ከታች ያለውን ቀጥታ መክፈቻ ይጠቀሙ።');
      setLastDownload({ url: STATIC_PPTX_URL, filename: 'Begu_Engeda_Presentation.pptx', isPdf: false });
    } finally {
      setExportingPptx(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setExportingPdf(true);
      setExportSuccess(null);
      setExportError(null);
      if (!hasCustomLogo) {
        triggerStaticDownload(STATIC_FULL_PDF_URL, 'Begu_Engeda_Full_Documentation.pdf', true);
        setExportSuccess('ሙሉ የ14 ክፍሎች የአማርኛ PDF ሰነድ በመውረድ ላይ ነው! (በማንኛውም ስልክ ይከፍታል)');
      } else {
        const res = await generateSystemPdf(logoUrl);
        setLastDownload({ url: res.url, filename: res.filename, isPdf: true });
        setExportSuccess(`ሙሉ የሲስተም PDF ሰነድ (${res.sizeKb} KB) ተዘጋጅቷል!`);
      }
    } catch (err) {
      console.error('PDF export error:', err);
      setExportError('PDF ማውረድ አልተቻለም። ከታች ያለውን ቀጥታ መክፈቻ ይጠቀሙ።');
      setLastDownload({ url: STATIC_FULL_PDF_URL, filename: 'Begu_Engeda_Full_Documentation.pdf', isPdf: true });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDownloadSlidesPdf = async () => {
    try {
      setExportingSlidesPdf(true);
      setExportSuccess(null);
      setExportError(null);
      if (!hasCustomLogo) {
        triggerStaticDownload(STATIC_SLIDES_PDF_URL, 'Begu_Engeda_Slides_Deck.pdf', true);
        setExportSuccess('የስላይዶች PDF (PowerPoint ባይኖርም በሁሉም ስልክ የሚከፍት) በመውረድ ላይ ነው!');
      } else {
        const res = await generateSlidesPdf(logoUrl);
        setLastDownload({ url: res.url, filename: res.filename, isPdf: true });
        setExportSuccess(`የስላይዶች PDF (${res.sizeKb} KB) ተዘጋጅቷል!`);
      }
    } catch (err) {
      console.error('Slides PDF export error:', err);
      setExportError('Slides PDF ማውረድ አልተቻለም። ከታች ያለውን ቀጥታ መክፈቻ ይጠቀሙ።');
      setLastDownload({ url: STATIC_SLIDES_PDF_URL, filename: 'Begu_Engeda_Slides_Deck.pdf', isPdf: true });
    } finally {
      setExportingSlidesPdf(false);
    }
  };

  const slide = SLIDE_PREVIEWS[currentSlide];

  return (
    <div className="space-y-6">
      {/* Executive Header with Flags, Police Logo & Download Controls */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 rounded-3xl p-5 sm:p-7 text-white border border-amber-500/30 shadow-xl relative overflow-hidden">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5 relative z-10">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-950 border-2 border-amber-400/60 flex items-center justify-center overflow-hidden shrink-0 shadow-lg p-1">
              <img
                src={activeLogo}
                alt="Police Commission Logo"
                className="w-full h-full object-contain rounded-xl"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                {ethFlag && (
                  <img
                    src={ethFlag}
                    alt="Ethiopia Flag"
                    className="w-7 h-4.5 rounded-xs object-cover border border-white/30 shadow-xs"
                    referrerPolicy="no-referrer"
                  />
                )}
                {beguFlag && (
                  <img
                    src={beguFlag}
                    alt="Benishangul-Gumuz Flag"
                    className="w-7 h-4.5 rounded-xs object-cover border border-white/30 shadow-xs"
                    referrerPolicy="no-referrer"
                  />
                )}
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                  Official System Documentation • PPT & PDF
                </span>
              </div>
              <h3 className="text-lg sm:text-2xl font-black text-white leading-tight">
                አጠቃላይ የሲስተም ሰነድ እና ፕረዘንቴሽን (PPT & PDF)
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                ርዕስ፣ መግቢያ፣ አላማ፣ ግብ፣ ስያሜ፣ መነሻ ሁኔታ፣ ችግሮች፣ መፍትሔ፣ አጠቃቀም፣ አሰራር፣ ጥቅም፣ ማቴሪያልና ማጠቃለያ
              </p>
            </div>
          </div>

          {/* Primary Export Buttons */}
          <div className="flex flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPptx}
              disabled={exportingPptx}
              className="flex-1 sm:flex-none flex items-center justify-center px-4 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 rounded-2xl font-black text-xs sm:text-sm shadow-lg shadow-amber-500/25 transition active:scale-[0.98] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exportingPptx ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Presentation className="w-4 h-4 mr-2" />
              )}
              {exportingPptx ? 'በመዘጋጀት ላይ...' : 'Download PPT (.pptx)'}
            </button>

            <button
              type="button"
              onClick={handleDownloadSlidesPdf}
              disabled={exportingSlidesPdf}
              className="flex-1 sm:flex-none flex items-center justify-center px-4 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-2xl font-black text-xs sm:text-sm shadow-lg transition active:scale-[0.98] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              title="PowerPoint ባይኖርም በሁሉም ስልክ የሚከፍት የስላይዶች PDF"
            >
              {exportingSlidesPdf ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 mr-2" />
              )}
              {exportingSlidesPdf ? 'በመዘጋጀት ላይ...' : 'Slides PDF (ለሁሉም ስልክ)'}
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="flex-1 sm:flex-none flex items-center justify-center px-4 py-3 bg-white hover:bg-slate-100 text-slate-900 rounded-2xl font-black text-xs sm:text-sm shadow-lg transition active:scale-[0.98] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exportingPdf ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin text-amber-600" />
              ) : (
                <Download className="w-4 h-4 mr-2 text-rose-600" />
              )}
              {exportingPdf ? 'በመዘጋጀት ላይ...' : 'Full Doc PDF (.pdf)'}
            </button>
          </div>
        </div>

        {/* Universal Direct-Link Fallback Helper (guarantees opening on all phones / WebViews / iFrames) */}
        <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 relative z-10 text-xs">
          <p className="text-slate-300 font-medium">
            ስልክዎ ላይ PowerPoint አፕ ከሌለ <strong className="text-emerald-300">«Slides PDF (ለሁሉም ስልክ)»</strong> ወይም <strong className="text-white">«Full Doc PDF»</strong> በቀጥታ ይከፍታል።
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={STATIC_PPTX_URL}
              download="Begu_Engeda_Presentation.pptx"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 font-bold transition whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Direct PPTX
            </a>
            <a
              href={STATIC_SLIDES_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-300 font-bold transition whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Slides PDF
            </a>
            <a
              href={STATIC_FULL_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Full PDF
            </a>
          </div>
        </div>

        {exportSuccess && (
          <div className="mt-4 p-3.5 bg-emerald-500/20 border border-emerald-400/50 rounded-2xl text-emerald-100 text-xs font-bold flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{exportSuccess}</span>
            </div>
            {lastDownload && (
              <div className="flex items-center gap-2">
                <a
                  href={lastDownload.url}
                  download={lastDownload.filename}
                  className="px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-black hover:bg-emerald-300 transition whitespace-nowrap"
                >
                  ዳግም አውርድ / Save File
                </a>
                {lastDownload.isPdf && (
                  <a
                    href={lastDownload.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-white/15 text-white font-black hover:bg-white/25 transition whitespace-nowrap"
                  >
                    በብራውዘር ክፈት / Open
                  </a>
                )}
              </div>
            )}
          </div>
        )}
        {exportError && (
          <div className="mt-4 p-3.5 bg-rose-500/20 border border-rose-400/50 rounded-2xl text-rose-100 text-xs font-bold flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-rose-300 shrink-0" />
              <span>{exportError}</span>
            </div>
            {lastDownload && (
              <a
                href={lastDownload.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-white text-slate-900 font-black whitespace-nowrap"
              >
                በቀጥታ ክፈት / Open Direct
              </a>
            )}
          </div>
        )}
      </div>

      {/* View Switcher: Interactive Animated PPT Slides vs Complete Document */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('slides')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-extrabold transition flex items-center gap-2 whitespace-nowrap shrink-0',
              viewMode === 'slides'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Presentation className="w-4 h-4 text-amber-500" />
            የPPT ስላይዶች እይታ (Animated Slides)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('document')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-extrabold transition flex items-center gap-2 whitespace-nowrap shrink-0',
              viewMode === 'document'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <BookOpen className="w-4 h-4 text-amber-500" />
            ሙሉ ሰነድ ንባብ (14 Sections)
          </button>
        </div>

        <p className="text-xs text-slate-500 font-semibold flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          የወረደው PPTX በ14 ስላይዶች፣ በPowerPoint አኒሜሽን፣ በሎጎና በባንዲራዎች የተገነባ ነው።
        </p>
      </div>

      {viewMode === 'slides' ? (
        <div
          className={cn(
            isFullScreen
              ? 'fixed inset-0 z-[120] bg-slate-950 p-3 sm:p-6 flex flex-col justify-between gap-4 overflow-y-auto'
              : 'bg-white rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-5'
          )}
        >
          {/* Animated 16:9 Presentation Stage */}
          <div
            className={cn(
              'relative rounded-2xl overflow-hidden border shadow-xl bg-slate-950',
              isFullScreen
                ? 'flex-1 min-h-[420px] sm:min-h-[540px] border-amber-500/40 flex flex-col'
                : 'border-slate-300 min-h-[380px] sm:min-h-[460px]'
            )}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={slide.id}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.38 }}
                className={cn(
                  'w-full h-full flex flex-col justify-between relative p-5 sm:p-8',
                  isFullScreen ? 'flex-1 min-h-[420px] sm:min-h-[540px]' : 'min-h-[380px] sm:min-h-[460px]',
                  slide.variant === 'cover' || slide.variant === 'closing'
                    ? 'text-white bg-slate-950'
                    : slide.variant === 'dark-cards' || slide.variant === 'workflow'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 text-slate-900'
                )}
              >
                {/* Cover / Closing full background photo */}
                {(slide.variant === 'cover' || slide.variant === 'closing') && slide.image && (
                  <img
                    src={slide.image}
                    alt="Presentation Backdrop"
                    className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
                    referrerPolicy="no-referrer"
                  />
                )}

                {/* Top Ethiopian tricolor strip */}
                <div className="absolute top-0 inset-x-0 h-1.5 flex">
                  <div className="flex-1 bg-emerald-600" />
                  <div className="flex-1 bg-yellow-400" />
                  <div className="flex-1 bg-red-600" />
                </div>

                {/* Slide Top Header with Flags & Logo */}
                <div className="relative z-10 flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-black tabular-nums shrink-0">
                      {slide.num}
                    </span>
                    <div className="min-w-0">
                      <h4
                        className={cn(
                          'text-base sm:text-xl font-black truncate',
                          slide.variant === 'cover' ||
                            slide.variant === 'closing' ||
                            slide.variant === 'dark-cards' ||
                            slide.variant === 'workflow'
                            ? 'text-amber-300'
                            : 'text-slate-900'
                        )}
                      >
                        {slide.titleAm}
                      </h4>
                      <p
                        className={cn(
                          'text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate',
                          slide.variant === 'cover' ||
                            slide.variant === 'closing' ||
                            slide.variant === 'dark-cards' ||
                            slide.variant === 'workflow'
                            ? 'text-slate-300'
                            : 'text-slate-500'
                        )}
                      >
                        {slide.subtitleEn}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {ethFlag && (
                      <img
                        src={ethFlag}
                        alt="Ethiopia"
                        className="w-7 h-4.5 sm:w-9 sm:h-5.5 rounded-xs border border-white/30 object-cover"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    {beguFlag && (
                      <img
                        src={beguFlag}
                        alt="Benishangul-Gumuz"
                        className="w-7 h-4.5 sm:w-9 sm:h-5.5 rounded-xs border border-white/30 object-cover"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <img
                      src={activeLogo}
                      alt="Police Logo"
                      className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-950/90 border border-amber-400/50 p-0.5 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>

                {/* Slide Body Content */}
                <div className="relative z-10 my-auto py-4">
                  {slide.variant === 'cover' || slide.variant === 'closing' ? (
                    <div className="text-center max-w-3xl mx-auto space-y-4">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-2xl bg-slate-950/90 border-2 border-amber-400 p-1.5 shadow-2xl">
                        <img
                          src={activeLogo}
                          alt="Police Crest"
                          className="w-full h-full object-contain rounded-xl"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <h2 className="text-xl sm:text-3xl font-black text-white">
                        {slide.titleAm}
                      </h2>
                      <p className="text-sm sm:text-base text-amber-200 font-bold leading-relaxed">
                        {slide.points[0]}
                      </p>
                      <div className="inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs sm:text-sm font-black">
                        <Award className="w-4 h-4 text-amber-400" />
                        <span>{slide.points[1]}</span>
                      </div>
                    </div>
                  ) : slide.variant === 'split-light' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                      <div className="space-y-3">
                        {slide.points.map((pt, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.12 * (i + 1) }}
                            className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs text-xs sm:text-sm text-slate-800 font-semibold leading-relaxed"
                          >
                            {pt}
                          </motion.div>
                        ))}
                      </div>
                      {slide.image && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.2 }}
                          className="rounded-2xl overflow-hidden border-2 border-amber-500/40 shadow-lg aspect-[4/3] bg-slate-900"
                        >
                          <img
                            src={slide.image}
                            alt={slide.titleAm}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </motion.div>
                      )}
                    </div>
                  ) : slide.variant === 'compare' || slide.variant === 'dark-cards' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div
                        className={cn(
                          'p-4 sm:p-5 rounded-2xl border space-y-2.5',
                          slide.variant === 'compare'
                            ? 'bg-rose-50 border-rose-200 text-rose-950'
                            : 'bg-slate-800/80 border-amber-500/40 text-slate-100'
                        )}
                      >
                        <p className="text-xs font-black uppercase tracking-wider text-amber-500">
                          {slide.variant === 'compare' ? 'የነበሩ ችግሮች (Before)' : 'ስያሜ (Begu Engeda)'}
                        </p>
                        {slide.points.map((pt, i) => (
                          <p key={i} className="text-xs sm:text-sm font-semibold leading-relaxed">
                            • {pt}
                          </p>
                        ))}
                      </div>
                      <div
                        className={cn(
                          'p-4 sm:p-5 rounded-2xl border space-y-2.5',
                          slide.variant === 'compare'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : 'bg-slate-800/80 border-emerald-500/40 text-slate-100'
                        )}
                      >
                        <p className="text-xs font-black uppercase tracking-wider text-emerald-500">
                          {slide.variant === 'compare' ? 'ሲስተሙ የሚፈታው (After)' : 'መነሻ ሁኔታ (Baseline)'}
                        </p>
                        {(slide.secondaryPoints || []).map((pt, i) => (
                          <p key={i} className="text-xs sm:text-sm font-semibold leading-relaxed">
                            • {pt}
                          </p>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {slide.points.map((pt, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.1 * (i + 1) }}
                          className={cn(
                            'p-4 rounded-2xl border text-xs sm:text-sm font-bold leading-relaxed',
                            slide.variant === 'workflow'
                              ? 'bg-slate-800/90 border-slate-700 text-slate-100'
                              : 'bg-white border-slate-200 text-slate-800 shadow-xs'
                          )}
                        >
                          {pt}
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Slide Footer */}
                <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold opacity-75 pt-2 border-t border-current/15">
                  <span>{SYSTEM_DOC_META.organizationAm}</span>
                  <span className="tabular-nums">
                    Slide {currentSlide + 1} / {SLIDE_PREVIEWS.length}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Slide Navigation Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCurrentSlide((prev) => (prev - 1 + SLIDE_PREVIEWS.length) % SLIDE_PREVIEWS.length)
                }
                className={cn(
                  'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer',
                  isFullScreen
                    ? 'bg-slate-800 hover:bg-slate-700 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                )}
              >
                <ChevronLeft className="w-4 h-4" />
                ቀዳሚ / Prev
              </button>
              <button
                type="button"
                onClick={() => setIsAutoPlaying((prev) => !prev)}
                className={cn(
                  'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer',
                  isAutoPlaying
                    ? 'bg-amber-600 text-white'
                    : isFullScreen
                      ? 'bg-slate-800 text-white hover:bg-slate-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                )}
              >
                {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isAutoPlaying ? 'Pause' : 'Auto Play'}
              </button>
              <button
                type="button"
                onClick={() => setCurrentSlide((prev) => (prev + 1) % SLIDE_PREVIEWS.length)}
                className={cn(
                  'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer',
                  isFullScreen
                    ? 'bg-slate-800 hover:bg-slate-700 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                )}
              >
                ቀጣይ / Next
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsFullScreen((prev) => !prev)}
                className={cn(
                  'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer',
                  isFullScreen
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                )}
              >
                {isFullScreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    ዝጋ / Exit Full
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    Full Screen
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {SLIDE_PREVIEWS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentSlide(idx)}
                  className={cn(
                    'h-2.5 rounded-full transition-all cursor-pointer',
                    currentSlide === idx
                      ? 'w-7 bg-amber-500'
                      : isFullScreen
                        ? 'w-2.5 bg-slate-700 hover:bg-slate-500'
                        : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                  )}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Complete 14-Section Written Documentation View */
        <div className="space-y-4">
          {FULL_DOCUMENT_SECTIONS.map((sec) => (
            <div
              key={sec.id}
              className="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-5 sm:p-7 space-y-4"
            >
              <div className="flex items-start sm:items-center gap-3.5 pb-3 border-b border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-amber-600 text-white font-black text-sm flex items-center justify-center shrink-0 tabular-nums shadow-xs">
                  {sec.number}
                </div>
                <div className="min-w-0">
                  <h4 className="text-base sm:text-lg font-black text-slate-900">
                    {sec.amharicTitle}{' '}
                    <span className="text-slate-400 font-bold text-xs sm:text-sm">
                      ({sec.englishTitle})
                    </span>
                  </h4>
                  <p className="text-xs text-slate-500 font-medium">{sec.summary}</p>
                </div>
              </div>

              <div className="space-y-3">
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm text-slate-700 leading-relaxed font-medium">
                    {p}
                  </p>
                ))}
              </div>

              {sec.bullets && sec.bullets.length > 0 && (
                <ul className="space-y-2.5 pt-1">
                  {sec.bullets.map((b, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-slate-800 bg-slate-50/80 border border-slate-200/70 rounded-2xl p-3.5 font-medium leading-relaxed"
                    >
                      <Shield className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}

              {sec.id === 'usage' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-900">
                    <img
                      src={SYSTEM_IMAGES.hotelCheckin}
                      alt="Hotel Digital Check-in"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-900">
                    <img
                      src={SYSTEM_IMAGES.mobileAlert}
                      alt="Police Mobile Alert"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
