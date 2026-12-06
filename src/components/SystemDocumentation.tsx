import React, { useState, useEffect, useCallback } from 'react';
import PptxGenJS from 'pptxgenjs';
import { useSystem } from '../context/SystemContext.tsx';
import slideBgUrl from '../assets/images/armory_slide_bg_1796568304353.jpg';
import {
  Printer,
  FileText,
  CheckCircle2,
  Award,
  Target,
  Eye,
  Compass,
  Cpu,
  Users,
  HardDrive,
  Bookmark,
  ArrowLeft,
  Presentation,
  Download,
  ChevronLeft,
  ChevronRight,
  Warehouse,
  Send,
  Link2,
  Flame,
  FolderOpen,
  Maximize2,
  Minimize2,
} from 'lucide-react';

interface SystemDocumentationProps {
  onBack?: () => void;
}

interface SlideItem {
  id: number;
  badge: string;
  title: string;
  subtitle: string;
  layout: 'cover' | 'two-col' | 'cards' | 'flow' | 'summary';
  bullets?: string[];
  leftTitle?: string;
  leftItems?: string[];
  rightTitle?: string;
  rightItems?: string[];
  cards?: { heading: string; text: string; accent?: 'gold' | 'emerald' | 'blue' | 'rose' }[];
  steps?: { num: string; title: string; desc: string }[];
  footerNote?: string;
}

