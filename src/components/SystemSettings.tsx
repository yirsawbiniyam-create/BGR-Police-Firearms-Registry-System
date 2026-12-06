import React, { useState } from 'react';
import { useSystem } from '../context/SystemContext.tsx';
import {
  Upload,
  RotateCcw,
  Check,
  Shield,
  Flag,
  PenTool,
  Phone,
  Sparkles,
  Loader2,
  Wand2,
  KeyRound,
  Palette,
} from 'lucide-react';
import { compressImage } from '../utils/imageCompressor.ts';
import { SecuritySettings } from './SecuritySettings.tsx';

export const SystemSettings: React.FC = () => {
  const { branding, updateBranding, resetBrandingToDefaults } = useSystem();
  const [activeTab, setActiveTab] = useState<'branding' | 'security'>('branding');
  const [phone, setPhone] = useState(branding.contactPhone);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field:
      | 'policeLogo'
      | 'watermarkLogo'
      | 'bgrsFlag'
      | 'ethiopiaFlag'
      | 'officialStampSeal'
      | 'defaultApproverSignature'
      | 'defaultRegistrarSignature'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const compressedDataUrl = await compressImage(file, 1024, 1024, 0.96);

      if (field === 'policeLogo') {
        await updateBranding({
          policeLogo: compressedDataUrl,
          watermarkLogo: compressedDataUrl,
        });
      } else {
        await updateBranding({ [field]: compressedDataUrl });
      }
      triggerSuccess();
    } catch (err) {
      console.error('Failed to compress/save image:', err);
      alert('ምስሉን ማዘጋጀት አልተቻለም፤ እባክዎ እንደገና ይሞክሩ፡፡');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAutoConvertWatermark = async () => {
    if (!branding.policeLogo) return;
    setIsUploading(true);
    try {
      await updateBranding({ watermarkLogo: branding.policeLogo });
      triggerSuccess();
    } catch (err) {
      console.error('Failed to sync watermark:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const triggerSuccess = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    await updateBranding({ contactPhone: phone });
    setIsUploading(false);
    triggerSuccess();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('branding')}
          className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
            activeTab === 'branding'
              ? 'bg-[#0B2240] text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Palette className="h-4 w-4" />
          <span>የሲስተም አርማዎችና ሰንደቅ አላማዎች (Branding & Seals)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition cursor-pointer ${
            activeTab === 'security'
              ? 'bg-[#0B2240] text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <KeyRound className="h-4 w-4 text-amber-500" />
          <span>የደህንነት፣ የተጠቃሚዎች እና የይለፍ ቃል ማስተዳደሪያ (Security & Credentials)</span>
        </button>
      </div>

      {activeTab === 'security' ? (
        <SecuritySettings />
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0B2240]">
                የሲስተም አርማዎችና ሰንደቅ አላማዎች ማስተካከያ
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                አንዴ ያስገቧቸው ሎጎዎች፣ ሰንደቅ አላማዎችና ማህተሞች ሴቭ ሆነው ይቀመጣሉ፤ በተደጋጋሚ ማስገባት አይጠበቅብዎትም
              </p>
            </div>

            <button
              onClick={() => {
                if (confirm('ሁሉንም አርማዎችና ሰንደቅ አላማዎች ወደ ቀደመው ኦፊሴላዊ ቅርፅ መመለስ ይፈልጋሉ?')) {
                  resetBrandingToDefaults();
                  triggerSuccess();
                }
              }}
              className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" /> ወደ ነባሪ መልስ (Reset Defaults)
            </button>
          </div>

          {isUploading && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-900">
              <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
              <span>ምስሉን በማዘጋጀትና ፋየርስቶር (Firestore) ላይ በቀጥታ ሴቭ በማድረግ ላይ...</span>
            </div>
          )}

          {saveSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>ማስተካከያው በቀጥታ ፋየርስቶር (Firestore) ላይ ሴቭ ሆኗል!</span>
            </div>
          )}

          {/* Asset Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. Police Logo */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Shield className="h-4 w-4 text-[#B45309]" /> የቤኒሻንጉል ጉሙዝ ክልል ፖሊስ አርማ
                  </span>
                  <span className="text-[10px] text-slate-500">ዋና ሎጎ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በመግቢያው፣ በመታወቂያው እና በሰርቲፊኬቱ ራስጌና በዋተር ማርክ የሚያገለግል
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.policeLogo}
                    alt="Police Logo"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B2240] py-2.5 text-xs font-bold text-white hover:bg-[#13345E] transition">
                <Upload className="h-4 w-4 text-amber-300" /> አዲስ ሎጎ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'policeLogo')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 1.2. Watermark Logo */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#B45309]" /> የዋተር ማርክ ሎጎ (በክብ ውስጥ እንዳለ)
                  </span>
                  <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    ክብ ዋተር ማርክ
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በሰርቲፊኬቱ እና በመታወቂያው ጀርባ ላይ ሳይቆረጥ በክብ ውስጥ የሚቀመጥ ይፋዊ ዋተርማርክ
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-3 border border-slate-200 h-36 relative overflow-hidden">
                  <div className="h-28 w-28 overflow-hidden rounded-full flex items-center justify-center bg-white border border-slate-200">
                    <img
                      src={
                        !branding.policeLogo.startsWith('data:image/svg+xml')
                          ? branding.policeLogo
                          : branding.watermarkLogo || branding.policeLogo
                      }
                      alt="Watermark Logo"
                      className="h-full w-full rounded-full object-cover object-center"
                    />
                  </div>
                  <span className="absolute bottom-1 right-2 text-[9px] font-bold text-slate-400">
                    የክብ እይታ (Circular View)
                  </span>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleAutoConvertWatermark}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-50 border border-amber-300 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 transition"
                >
                  <Wand2 className="h-4 w-4 text-[#B45309]" /> ዋናውን ሎጎ እንዳለ ወደ ክብ ዋተርማርክ አድስ
                </button>
                <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                  <Upload className="h-4 w-4 text-[#0B2240]" /> የተለየ ዋተርማርክ ጫን
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'watermarkLogo')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* 2. BGRS Flag */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Flag className="h-4 w-4 text-emerald-700" /> የቤኒሻንጉል ጉሙዝ ክልል ሰንደቅ አላማ
                  </span>
                  <span className="text-[10px] text-slate-500">የግራ ራስጌ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በመታወቂያው እና በሰርቲፊኬቱ በስተግራ ራስጌ ላይ የሚቀመጥ
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.bgrsFlag}
                    alt="BGRS Flag"
                    className="max-h-full max-w-full object-contain rounded"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ የክልል ባንዲራ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'bgrsFlag')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 3. Ethiopian Flag */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Flag className="h-4 w-4 text-amber-600" /> የኢትዮጵያ ሰንደቅ አላማ
                  </span>
                  <span className="text-[10px] text-slate-500">የቀኝ ራስጌ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በመታወቂያው እና በሰርቲፊኬቱ በስተቀኝ ራስጌ ላይ የሚቀመጥ
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.ethiopiaFlag}
                    alt="Ethiopia Flag"
                    className="max-h-full max-w-full object-contain rounded"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ የሀገር ባንዲራ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'ethiopiaFlag')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 4. Approver Signature */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <PenTool className="h-4 w-4 text-[#0B2240]" /> የኮማንደር / የስራ ሂደት ሃላፊ ፊርማ
                  </span>
                  <span className="text-[10px] text-slate-500">ኦፊሴላዊ ማረጋገጫ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  ሃላፊው ሲያጸድቅ በመታወቂያው እና በሰርቲፊኬቱ ላይ በራስ-ሰር የሚተገበር
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.defaultApproverSignature}
                    alt="Approver Signature"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ የሃላፊ ፊርማ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'defaultApproverSignature')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 5. Registrar Signature */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <PenTool className="h-4 w-4 text-[#0B2240]" /> የመዝጋቢው ፖሊስ ባለስልጣን ፊርማ
                  </span>
                  <span className="text-[10px] text-slate-500">የመዝጋቢ ፊርማ</span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በምዝገባ ሰርቲፊኬት እና ሰነዶች ላይ በመዝጋቢነት የሚቀመጥ ፊርማ
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.defaultRegistrarSignature}
                    alt="Registrar Signature"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ የመዝጋቢ ፊርማ ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'defaultRegistrarSignature')}
                  className="hidden"
                />
              </label>
            </div>

            {/* 6. Official Stamp & Seal */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-bold text-[#0B2240] flex items-center gap-2">
                    <Shield className="h-4 w-4 text-rose-600" /> የፖሊስ ኮሚሽኑ ይፋዊ ማህተም
                  </span>
                  <span className="text-[10px] text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    ቀይ ማህተም
                  </span>
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  በምዝገባ ሰርቲፊኬት እና ሰነዶች ላይ ህጋዊ ማህተም ሆኖ በራስ-ሰር የሚተገበር
                </p>
                <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 border border-slate-200 h-36">
                  <img
                    src={branding.officialStampSeal}
                    alt="Official Stamp Seal"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
              <label className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-100 border border-slate-300 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-200 transition">
                <Upload className="h-4 w-4 text-[#0B2240]" /> አዲስ ይፋዊ ማህተም ጫን
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'officialStampSeal')}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Emergency Contact Phone Config */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-bold text-[#0B2240] mb-2 flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#B45309]" /> በመታወቂያው ጀርባ ላይ የሚታተም የፖሊስ ኮሚሽን ስልክ ቁጥር
            </h3>
            <p className="text-xs text-slate-600 mb-4">
              በመታወቂያው ጀርባ ላይ በጥብቅ ማሳሰቢያው ስር የሚጻፈው ስልክ ቁጥር
            </p>
            <form onSubmit={handleSavePhone} className="flex gap-3 max-w-md">
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm text-slate-900 focus:border-[#0B2240] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#0B2240] px-5 py-2 text-xs font-bold text-white hover:bg-[#13345E] transition cursor-pointer"
              >
                አስቀምጥ
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
};