const ARMORY_SLIDES: SlideItem[] = [
  {
    id: 1,
    badge: 'ኦፊሴላዊ የፓወር ፖይንት ሰነድ • ስሪት 3.0',
    title: 'የኮሚሽኑ ጦር መሳሪያ ግምጃ ቤት፣ ምዝገባ እና ቁጥጥር ሲስተም',
    subtitle: 'የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት — ከወንጀል መከላከል ፈቃድ ሲስተም ጋር የተናበበ ዲጂታል መድረክ',
    layout: 'cover',
    footerNote: 'በቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን ቴክኖሎጂ ማስፋፊያ እና መረጃ ማዕከል የተዘጋጀ • አሶሳ',
  },
  {
    id: 2,
    badge: 'ክፍል 1 • መግቢያ (Introduction)',
    title: 'የግምጃ ቤት ቁጥጥር ለምን አስፈለገ?',
    subtitle: 'የመንግስትና የኮሚሽኑ ንብረት የሆኑ መሳሪያዎችን ከግዥና ገቢ እስከ ወጪ እና ቁጥጥር በዘመናዊ ቴክኖሎጂ መያዝ',
    layout: 'cards',
    cards: [
      {
        heading: 'የኮሚሽኑ ንብረት ጥበቃ',
        text: 'በዋናውና በዞን ግምጃ ቤቶች የሚገኙ ክላሽንኮቭ፣ ብሬን፣ ዲሽቃ፣ ስናይፐር እና ሽጉጦች በንምራ ቁጥር እና በመዝገብ ቁጥር ተደራጅተው ይያዛሉ።',
        accent: 'gold',
      },
      {
        heading: 'የጥይትና ካርታ ሚዛን',
        text: 'በስቶር ያለና ወጪ የሆነ ጥይት፣ ካርታ እና ተጨማሪ ዕቃዎች በካሊበር ተለይተው ራስ-ሰር ሚዛናቸው ይሰላል።',
        accent: 'emerald',
      },
      {
        heading: 'የሃላፊ ፊርማና ማጽደቅ',
        text: 'ማንኛውም መሳሪያ ከስቶር ሲወጣ የግምጃ ቤት አድሚን ፎርም ሞልቶ ከፈረመ በኋላ የግዥና ንብረት አስተዳደር ሃላፊ ሲያጸድቅ ብቻ ወጪ ይሆናል።',
        accent: 'blue',
      },
      {
        heading: 'ከወንጀል መከላከል ጋር መናበብ',
        text: 'የጠፋ፣ የተሰረቀ፣ ያለፈቃድ ከስቶር የወጣ ወይም ከሃይል የተቀነሰ መሳሪያ ፈቃድ ለማውጣት ሲመጣ ሲስተሙ በራስ-ሰር ያጋልጣል።',
        accent: 'rose',
      },
    ],
  },
  {
    id: 3,
    badge: 'ክፍል 2 • ራዕይ፣ አላማ እና ግቦች',
    title: 'የሲስተሙ ስትራቴጂካዊ ራዕይ እና ግቦች',
    subtitle: 'የመንግስት ጦር መሳሪያ ስርጭትና ክምችት 100% ግልጽና ቁጥጥር የሚደረግበት እንዲሆን ማድረግ',
    layout: 'two-col',
    leftTitle: 'ራዕይ እና ዋና አላማ',
    leftItems: [
      'ራዕይ፡ እያንዳንዱ የኮሚሽኑ ጦር መሳሪያና ጥይት ከግምጃ ቤት እስከ ባለመሳሪያው እጅ ድረስ በአንድ ዲጂታል ቋት ውስጥ ተመዝግቦ ሰላምን ማረጋገጥ።',
      'አላማ፡ በግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት የሚከናወነውን የገቢ፣ የወጪ፣ የጥገና እና የክምችት ቁጥጥር ከወረቀት ወደ 100% ዲጂታል ማሸጋገር።',
      'ግልጽ የሃላፊነት ሰንሰለት (Accountability) በዲጂታል ፊርማ ማረጋገጥ።',
    ],
    rightTitle: 'ዝርዝር የአፈጻጸም ግቦች',
    rightItems: [
      'በስቶር ያሉ፣ በሰው እጅ ያሉ፣ የተበላሹ፣ የተሰረቁ/የጠፉ እና ከሃይል የተቀነሱ መሳሪያዎችን በግልጽ መለየት።',
      'ያለፈቃድ ከስቶር የወጣ ወይም የተሰረቀ መሳሪያ ፈቃድ እንዳይሰጠው በሁለቱም ሲስተሞች ማገድ።',
      'በስራ ላይ የተተኮሰ ጥይት (Duty Shots) ከተረካቢው ቀንሶ ታሪኩን ማስቀመጥ።',
      'ፈጣን ፍለጋ፣ የፎልደር ሪፖርቶች እና የንምራ ቁጥር ማረጋገጫ መስጠት።',
    ],
  },
  {
    id: 4,
    badge: 'ክፍል 3 • ችግሮች እና የሲስተሙ መፍትሄ',
    title: 'ቀደም ሲል የነበሩ ችግሮች vs የዚህ ሲስተም መፍትሄ',
    subtitle: 'በወረቀት መዝገብ እና ባልተገናኙ ስርዓቶች ምክንያት ይፈጠሩ የነበሩ ክፍተቶችን ሙሉ በሙሉ መፍታት',
    layout: 'two-col',
    leftTitle: 'ቀደም ሲል የነበሩ ችግሮች',
    leftItems: [
      'የወረቀት ቢን ካርድ (Bin Card) መጥፋት፣ መቀደድ እና የቆጠራ ስህተት መፈጠር።',
      'የተሰረቀ ወይም በስቶር መኖር የነበረበት የመንግስት መሳሪያ ለሌላ ሰው በግል ፈቃድ እንዳይወጣበት ማረጋገጫ አለመኖሩ።',
      'ከስቶር ወጪ ሲሆን የሃላፊው ፈቃድና ፊርማ ከመዝጋቢው ጋር በቅጽበት አለመተሳሰሩ።',
      'በስራ ላይ የተተኮሰ ጥይትና ከሃይል የተቀነሰ መሳሪያ ሚዛን ተበታትኖ መቅረቱ።',
    ],
    rightTitle: 'ሲስተሙ ያመጣቸው መፍትሄዎች',
    rightItems: [
      'የተማከለ የክላውድ ዳታቤዝ (Firebase Cloud) ከሙሉ የእንቅስቃሴ ታሪክ (Audit Trail) ጋር።',
      'በሁለቱ ሲስተሞች መካከል በቀጥታ የሚናበብ የንምራ ፍተሻ — የተሰረቀ ወይም በስቶር ያለ መሳሪያ ሲገኝ ቀይ ማስጠንቀቂያ ("ተይዞ ለኮሚሽኑ ይመለስ") ይሰጣል።',
      'በግምጃ ቤት አድሚን ፊርማ ተሞልቶ በግዥና ንብረት ሃላፊ ሲጸድቅ ብቻ ወጪ የሚያደርግ ቁጥጥር።',
      'የተተኮሰ ጥይትና ከሃይል የተቀነሰ መሳሪያ በቀጥታ ከክምችት ላይ ተቀንሶ ይመዘገባል።',
    ],
  },
  {
    id: 5,
    badge: 'ክፍል 4 • የመሳሪያ ገቢ እና ግምጃ ቤት አያያዝ',
    title: 'ወደ ግምጃ ቤት ገቢ አመዘጋገብ እና የመሳሪያ ምድቦች',
    subtitle: 'እያንዳንዱ መሳሪያ በምን ምክንያት ወደ ግምጃ ቤት እንደገባ እና ወቅታዊ ሁኔታውን በትክክል መያዝ',
    layout: 'cards',
    cards: [
      {
        heading: 'የሚሰራ መሳሪያ (በስቶር)',
        text: 'በግዥ የመጣ፣ ከፌዴራል/ክልል የተሰጠ፣ ከወንጀል መከላከል የተመለሰ፣ ከምርመራ የተላከ ወይም አድሚኑ በራሱ የጻፈው የገቢ ምክንያት ተመዝግቦ ይቀመጣል።',
        accent: 'emerald',
      },
      {
        heading: 'የተበላሸ መሳሪያ (ጥገና)',
        text: 'ብልሽቱ እና ምክንያቱ ተመዝግቦ ለብቻው ይቀመጣል፤ ሲጠገን «ተጠግኗል / ወደ ስቶር» በሚለው ተመልሶ ወደሚሰሩ መሳሪያዎች ይገባል።',
        accent: 'gold',
      },
      {
        heading: 'የተሰረቀ / የጠፋ መሳሪያ',
        text: 'ቦታው፣ ምክንያቱና ቀኑ ተመዝግቦ ወዲያውኑ በሁለቱም ሲስተሞች ይታገዳል፤ በየትኛውም ኬላ ሲገኝ እንዲያዝ ማስጠንቀቂያ ይሰጣል።',
        accent: 'rose',
      },
      {
        heading: 'የጥይትና ካርታ ክምችት',
        text: 'በስቶር ያለና ወጪ የሆነ ጥይት፣ ካርታ፣ ቀበቶ እና ማቀፊያ በአይነትና በካሊበር ታይቶ በቀላሉ ይስተካከላል።',
        accent: 'blue',
      },
    ],
  },
  {
    id: 6,
    badge: 'ክፍል 5 • የወጪ ፎርም እና የሃላፊ ማጽደቅ ሂደት',
    title: 'ከግምጃ ቤት ወጪ አደራረግ (Dispatch & Approval)',
    subtitle: 'የመሳሪያ ወጪ ያለ ግዥና ንብረት አስተዳደር ሃላፊ ፊርማ እና ማጽደቅ ፈጽሞ አይወጣም',
    layout: 'flow',
    steps: [
      {
        num: '1',
        title: 'የወጪ ፎርም መሙላት (አድሚን)',
        desc: 'የግምጃ ቤቱ አድሚን መሳሪያውን ከስቶር መርጦ የተረካቢውን ስም፣ ማዕረግ፣ ስልክ፣ የወጪ ምክንያት፣ ደብዳቤ ቁጥር እና የጥይት/ካርታ ብዛት ይሞላል።',
      },
      {
        num: '2',
        title: 'የአድሚን ዲጂታል ፊርማ',
        desc: 'ወጪውን ያዘጋጀው አድሚን ስሙንና ዲጂታል ፊርማውን አስገብቶ ወደ «የግዥ እና ንብረት አስተዳደር ሃላፊ» ማጽደቂያ ይልካል።',
      },
      {
        num: '3',
        title: 'የሃላፊ ምርመራና ማጽደቅ',
        desc: 'ሃላፊው በራሱ መለያ ገብቶ ጥያቄውን ይመረምራል፤ ሲያጸድቅ ፊርማው ታክሎ መሳሪያው ወዲያውኑ «በሰው እጅ» ይሆናል፤ ከስቶር ጥይት ይቀነሳል።',
      },
      {
        num: '4',
        title: 'ወደ መከላከል መድረስ (አውቶማቲክ)',
        desc: 'መሳሪያው «ፈቃድና መታወቂያ ይሰጠው» ከተባለ በቀጥታ ወደ ወንጀል መከላከል ሲስተም ደርሶ ድጋሚ ማጽደቅ ሳያስፈልግ መታወቂያው ይታተማል።',
      },
    ],
  },
  {
    id: 7,
    badge: 'ክፍል 6 • የሁለቱ ሲስተሞች መናበብ (Cross-System Sync)',
    title: 'የግምጃ ቤት ሲስተም ⇄ የወንጀል መከላከል ፈቃድ ሲስተም',
    subtitle: 'ሁለት የተለያዩ ክፍሎች በራሳቸው ተጠቃሚና ሃላፊ እየሰሩ 100% በመረጃ ይናበባሉ',
    layout: 'two-col',
    leftTitle: 'ከግምጃ ቤት ወደ ወንጀል መከላከል',
    leftItems: [
      'የጸደቀ ወጪ ሲኖር መረጃው ወደ መከላከል ሲስተም ተልኮ መታወቂያና ሰርቲፊኬት በመከላከል ክፍል ይታተማል።',
      'በስቶር ያለ መሳሪያ ያለፈቃድ ወጥቶ ፈቃድ ለማውጣት ሲሞከር «በስቶር ያለ የመንግስት መሳሪያ ነው — ተይዞ ይመለስ!» የሚል ማስጠንቀቂያ ይወጣል።',
      'የተሰረቀ / የጠፋ ወይም ከሃይል የተቀነሰ መሳሪያ ፈቃድ እንዳይወጣበት በቅጽበት ይታገዳል።',
    ],
    rightTitle: 'ከወንጀል መከላከል ወደ ግምጃ ቤት',
    rightItems: [
      'መታወቂያውና ሰርቲፊኬቱ እንደታተመ የመታወቂያ ቁጥሩ (ምሳሌ፡ ቤጉፖ-ጦመ-0001) በቀጥታ ግምጃ ቤቱ ጋር ይታያል።',
      'የግምጃ ቤቱ ባለሙያ መታወቂያውንና ሰርቲፊኬቱን መመልከት (Read-only) ይችላል፤ ነገር ግን ማተም የሚችለው የመከላከል ክፍል ብቻ ነው።',
      'በስቶር የነበረ ወይም የጠፋ መሳሪያ በመከላከል በኩል ሲፈለግ ዝርዝር ማስረጃው ይታያል።',
    ],
  },
  {
    id: 8,
    badge: 'ክፍል 7 • ከወጪ በኋላ ክትትል (Post-Dispatch Control)',
    title: 'በስራ ላይ የተተኮሰ ጥይት እና ከሃይል መቀነስ',
    subtitle: 'መሳሪያው በሰው እጅ ከወጣ በኋላ የሚከሰቱ ለውጦችን በሙሉ በትክክል መመዝገብ',
    layout: 'cards',
    cards: [
      {
        heading: 'በስራ ላይ የተተኮሰ ጥይት መዝግብ',
        text: 'ፖሊስ አባል በግዳጅ ላይ ጥይት ሲተኩስ የተተኮሰው ብዛት፣ ቀን፣ ምክንያት እና ደብዳቤ ተመዝግቦ ከያዘው ጥይት ላይ ይቀነሳል፤ በታሪክ ይቀመጣል።',
        accent: 'gold',
      },
      {
        heading: 'ከሃይል መቀነስ (ተወስዷል / ወድሟል)',
        text: 'በስራ ላይ የተወሰደ፣ በአደጋ/በእሳት የወደመ ወይም በኮሚሽኑ ውሳኔ ከሃይል የተቀነሰ መሳሪያ የውሳኔ ቁጥሩ ተመዝግቦ ከሚሰሩ መሳሪያዎች ይቀነሳል።',
        accent: 'rose',
      },
      {
        heading: 'ወደ ስቶር መመለስ (Return)',
        text: 'ተረካቢው መሳሪያውንና ቀሪ ጥይቱን ሲመልስ የመለሰበት ምክንያት እና የገባበት ግምጃ ቤት ተመዝግቦ መሳሪያው ወደ ስቶር ይመለሳል።',
        accent: 'emerald',
      },
      {
        heading: 'ዝርዝር እንቅስቃሴ ታሪክ',
        text: 'እያንዳንዱ መሳሪያ ከተመዘገበበት ቀን ጀምሮ ያደረገውን ገቢ፣ ወጪ፣ ተኩስ፣ ጥገና እና የሃላፊ ፊርማ በአንድ ቦታ ይይዛል።',
        accent: 'blue',
      },
    ],
  },
  {
    id: 9,
    badge: 'ክፍል 8 • ሪፖርቶች፣ ደህንነት እና አጠቃቀም',
    title: 'በፎልደር የተደራጁ ሪፖርቶች እና የመረጃ ደህንነት',
    subtitle: 'ለአመራሩ ውሳኔ አሰጣጥ የተዘጋጁ ሪፖርቶች እና ከፍተኛ የሳይበር ደህንነት ጥበቃ',
    layout: 'two-col',
    leftTitle: '4ቱ የግምጃ ቤት ሪፖርት ፎልደሮች',
    leftItems: [
      'ፎልደር 1፡ በመሳሪያ አይነት እና ሁኔታ አጠቃላይ ማጠቃለያ (Summary by Type)።',
      'ፎልደር 2፡ በገቢ ምክንያት ማጠቃለያ (Intake Reason Summary)።',
      'ፎልደር 3፡ የኮሚሽኑ ጦር መሳሪያዎች ዝርዝር (Full Commission Roster)።',
      'ፎልደር 4፡ የጥይት፣ ካርታ እና ተተኳሾች ክምችት እና ወጪ ሚዛን።',
    ],
    rightTitle: 'የደህንነት ጥበቃና የአሰራር ቀላልነት',
    rightItems: [
      'የግዥና ንብረት አስተዳደር አድሚን እና ሃላፊ ከወንጀል መከላከል የተለየ የራሳቸው መለያ (Username/Password) አላቸው።',
      'በSalted SHA-256 የይለፍ ቃል ምስጠራ እና ፀረ-ጠላፊ መቆለፊያ የተጠበቀ ነው።',
      'የተጠቃሚ ሰንጠረዦች በአንድ መስመር (Single-line) ተጠቅለው ሲነኩ ሙሉ መረጃና ተግባራትን በመስኮት ይከፍታሉ።',
    ],
  },
  {
    id: 10,
    badge: 'ክፍል 9 • የሰው ኃይል፣ ቁሳቁስ እና ማጠቃለያ',
    title: 'ለትግበራ የሚያስፈልጉ ግብዓቶች እና ማጠቃለያ',
    subtitle: 'የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የጦር መሳሪያ ግምጃ ቤትን ሙሉ በሙሉ ወደ ዲጂታል ማሸጋገር',
    layout: 'summary',
    leftTitle: 'የሰው ኃይል እና ሃርድዌር ግብዓቶች',
    leftItems: [
      'የሰው ኃይል፡ የግዥና ንብረት አስተዳደር ሃላፊ (አጽዳቂ)፣ የግምጃ ቤት መዝጋቢ አድሚን፣ እና የአይሲቲ/ሲስተም አስተዳዳሪ።',
      'ሃርድዌር፡ ኮምፒውተር (Core i3+), ሌዘር/ቀለም ፕሪንተር ለሪፖርቶች ህትመት፣ እና መደበኛ የኢንተርኔት ግንኙነት።',
      'ሶፍትዌር፡ Google Chrome / Edge ብሮውዘር ከFirebase Cloud ጋር በቀጥታ የሚሰራ (Offline Backup ጨምሮ)።',
    ],
    rightTitle: 'ማጠቃለያ',
    rightItems: [
      'ይህ ሲስተም የኮሚሽኑን ንብረት የሆኑ ጦር መሳሪያዎችንና ጥይቶችን ከመመዝገብ እስከ መቆጣጠር ሙሉ መፍትሄ ይሰጣል።',
      'ከወንጀል መከላከል ፈቃድ ሲስተም ጋር በመናበቡ የጠፋና ያለፈቃድ የወጣ የመንግስት መሳሪያ ህገ-ወጥ ፈቃድ እንዳይወጣበት ያግዳል።',
      'የግዥና ንብረት አስተዳደር ሃላፊዎች በግልጽ ማስረጃና ዲጂታል ፊርማ የተደገፈ ውሳኔ እንዲሰጡ ያስችላል።',
    ],
    footerNote: '© የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን — የቴክኖሎጂ ማስፋፊያ እና መረጃ ማዕከል',
  },
];

/** Convert any image URL (including SVG data URI or Vite JPG asset) to PNG base64 DataURL for pptxgenjs */
async function toPngDataUrl(src: string, maxW = 1280, maxH = 720): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || maxW;
        const h = img.naturalHeight || maxH;
        const scale = Math.min(1, maxW / w, maxH / h);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Render the Commission logo crisp & high-res inside a pure-white circle with a clean gold ring for PPTX */
async function toCircularWhiteLogoPng(src: string, size = 1000): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        const cx = size / 2;
        const cy = size / 2;
        const outerR = size / 2 - 12;

        // Clip to crisp circle & fill pure white background
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);

        // Draw logo centered & crisp inside the pure-white circle
        const iw = img.naturalWidth || size;
        const ih = img.naturalHeight || size;
        const isSvg = src.startsWith('data:image/svg+xml');
        const scale = isSvg
          ? Math.min((size * 0.9) / iw, (size * 0.9) / ih)
          : Math.max((size * 0.96) / iw, (size * 0.96) / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
        ctx.restore();

        // Crisp golden circular border ring
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.lineWidth = 16;
        ctx.strokeStyle = '#F59E0B';
        ctx.stroke();

        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export const SystemDocumentation: React.FC<SystemDocumentationProps> = ({ onBack }) => {
  const { branding } = useSystem();
  const [viewMode, setViewMode] = useState<'slides' | 'document'>('slides');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isExportingPptx, setIsExportingPptx] = useState(false);
  const [isFullscreenSlide, setIsFullscreenSlide] = useState(false);

  const currentSlide = ARMORY_SLIDES[currentIdx];

  const handleNext = useCallback(() => {
    setCurrentIdx((prev) => (prev < ARMORY_SLIDES.length - 1 ? prev + 1 : prev));
  }, []);

  const handlePrev = useCallback(() => {
    setCurrentIdx((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  useEffect(() => {
    if (viewMode !== 'slides') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'Escape') setIsFullscreenSlide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, handleNext, handlePrev]);

  const handlePrint = () => {
    if (viewMode === 'slides') {
      setViewMode('document');
      setTimeout(() => window.print(), 200);
    } else {
      window.print();
    }
  };

  const handleDownloadPptx = async () => {
    setIsExportingPptx(true);
    try {
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 inches
      pptx.title = 'የኮሚሽኑ ጦር መሳሪያ ግምጃ ቤት እና ቁጥጥር ሲስተም — ኦፊሴላዊ ፓወር ፖይንት';
      pptx.author = 'BGRS Police Commission Technology Center';

      const [bgPng, logoPng, bgrsPng, ethPng] = await Promise.all([
        toPngDataUrl(slideBgUrl, 1600, 900),
        toCircularWhiteLogoPng(branding.policeLogo, 1000),
        toPngDataUrl(branding.bgrsFlag, 320, 200),
        toPngDataUrl(branding.ethiopiaFlag, 320, 200),
      ]);

      for (const s of ARMORY_SLIDES) {
        const slide = pptx.addSlide();

        if (bgPng) {
          slide.background = { data: bgPng };
        } else {
          slide.background = { color: '07152B' };
        }

        // Semi-transparent dark navy overlay for high contrast readability
        slide.addShape(pptx.ShapeType.rect, {
          x: 0,
          y: 0,
          w: 13.333,
          h: 7.5,
          fill: { color: '061428', transparency: 24 },
          line: { color: '061428', transparency: 100 },
        });

        // Top Gold Accent Line
        slide.addShape(pptx.ShapeType.rect, {
          x: 0,
          y: 0,
          w: 13.333,
          h: 0.08,
          fill: { color: 'D97706' },
        });

        if (s.layout === 'cover') {
          if (bgrsPng) slide.addImage({ data: bgrsPng, x: 0.7, y: 0.5, w: 1.5, h: 0.95 });
          if (ethPng) slide.addImage({ data: ethPng, x: 11.13, y: 0.5, w: 1.5, h: 0.95 });
          if (logoPng) slide.addImage({ data: logoPng, x: 5.59, y: 0.32, w: 2.15, h: 2.15 });

          slide.addText(branding.commissionNameAm, {
            x: 0.8,
            y: 2.6,
            w: 11.73,
            h: 0.42,
            align: 'center',
            fontSize: 17,
            bold: true,
            color: 'FCD34D',
          });
          slide.addText('የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት', {
            x: 0.8,
            y: 3.04,
            w: 11.73,
            h: 0.34,
            align: 'center',
            fontSize: 13,
            bold: true,
            color: 'CBD5E1',
          });
          slide.addText(s.title, {
            x: 0.9,
            y: 3.58,
            w: 11.53,
            h: 1.25,
            align: 'center',
            fontSize: 29,
            bold: true,
            color: 'FFFFFF',
          });
          slide.addText(s.subtitle, {
            x: 1.3,
            y: 4.95,
            w: 10.73,
            h: 0.8,
            align: 'center',
            fontSize: 15,
            color: 'E2E8F0',
          });
          slide.addShape(pptx.ShapeType.rect, {
            x: 2.2,
            y: 6.25,
            w: 8.93,
            h: 0.55,
            fill: { color: '0B2240', transparency: 15 },
            line: { color: 'D97706', width: 1 },
          });
          slide.addText(s.footerNote || '', {
            x: 2.3,
            y: 6.3,
            w: 8.73,
            h: 0.45,
            align: 'center',
            fontSize: 11,
            bold: true,
            color: 'FDE68A',
          });
        } else {
          // Header with Large Circular White Logo + Slide Badge + Title
          if (logoPng) slide.addImage({ data: logoPng, x: 0.5, y: 0.24, w: 0.96, h: 0.96 });

          slide.addText(s.badge, {
            x: 1.62,
            y: 0.28,
            w: 10.2,
            h: 0.32,
            fontSize: 11,
            bold: true,
            color: 'FBBF24',
          });
          slide.addText(s.title, {
            x: 1.62,
            y: 0.58,
            w: 11.1,
            h: 0.5,
            fontSize: 22,
            bold: true,
            color: 'FFFFFF',
          });
          slide.addText(s.subtitle, {
            x: 1.62,
            y: 1.12,
            w: 11.1,
            h: 0.35,
            fontSize: 12,
            color: 'CBD5E1',
          });

          if (s.layout === 'cards' && s.cards) {
            s.cards.forEach((c, i) => {
              const col = i % 2;
              const row = Math.floor(i / 2);
              const x = 0.6 + col * 6.2;
              const y = 1.75 + row * 2.5;
              const borderCol =
                c.accent === 'emerald'
                  ? '10B981'
                  : c.accent === 'blue'
                  ? '3B82F6'
                  : c.accent === 'rose'
                  ? 'F43F5E'
                  : 'F59E0B';
              slide.addShape(pptx.ShapeType.rect, {
                x,
                y,
                w: 5.9,
                h: 2.25,
                fill: { color: '0F2647', transparency: 14 },
                line: { color: borderCol, width: 1.5 },
              });
              slide.addText(c.heading, {
                x: x + 0.25,
                y: y + 0.2,
                w: 5.4,
                h: 0.42,
                fontSize: 15,
                bold: true,
                color: 'FDE68A',
              });
              slide.addText(c.text, {
                x: x + 0.25,
                y: y + 0.68,
                w: 5.4,
                h: 1.4,
                fontSize: 12.5,
                color: 'F1F5F9',
                valign: 'top',
              });
            });
          } else if ((s.layout === 'two-col' || s.layout === 'summary') && s.leftItems && s.rightItems) {
            // Left box
            slide.addShape(pptx.ShapeType.rect, {
              x: 0.6,
              y: 1.75,
              w: 5.9,
              h: 5.0,
              fill: { color: '0F2647', transparency: 14 },
              line: { color: '38BDF8', width: 1.2 },
            });
            slide.addText(s.leftTitle || '', {
              x: 0.85,
              y: 1.95,
              w: 5.4,
              h: 0.42,
              fontSize: 15,
              bold: true,
              color: 'FCD34D',
            });
            slide.addText(
              s.leftItems.map((t) => ({ text: `• ${t}\n\n`, options: { fontSize: 12.5, color: 'F1F5F9' } })),
              { x: 0.85, y: 2.48, w: 5.4, h: 4.1, valign: 'top' }
            );

            // Right box
            slide.addShape(pptx.ShapeType.rect, {
              x: 6.8,
              y: 1.75,
              w: 5.9,
              h: 5.0,
              fill: { color: '0F2647', transparency: 14 },
              line: { color: '10B981', width: 1.2 },
            });
            slide.addText(s.rightTitle || '', {
              x: 7.05,
              y: 1.95,
              w: 5.4,
              h: 0.42,
              fontSize: 15,
              bold: true,
              color: '6EE7B7',
            });
            slide.addText(
              s.rightItems.map((t) => ({ text: `• ${t}\n\n`, options: { fontSize: 12.5, color: 'F1F5F9' } })),
              { x: 7.05, y: 2.48, w: 5.4, h: 4.1, valign: 'top' }
            );
          } else if (s.layout === 'flow' && s.steps) {
            s.steps.forEach((st, i) => {
              const x = 0.55 + i * 3.12;
              slide.addShape(pptx.ShapeType.rect, {
                x,
                y: 1.85,
                w: 2.9,
                h: 4.8,
                fill: { color: '0F2647', transparency: 14 },
                line: { color: 'F59E0B', width: 1.3 },
              });
              slide.addShape(pptx.ShapeType.ellipse, {
                x: x + 1.05,
                y: 2.1,
                w: 0.78,
                h: 0.78,
                fill: { color: 'D97706' },
              });
              slide.addText(st.num, {
                x: x + 1.05,
                y: 2.16,
                w: 0.78,
                h: 0.65,
                align: 'center',
                fontSize: 20,
                bold: true,
                color: 'FFFFFF',
              });
              slide.addText(st.title, {
                x: x + 0.18,
                y: 3.05,
                w: 2.54,
                h: 0.7,
                align: 'center',
                fontSize: 13.5,
                bold: true,
                color: 'FDE68A',
              });
              slide.addText(st.desc, {
                x: x + 0.18,
                y: 3.85,
                w: 2.54,
                h: 2.5,
                align: 'center',
                fontSize: 11.5,
                color: 'F1F5F9',
                valign: 'top',
              });
            });
          }

          // Footer slide number
          slide.addText(
            `${branding.commissionNameAm} — የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት  |  ስላይድ ${s.id} / ${ARMORY_SLIDES.length}`,
            {
              x: 0.55,
              y: 7.05,
              w: 12.2,
              h: 0.3,
              align: 'right',
              fontSize: 9.5,
              color: '94A3B8',
            }
          );
        }
      }

      await pptx.writeFile({ fileName: 'BGRS_Commission_Armory_System_Presentation.pptx' });
    } catch (err) {
      console.error('PPTX Export failed:', err);
    } finally {
      setIsExportingPptx(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Top Bar (Hidden on Print) */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#0B2240] hover:bg-slate-100 transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-4 w-4" /> ተመለስ
            </button>
          )}
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#0B2240] font-serif">
              የኮሚሽኑ ግምጃ ቤት ሲስተም ኦፊሴላዊ ሰነድ እና ፓወር ፖይንት
            </h2>
            <p className="text-xs text-slate-600">
              የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት — የጦር መሳሪያ ግምጃ ቤት እና ቁጥጥር ሲስተም
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              onClick={() => setViewMode('slides')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                viewMode === 'slides' ? 'bg-[#0B2240] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Presentation className="h-3.5 w-3.5" />
              <span>ፓወር ፖይንት (Slides)</span>
            </button>
            <button
              onClick={() => setViewMode('document')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                viewMode === 'document' ? 'bg-[#0B2240] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>ሙሉ የጽሁፍ ሰነድ</span>
            </button>
          </div>

          <button
            onClick={handleDownloadPptx}
            disabled={isExportingPptx}
            className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-black text-white hover:bg-amber-500 disabled:opacity-60 transition cursor-pointer shadow-xs"
          >
            <Download className="h-4 w-4" />
            <span>{isExportingPptx ? 'በመዘጋጀት ላይ...' : 'ፓወር ፖይንት አውርድ (.pptx)'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-4 py-2 text-xs font-black text-white hover:bg-[#13345E] transition cursor-pointer shadow-xs"
          >
            <Printer className="h-4 w-4" />
            <span>አትም / PDF</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* VIEW 1: INTERACTIVE POWERPOINT SLIDE DECK                             */}
      {/* ===================================================================== */}
      {viewMode === 'slides' && (
        <div
          className={
            isFullscreenSlide
              ? 'fixed inset-0 z-50 flex flex-col justify-between bg-slate-950 p-4 sm:p-6'
              : 'space-y-4 no-print'
          }
        >
          {/* Main 16:9 Slide Canvas */}
          <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border-2 border-amber-500/40 shadow-2xl aspect-[16/9] bg-[#061428] select-none">
            {/* Background Armory Photo */}
            <img
              src={slideBgUrl}
              alt="Armory System Background"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
            {/* Deep Navy Vignette Overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#051124]/92 via-[#091E3C]/85 to-[#040D1B]/95" />
            {/* Gold Top Bar */}
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600" />

            {/* Slide Content */}
            <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-8 md:p-10 text-white">
              {currentSlide.layout === 'cover' ? (
                <div className="flex h-full flex-col items-center justify-between text-center">
                  {/* Top Flags + Commission Logo */}
                  <div className="flex w-full items-start justify-between">
                    <div className="flex flex-col items-center">
                      <img
                        src={branding.bgrsFlag}
                        alt="BGRS Flag"
                        className="h-10 w-16 sm:h-12 sm:w-20 rounded border border-white/25 object-cover shadow"
                      />
                      <span className="mt-1 text-[9px] text-slate-300 font-bold">የቤ/ጉ/ክ/መንግስት</span>
                    </div>

                    <div className="flex flex-col items-center">
                      <div className="h-28 w-28 sm:h-36 sm:w-36 overflow-hidden rounded-full border-[3px] border-amber-400 bg-white p-1 shadow-2xl flex items-center justify-center">
                        <img
                          src={branding.policeLogo}
                          alt="Police Logo"
                          className={`h-full w-full rounded-full bg-white ${
                            branding.policeLogo.startsWith('data:image/svg+xml')
                              ? 'object-contain'
                              : 'object-cover object-center'
                          }`}
                        />
                      </div>
                      <p className="mt-2 text-xs sm:text-sm font-black text-amber-300 tracking-wide">
                        {branding.commissionNameAm}
                      </p>
                      <p className="text-[10px] sm:text-xs font-bold text-slate-300">
                        የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት
                      </p>
                    </div>

                    <div className="flex flex-col items-center">
                      <img
                        src={branding.ethiopiaFlag}
                        alt="Ethiopia Flag"
                        className="h-10 w-16 sm:h-12 sm:w-20 rounded border border-white/25 object-cover shadow"
                      />
                      <span className="mt-1 text-[9px] text-slate-300 font-bold">የኢ.ፌ.ዴ.ሪ ሰንደቅ</span>
                    </div>
                  </div>

                  {/* Center Main Title */}
                  <div className="max-w-3xl space-y-2 sm:space-y-3 my-auto">
                    <span className="inline-block rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-[10px] sm:text-xs font-black text-amber-300">
                      {currentSlide.badge}
                    </span>
                    <h1 className="text-xl sm:text-3xl md:text-4xl font-black font-serif leading-tight text-white drop-shadow">
                      {currentSlide.title}
                    </h1>
                    <p className="text-xs sm:text-sm md:text-base text-slate-200 leading-relaxed">
                      {currentSlide.subtitle}
                    </p>
                  </div>

                  {/* Bottom Credit Ribbon */}
                  <div className="w-full max-w-3xl rounded-xl border border-amber-500/40 bg-[#0B2240]/85 px-4 py-2 text-[10px] sm:text-xs font-bold text-amber-200 shadow-inner">
                    {currentSlide.footerNote}
                  </div>
                </div>
              ) : (
                <>
                  {/* Slide Header */}
                  <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-3">
                    <div className="flex items-center gap-3.5">
                      <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-full border-2 border-amber-400 bg-white p-0.5 shadow-lg flex items-center justify-center">
                        <img
                          src={branding.policeLogo}
                          alt="Logo"
                          className={`h-full w-full rounded-full bg-white ${
                            branding.policeLogo.startsWith('data:image/svg+xml')
                              ? 'object-contain'
                              : 'object-cover object-center'
                          }`}
                        />
                      </div>
                      <div>
                        <span className="text-[10px] sm:text-[11px] font-black text-amber-400 block">
                          {currentSlide.badge}
                        </span>
                        <h2 className="text-base sm:text-xl md:text-2xl font-black font-serif text-white leading-tight">
                          {currentSlide.title}
                        </h2>
                        <p className="text-[10px] sm:text-xs text-slate-300 mt-0.5">
                          {currentSlide.subtitle}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setIsFullscreenSlide(!isFullscreenSlide)}
                      title={isFullscreenSlide ? 'ከሙሉ ስክሪን ውጣ' : 'ሙሉ ስክሪን (Presenter Mode)'}
                      className="rounded-lg border border-white/20 bg-white/10 p-1.5 text-slate-200 hover:bg-white/20 cursor-pointer shrink-0"
                    >
                      {isFullscreenSlide ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Slide Body */}
                  <div className="my-auto py-2 overflow-y-auto">
                    {currentSlide.layout === 'cards' && currentSlide.cards && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        {currentSlide.cards.map((c, idx) => {
                          const accentRing =
                            c.accent === 'emerald'
                              ? 'border-emerald-400/60 bg-emerald-950/35'
                              : c.accent === 'blue'
                              ? 'border-sky-400/60 bg-sky-950/35'
                              : c.accent === 'rose'
                              ? 'border-rose-400/60 bg-rose-950/35'
                              : 'border-amber-400/60 bg-amber-950/30';
                          return (
                            <div
                              key={idx}
                              className={`rounded-2xl border p-3.5 sm:p-4 backdrop-blur-xs ${accentRing}`}
                            >
                              <h3 className="text-xs sm:text-sm font-black text-amber-300 mb-1.5">
                                {c.heading}
                              </h3>
                              <p className="text-[11px] sm:text-xs text-slate-100 leading-relaxed">
                                {c.text}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {(currentSlide.layout === 'two-col' || currentSlide.layout === 'summary') && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-2xl border border-sky-400/40 bg-[#0B2240]/75 p-4">
                          <h3 className="text-xs sm:text-sm font-black text-amber-300 border-b border-white/10 pb-2 mb-2.5">
                            {currentSlide.leftTitle}
                          </h3>
                          <ul className="space-y-2 text-[11px] sm:text-xs text-slate-100">
                            {currentSlide.leftItems?.map((item, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                                <span className="leading-relaxed">{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-2xl border border-emerald-400/40 bg-[#0B2240]/75 p-4">
                          <h3 className="text-xs sm:text-sm font-black text-emerald-300 border-b border-white/10 pb-2 mb-2.5">
                            {currentSlide.rightTitle}
                          </h3>
                          <ul className="space-y-2 text-[11px] sm:text-xs text-slate-100">
                            {currentSlide.rightItems?.map((item, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                <span className="leading-relaxed">{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {currentSlide.layout === 'flow' && currentSlide.steps && (
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {currentSlide.steps.map((st, i) => (
                          <div
                            key={i}
                            className="rounded-2xl border border-amber-400/50 bg-[#0B2240]/80 p-3.5 text-center flex flex-col items-center"
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-sm font-black text-slate-950 shadow">
                              {st.num}
                            </div>
                            <h3 className="mt-2.5 text-xs font-black text-amber-300 leading-snug">
                              {st.title}
                            </h3>
                            <p className="mt-1.5 text-[10.5px] sm:text-[11px] text-slate-100 leading-relaxed">
                              {st.desc}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Slide Footer */}
                  <div className="flex items-center justify-between border-t border-white/15 pt-2 text-[10px] text-slate-400">
                    <span>
                      {branding.commissionNameAm} — የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት
                    </span>
                    <span className="font-mono font-bold text-amber-300">
                      ስላይድ {currentIdx + 1} / {ARMORY_SLIDES.length}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Slide Navigation Controls & Thumbnail Strip */}
          <div className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-3 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={handlePrev}
                disabled={currentIdx === 0}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-[#0B2240] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>ቀዳሚ ስላይድ</span>
              </button>

              <div className="text-xs font-bold text-slate-700 tabular-nums">
                ስላይድ {currentIdx + 1} ከ {ARMORY_SLIDES.length} — <span className="text-[#0B2240]">{currentSlide.title}</span>
              </div>

              <button
                onClick={handleNext}
                disabled={currentIdx === ARMORY_SLIDES.length - 1}
                className="flex items-center gap-1.5 rounded-xl bg-[#0B2240] px-4 py-2 text-xs font-bold text-white hover:bg-[#13345E] disabled:opacity-40 cursor-pointer"
              >
                <span>ቀጣይ ስላይድ</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {ARMORY_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setCurrentIdx(idx)}
                  className={`shrink-0 rounded-xl border px-3 py-2 text-left transition cursor-pointer w-44 ${
                    idx === currentIdx
                      ? 'border-[#0B2240] bg-[#0B2240] text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div
                    className={`text-[9.5px] font-bold ${
                      idx === currentIdx ? 'text-amber-300' : 'text-amber-700'
                    }`}
                  >
                    ስላይድ {s.id}
                  </div>
                  <div className="text-[11px] font-bold truncate mt-0.5">{s.title}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: FULL PRINTABLE WRITTEN DOCUMENTATION (ARMORY SYSTEM ONLY)     */}
      {/* ===================================================================== */}
      {viewMode === 'document' && (
        <article className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-8 md:p-12 text-slate-900 shadow-2xl print:m-0 print:border-none print:p-4 print:shadow-none font-sans leading-relaxed">
          {/* Document Header */}
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-6 mb-8 text-center">
            <div className="flex flex-col items-center">
              <div className="h-16 w-24 overflow-hidden rounded border border-slate-300">
                <img src={branding.bgrsFlag} alt="BGRS Flag" className="h-full w-full object-cover" />
              </div>
              <span className="text-[10px] font-bold text-slate-700 mt-1">የቤ/ጉ/ክ/መንግስት</span>
            </div>

            <div className="flex flex-col items-center px-4">
              <div className="h-28 w-28 sm:h-32 sm:w-32 mb-2 overflow-hidden rounded-full border-2 border-amber-500 bg-white p-1 shadow-md flex items-center justify-center">
                <img
                  src={branding.policeLogo}
                  alt="Police Logo"
                  className={`h-full w-full rounded-full bg-white ${
                    branding.policeLogo.startsWith('data:image/svg+xml')
                      ? 'object-contain'
                      : 'object-cover object-center'
                  }`}
                />
              </div>
              <h1 className="text-base sm:text-xl font-black text-slate-950 font-serif leading-tight">
                {branding.commissionNameAm}
              </h1>
              <h2 className="text-xs sm:text-sm font-bold text-amber-900 mt-0.5">
                የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት
              </h2>
              <p className="text-[11px] font-semibold text-slate-600 mt-1">
                የኮሚሽኑ ጦር መሳሪያ ግምጃ ቤት፣ ምዝገባ እና ቁጥጥር ሲስተም
              </p>
            </div>

            <div className="flex flex-col items-center">
              <div className="h-16 w-24 overflow-hidden rounded border border-slate-300">
                <img src={branding.ethiopiaFlag} alt="Ethiopia Flag" className="h-full w-full object-cover" />
              </div>
              <span className="text-[10px] font-bold text-slate-700 mt-1">የኢ.ፌ.ዴ.ሪ ሰንደቅ</span>
            </div>
          </div>

          {/* Title Banner with Armory Visual Header */}
          <div className="relative mb-8 overflow-hidden rounded-2xl border border-slate-300 bg-[#07152B] p-6 text-center text-white">
            <img
              src={slideBgUrl}
              alt="Armory Header"
              className="absolute inset-0 h-full w-full object-cover opacity-25"
            />
            <div className="relative z-10">
              <span className="text-[11px] font-black uppercase tracking-widest text-amber-300 block mb-1">
                ኦፊሴላዊ የፕሮጀክት እና የአሰራር ሰነድ (Commission Armory System Document)
              </span>
              <h2 className="text-xl sm:text-2xl font-black font-serif leading-snug">
                የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የጦር መሳሪያ ግምጃ ቤት፣ ምዝገባ እና ቁጥጥር ሲስተም
              </h2>
              <p className="text-xs font-bold text-slate-300 mt-2">
                BGRS Police Commission Armory Inventory, Dispatch Approval & Cross-System Verification Platform
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-amber-100 border-t border-white/15 pt-3">
                <span><b>ያዘጋጀው፦</b> የቴክኖሎጂ ማስፋፊያ እና መረጃ ማዕከል</span>
                <span>•</span>
                <span><b>ያረጋገጠው፦</b> ም/ኢ/ር ቢኒያም ይርሳው መጢና</span>
                <span>•</span>
                <span><b>ስሪት፦</b> 3.0 (Inter-Connected Armory Edition)</span>
                <span>•</span>
                <span><b>ቦታ፦</b> አሶሳ፣ ኢትዮጵያ</span>
              </div>
            </div>
          </div>

          {/* 1. ርዕስ */}
          <section className="mb-7 border-b border-slate-200 pb-5">
            <h3 className="text-base font-black text-slate-950 font-serif flex items-center gap-2 mb-2.5">
              <Bookmark className="h-5 w-5 text-amber-700" />
              1. የሲስተሙ ይፋዊ ርዕስ
            </h3>
            <p className="text-sm text-slate-800 pl-7">
              <b>«በቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት የኮሚሽኑ ጦር መሳሪያ ግምጃ ቤት፣ ምዝገባ፣ ወጪ ማጽደቅ እና ቁጥጥር ሲስተም»</b>
            </p>
          </section>

          {/* 2. መግቢያ */}
          <section className="mb-7 border-b border-slate-200 pb-5">
            <h3 className="text-base font-black text-slate-950 font-serif flex items-center gap-2 mb-2.5">
              <Compass className="h-5 w-5 text-blue-800" />
              2. መግቢያ (Introduction)
            </h3>
            <div className="text-xs sm:text-sm text-slate-800 space-y-2.5 pl-7">
              <p>
                የኮሚሽኑ ንብረት የሆኑ የጦር መሳሪያዎችን፣ ጥይቶችን፣ ካርታዎችን እና ተጨማሪ የጦር መሳሪያ ዕቃዎችን በአግባቡ መዝግቦ መያዝ፣ በግምጃ ቤት ውስጥ ያለውን ክምችት መከታተል፣ ወጪ ሲደረግ በሃላፊ ፊርማ ማጽደቅ እንዲሁም ከወንጀል መከላከል የፈቃድ ሲስተም ጋር እንዲናበብ ማድረግ ለክልሉ ጸጥታና ንብረት ጥበቃ መሰረታዊ ጉዳይ ነው።
              </p>
              <p>
                ይህ ሲስተም በግዥ እና ንብረት አስተዳደር ደጋፊ የስራ ሂደት ስር ሆኖ በራሱ አድሚን እና በራሱ የስራ ሂደት ባለቤት (ሃላፊ) የሚመራ ሲሆን፤ በኮሚሽኑ ግምጃ ቤቶች የሚገኙ መሳሪያዎችን ሙሉ የህይወት ዑደት ከገቢ እስከ ወጪ፣ ከተኩስ ክትትል እስከ ከሃይል መቀነስ በዲጂታል መንገድ ይቆጣጠራል።
              </p>
            </div>
          </section>

          {/* 3. ራዕይ እና አላማ */}
          <section className="mb-7 border-b border-slate-200 pb-5">
            <h3 className="text-base font-black text-slate-950 font-serif flex items-center gap-2 mb-2.5">
              <Eye className="h-5 w-5 text-emerald-700" />
              3. ራዕይ እና አላማ (Vision & Objective)
            </h3>
            <div className="text-xs sm:text-sm text-slate-800 space-y-3 pl-7">
              <blockquote className="rounded-xl border-l-4 border-emerald-600 bg-emerald-50/70 p-3.5 font-semibold text-emerald-950 italic">
                «የኮሚሽኑ ንብረት የሆነ እያንዳንዱ ጦር መሳሪያ እና ጥይት በግምጃ ቤት ውስጥም ሆነ በሰው እጅ ሙሉ በሙሉ ተመዝግቦ፣ በሃላፊ ተፈቅዶ እና ከወንጀል መከላከል ጋር ተናብቦ ህገ-ወጥ ዝውውርን ዜሮ ማድረግ።»
              </blockquote>
              <p>
                ዋና አላማው የግምጃ ቤት አስተዳደርን 100% ዲጂታል በማድረግ የጠፉ፣ የተሰረቁ ወይም ያለፈቃድ ከስቶር የወጡ የመንግስት መሳሪያዎች በየትኛውም ቦታ ፈቃድ ለማውጣት ሲቀርቡ በራስ-ሰር እንዲታወቁና እንዲያዙ ማስቻል ነው።
              </p>
            </div>
          </section>

          {/* 4. ግቦች እና የተፈቱ ችግሮች */}
          <section className="mb-7 border-b border-slate-200 pb-5">
            <h3 className="text-base font-black text-slate-950 font-serif flex items-center gap-2 mb-2.5">
              <Target className="h-5 w-5 text-amber-700" />
              4. የሲስተሙ ግቦች እና የሚቀርፋቸው ችግሮች
            </h3>
            <ul className="list-disc pl-12 text-xs sm:text-sm text-slate-800 space-y-1.5">
              <li><b>የገቢ ምክንያት እና ግምጃ ቤት ምዝገባ፦</b> መሳሪያ ወደ ስቶር ሲገባ በምን ምክንያት እንደገባ (በግዥ፣ ከፌዴራል፣ ከምርመራ፣ ወዘተ) ተመዝግቦ እንዲቀመጥ ያደርጋል።</li>
              <li><b>ያለፈቃድ የወጣና የተሰረቀ መሳሪያ ማገድ፦</b> በስቶር መኖር የነበረበት ወይም የጠፋ መሳሪያ በመከላከል በኩል ፈቃድ ለማውጣት ሲመጣ ወዲያውኑ ቀይ ማስጠንቀቂያ አሳይቶ «ተይዞ ለኮሚሽኑ ይመለስ» በማለት ያግዳል።</li>
              <li><b>የሃላፊ ፊርማና የማጽደቅ ቁጥጥር፦</b> የግምጃ ቤት አድሚኑ የወጪ ፎርም ሞልቶ ሳይፈርምና የግዥና ንብረት ሃላፊው ሳያጸድቅ መሳሪያ ወጪ አይሆንም።</li>
              <li><b>የጥይት እና ከሃይል መቀነስ ሚዛን፦</b> በስራ ላይ የተተኮሰ ጥይት እና በውሳኔ የተወሰደ/የወደመ መሳሪያ ከክምችት ቀንሶ ትክክለኛ ሚዛን ይሰጣል።</li>
            </ul>
          </section>

          {/* 5. ዋና ዋና ተግባራት */}
          <section className="mb-7 border-b border-slate-200 pb-5">
            <h3 className="text-base font-black text-slate-950 font-serif flex items-center gap-2 mb-3">
              <Cpu className="h-5 w-5 text-purple-700" />
              5. የሲስተሙ ዋና ዋና ተግባራት እና የአሰራር ሂደት
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-7 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="font-bold text-[#0B2240] flex items-center gap-1.5 mb-1">
                  <Warehouse className="h-4 w-4 text-emerald-700" /> 1. መሳሪያና ጥይት ወደ ግምጃ ቤት መመዝገብ
                </div>
                <p className="text-slate-700">
                  የሚሰራ (በስቶር)፣ የተበላሸ ወይም የጠፋ መሳሪያን ከንምራ ቁጥር፣ የገቢ ምክንያት፣ ግምጃ ቤት እና የመዝጋቢ ዲጂታል ፊርማ ጋር መመዝገብ፤ እንዲሁም የጥይትና ካርታ ስቶክ ማስተዳደር።
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="font-bold text-[#0B2240] flex items-center gap-1.5 mb-1">
                  <Send className="h-4 w-4 text-blue-700" /> 2. ወጪ ፎርም፣ ፊርማ እና የሃላፊ ማጽደቂያ
                </div>
                <p className="text-slate-700">
                  አድሚኑ የወጪ ፎርም ሞልቶ ሲፈርም ለግዥና ንብረት ሃላፊው ይላካል። ሃላፊው ሲያጸድቅ መሳሪያው «በሰው እጅ» ይሆናል፤ ከስቶር ጥይት ይቀነሳል።
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="font-bold text-[#0B2240] flex items-center gap-1.5 mb-1">
                  <Link2 className="h-4 w-4 text-indigo-700" /> 3. ከወንጀል መከላከል ጋር መናበብ
                </div>
                <p className="text-slate-700">
                  የጸደቀ መሳሪያ ወደ መከላከል ተልኮ መታወቂያ ሲታተም ግምጃ ቤቱ ጋር በቀጥታ ይታያል (መታወቂያውን ግምጃ ቤቱ ማየት እንጂ ማተም አይችልም)።
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="font-bold text-[#0B2240] flex items-center gap-1.5 mb-1">
                  <Flame className="h-4 w-4 text-amber-700" /> 4. ተኩስ መዝግብ፣ ጥገና እና ከሃይል መቀነስ
                </div>
                <p className="text-slate-700">
                  በስራ ላይ የተተኮሰ ጥይት መቀነስ፣ የተበላሸን ጠግኖ ወደ ስቶር መመለስ፣ ወይም የተወሰደ/የወደመ መሳሪያን በውሳኔ ቁጥር ከሃይል መቀነስ።
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:col-span-2">
                <div className="font-bold text-[#0B2240] flex items-center gap-1.5 mb-1">
                  <FolderOpen className="h-4 w-4 text-amber-700" /> 5. በፎልደር የተደራጁ ሪፖርቶች እና ፈጣን ማረጋገጫ
                </div>
                <p className="text-slate-700">
                  በ4 የተለያዩ ፎልደሮች (በመሳሪያ አይነት፣ በገቢ ምክንያት፣ የመሳሪያዎች ዝርዝር፣ የጥይትና ካርታ ሚዛን) የተደራጁ ሪፖርቶችን ክሊክ በማድረግ ማየትና ማተም።
                </p>
              </div>
            </div>
          </section>

          {/* 6. የሰው ኃይል እና ቁሳቁስ */}
          <section className="mb-7 border-b border-slate-200 pb-5">
            <h3 className="text-base font-black text-slate-950 font-serif flex items-center gap-2 mb-3">
              <Users className="h-5 w-5 text-blue-700" />
              6. የሚያስፈልገው የሰው ኃይል እና ቁሳቁስ (HR & Hardware)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-7 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <span className="font-bold text-slate-950 flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-blue-700" /> የሰው ኃይል መዋቅር
                </span>
                <ul className="list-disc pl-5 text-slate-700 space-y-1">
                  <li><b>የግዥ እና ንብረት አስተዳደር ሃላፊ (Approving Official)፦</b> የወጪ ጥያቄዎችን የሚመረምርና በዲጂታል ፊርማ የሚያጸድቅ/የሚሰርዝ።</li>
                  <li><b>የግምጃ ቤት አድሚን እና መዝጋቢ (Armory Admin)፦</b> መሳሪያና ጥይት የሚመዘግብ፣ ወጪ ፎርም የሚሞላ፣ ተኩስና መመለስ የሚያስገባ።</li>
                  <li><b>የስርዓት አስተዳዳሪ፦</b> የተጠቃሚ ስሞችን፣ የይለፍ ቃሎችን እና የመረጃ ደህንነትን የሚቆጣጠር።</li>
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <span className="font-bold text-slate-950 flex items-center gap-1.5">
                  <HardDrive className="h-4 w-4 text-amber-700" /> ሃርድዌር እና ሶፍትዌር
                </span>
                <ul className="list-disc pl-5 text-slate-700 space-y-1">
                  <li>ዴስክቶፕ ወይም ላፕቶፕ ኮምፒውተር (Core i3 እና ከዚያ በላይ)።</li>
                  <li>መደበኛ ፕሪንተር ለሪፖርቶች እና ለመዝገብ ሰነዶች ህትመት።</li>
                  <li>Google Chrome / Edge ብሮውዘር እና መሰረታዊ የኢንተርኔት ግንኙነት (ከመስመር ውጭ ድጋፍ ጋር)።</li>
                </ul>
              </div>
            </div>
          </section>

          {/* 7. ደህንነት እና ማጠቃለያ */}
          <section className="mb-6">
            <h3 className="text-base font-black text-slate-950 font-serif flex items-center gap-2 mb-2.5">
              <Award className="h-5 w-5 text-emerald-800" />
              7. የደህንነት ጥበቃ እና ማጠቃለያ
            </h3>
            <div className="text-xs sm:text-sm text-slate-800 space-y-2 pl-7">
              <p>
                ሲስተሙ በSalted SHA-256 ምስጠራ፣ በየክፍሉ የተለየ የተጠቃሚ ስምና የይለፍ ቃል እንዲሁም የስራ ሂደቱን ሚስጥራዊነት በሚጠብቅ የFirestore ደህንነት የተገነባ ነው።
              </p>
              <p>
                ይህን የግምጃ ቤት እና ቁጥጥር ሲስተም ከወንጀል መከላከል ጋር በማናበብ የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የጦር መሳሪያ ንብረቱን በከፍተኛ ጥንቃቄ፣ በግልጽነት እና በተጠያቂነት እንዲያስተዳድር ያስችለዋል።
              </p>
            </div>
          </section>

          {/* Official Footer Signatures & Seal */}
          <div className="mt-10 border-t-2 border-slate-900 pt-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 text-center text-xs">
              <div className="flex flex-col items-center">
                <span className="font-bold text-slate-700">ሲስተሙን ያዘጋጀው፦</span>
                <div className="h-12 w-32 my-1 flex items-center justify-center">
                  <img
                    src={branding.defaultRegistrarSignature}
                    alt="Registrar Signature"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <span className="font-extrabold text-slate-950">የቴክኖሎጂ ማስፋፊያ እና መረጃ ማዕከል</span>
                <span className="text-[10px] text-slate-600">ቤኒሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን</span>
              </div>

              <div className="flex flex-col items-center">
                <div className="h-20 w-20 my-1">
                  <img
                    src={branding.officialStampSeal}
                    alt="Official Stamp"
                    className="h-full w-full object-contain drop-shadow"
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-600">ይፋዊ ማህተም (Official Seal)</span>
              </div>

              <div className="flex flex-col items-center">
                <span className="font-bold text-slate-700">ያረጋገጠውና ያጸደቀው፦</span>
                <div className="h-12 w-32 my-1 flex items-center justify-center">
                  <img
                    src={branding.defaultApproverSignature}
                    alt="Approver Signature"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <span className="font-extrabold text-slate-950">ም/ኢ/ር ቢኒያም ይርሳው መጢና</span>
                <span className="text-[10px] text-slate-600 font-bold">የቴክኖሎጂ ማስፋፊያ እና መረጃ ማዕከል ኃላፊ</span>
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
};
