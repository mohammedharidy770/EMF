import { useCallback, useState } from 'react';
import { CheckCircle2, Flame, HelpCircle, Layers, Pause, Play, ShieldCheck, Video } from 'lucide-react';
import EddyCurrentsScene, { CoreType, EddyMode } from '../three/EddyCurrentsScene';

interface EddyCurrentsLabProps {
  observedStates: { solidCore: boolean; laminatedCore: boolean; furnace: boolean };
  onObserveState: (key: 'solidCore' | 'laminatedCore' | 'furnace') => void;
  onAskTutor: (prompt: string) => void;
}

export default function EddyCurrentsLab({
  observedStates,
  onObserveState,
  onAskTutor,
}: EddyCurrentsLabProps) {
  const [mode, setMode] = useState<EddyMode>('solid-plate');
  const [coreType, setCoreType] = useState<CoreType>('solid');
  const [frequency, setFrequency] = useState(5);
  const [isRunning, setIsRunning] = useState(true);
  const [resetCameraSeq, setResetCameraSeq] = useState(0);

  const [tempC, setTempC] = useState(25);
  const [powerLossW, setPowerLossW] = useState(0);

  const handleTempUpdate = useCallback((t: number, p: number) => {
    setTempC(t);
    setPowerLossW(p);
  }, []);

  const switchMode = (m: EddyMode) => {
    setMode(m);
    if (m === 'core-comparison') {
      onObserveState(coreType === 'solid' ? 'solidCore' : 'laminatedCore');
    } else if (m === 'furnace') {
      onObserveState('furnace');
    }
  };

  const switchCoreType = (c: CoreType) => {
    setCoreType(c);
    onObserveState(c === 'solid' ? 'solidCore' : 'laminatedCore');
  };

  const tempPercent = Math.min(100, ((tempC - 25) / (mode === 'furnace' ? 1525 : 235)) * 100);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#91A0B3]">القسم الرابع · التيارات الدوامية وتطبيقاتها</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F3F6FA] mt-1">
            مختبر التيارات الدوامية وأفران الحث
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className={`inline-flex items-center gap-1.5 ${observedStates.solidCore ? 'text-emerald-400' : 'text-[#91A0B3]'}`}>
            <CheckCircle2 className="w-4 h-4" />
            <span>القلب المصمت</span>
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span className={`inline-flex items-center gap-1.5 ${observedStates.laminatedCore ? 'text-emerald-400' : 'text-[#91A0B3]'}`}>
            <CheckCircle2 className="w-4 h-4" />
            <span>القلب المصفح</span>
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span className={`inline-flex items-center gap-1.5 ${observedStates.furnace ? 'text-emerald-400' : 'text-[#91A0B3]'}`}>
            <CheckCircle2 className="w-4 h-4" />
            <span>أفران الحث</span>
          </span>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-[#0B111A] border border-slate-800/80 rounded-2xl">
        <button
          onClick={() => switchMode('solid-plate')}
          className={`flex-1 min-w-[170px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'solid-plate'
              ? 'bg-[#50C8F0] text-[#05070B] font-bold'
              : 'text-[#91A0B3] hover:text-[#F3F6FA]'
          }`}
        >
          1. القطعة المعدنية المصمتة
        </button>
        <button
          onClick={() => switchMode('core-comparison')}
          className={`flex-1 min-w-[170px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'core-comparison'
              ? 'bg-[#50C8F0] text-[#05070B] font-bold'
              : 'text-[#91A0B3] hover:text-[#F3F6FA]'
          }`}
        >
          2. القلب المصمت والمصفح
        </button>
        <button
          onClick={() => switchMode('furnace')}
          className={`flex-1 min-w-[170px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'furnace'
              ? 'bg-[#FFAA52] text-[#05070B] font-bold'
              : 'text-[#91A0B3] hover:text-[#F3F6FA]'
          }`}
        >
          3. أفران الحث لصهر المعادن
        </button>
      </div>

      {/* Main Split Console */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 flex flex-col bg-[#0B111A] border border-slate-800/80 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#91A0B3]">
              {mode === 'solid-plate' && 'حركة لوح معدني مصمت داخل مجال مغناطيسي'}
              {mode === 'core-comparison' &&
                (coreType === 'solid'
                  ? 'نموذج 1: قلب حديدي مصمت (تيارات دوامية كبيرة)'
                  : 'نموذج 2: قلب حديدي مقسم إلى شرائح معزولة')}
              {mode === 'furnace' && 'محاكاة فرن الحث الكهربي عالي التردد'}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#50C8F0] text-[#05070B] cursor-pointer whitespace-nowrap"
              >
                {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isRunning ? 'إيقاف مؤقت' : 'تشغيل التجربة'}</span>
              </button>
              <button
                onClick={() => setResetCameraSeq((c) => c + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#111B28] text-[#91A0B3] hover:text-[#F3F6FA] border border-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Video className="w-3.5 h-3.5" />
                <span>ضبط الكاميرا</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[380px] sm:min-h-[430px]">
            <EddyCurrentsScene
              mode={mode}
              coreType={coreType}
              fieldFrequency={frequency}
              isRunning={isRunning}
              resetCameraSeq={resetCameraSeq}
              onTempUpdate={handleTempUpdate}
            />
          </div>

          {/* Live Thermal & Power Loss Bar */}
          <div className="grid grid-cols-2 gap-px bg-slate-800/70 border-t border-slate-800/80">
            <div className="bg-[#0B111A] p-4">
              <div className="text-xs text-[#91A0B3]">درجة حرارة المعدن اللحظية</div>
              <div dir="ltr" className="text-2xl font-bold font-mono-num text-[#FFAA52] mt-1">
                {tempC} °C
              </div>
              <div className="w-full h-1.5 bg-[#111B28] rounded-full overflow-hidden mt-2">
                <div
                  className="h-full bg-gradient-to-l from-rose-500 to-[#FFAA52] transition-all duration-150"
                  style={{ width: `${tempPercent}%` }}
                />
              </div>
            </div>
            <div className="bg-[#0B111A] p-4">
              <div className="text-xs text-[#91A0B3]">
                {mode === 'furnace' ? 'القدرة الحرارية للتسخين' : 'القدرة المفقودة كحرارة (P_loss)'}
              </div>
              <div dir="ltr" className="text-2xl font-bold font-mono-num text-[#50C8F0] mt-1">
                {powerLossW} W
              </div>
              <div className="text-[11px] text-[#91A0B3] mt-1.5">
                {mode === 'core-comparison' && coreType === 'laminated'
                  ? 'انخفاض الفقد بنسبة ~89% بفضل العزل بين الشرائح'
                  : 'تتناسب طرديًا مع مربع شدة التيارات الدوامية'}
              </div>
            </div>
          </div>
        </div>

        {/* Right Controls & Scientific Analysis */}
        <div className="xl:col-span-5 flex flex-col gap-5">
          {mode === 'core-comparison' && (
            <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-bold text-[#F3F6FA]">التبديل والمقارنة بين النموذجين</h2>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => switchCoreType('solid')}
                  className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer ${
                    coreType === 'solid'
                      ? 'bg-rose-500/15 border-rose-500/60 text-[#F3F6FA]'
                      : 'bg-[#111B28] border-slate-800 text-[#91A0B3] hover:text-[#F3F6FA]'
                  }`}
                >
                  <div className="font-bold text-sm">قلب حديدي مصمت</div>
                  <div className="text-xs text-[#91A0B3] mt-1">مسارات دائرية واسعة · فقد حراري مرتفع</div>
                </button>

                <button
                  onClick={() => switchCoreType('laminated')}
                  className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer ${
                    coreType === 'laminated'
                      ? 'bg-[#50C8F0]/15 border-[#50C8F0]/60 text-[#F3F6FA]'
                      : 'bg-[#111B28] border-slate-800 text-[#91A0B3] hover:text-[#F3F6FA]'
                  }`}
                >
                  <div className="font-bold text-sm">قلب حديدي مصفح</div>
                  <div className="text-xs text-[#91A0B3] mt-1">شرائح رقيقة معزولة · فقد منخفض جدًا</div>
                </button>
              </div>
            </div>
          )}

          <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#91A0B3]">
                {mode === 'solid-plate' ? 'سرعة حركة اللوح المعدني' : 'تردد تغير المجال المغناطيسي'}
              </span>
              <span dir="ltr" className="font-mono-num font-bold text-[#50C8F0]">
                {frequency}×
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={frequency}
              onChange={(e) => setFrequency(Number(e.target.value))}
              className="lab-slider w-full"
              aria-label="تردد تغير المجال المغناطيسي"
            />
          </div>

          <div className="bg-[#111B28] border border-slate-800 rounded-2xl p-5 space-y-3 flex-1">
            {mode === 'solid-plate' && (
              <>
                <div className="flex items-center gap-2 text-base font-bold text-[#F3F6FA]">
                  <Flame className="w-5 h-5 text-[#FFAA52]" />
                  <span>كيف تنشأ التيارات الدوامية في القطع المصمتة؟</span>
                </div>
                <p className="text-sm text-[#91A0B3] leading-relaxed">
                  عند حركة قطعة معدنية موصلة داخل مجال مغناطيسي (أو تعرضها لفيض متغير)، يقطع جسم المعدن خطوط الفيض فتتولد داخله تيارات مستحثة دائرية تشبه دوامات الماء.
                </p>
                <p className="text-sm text-[#91A0B3] leading-relaxed">
                  تؤدي مقاومة المعدن لمرور هذه التيارات إلى تحول جزء كبير من الطاقة الحركية والمغناطيسية إلى <strong className="text-[#FFAA52]">طاقة حرارية</strong> ترفع درجة حرارة القطعة وتعمل على إخماد حركتها.
                </p>
              </>
            )}

            {mode === 'core-comparison' && (
              <>
                <div className="flex items-center gap-2 text-base font-bold text-[#F3F6FA]">
                  {coreType === 'laminated' ? (
                    <ShieldCheck className="w-5 h-5 text-[#50C8F0]" />
                  ) : (
                    <Layers className="w-5 h-5 text-rose-400" />
                  )}
                  <span>لماذا تقلل الشرائح المعزولة التيارات الدوامية؟</span>
                </div>
                <p className="text-sm text-[#91A0B3] leading-relaxed">
                  في القلب المصمت، تجد التيارات الدوامية مساحة متصلة كبيرة ومقاومة صغيرة جدًا فتسري بشدة عالية وتُهدر الطاقة كحرارة قد تتلف ملفات المحول.
                </p>
                <p className="text-sm text-[#91A0B3] leading-relaxed">
                  عند تقسيم القلب إلى <strong className="text-[#50C8F0]">شرائح رقيقة من الحديد السيليكوني المعزولة</strong> عن بعضها بمادة عازلة (موازية للفيض)، تنقطع المسارات الواسعة وتزداد المقاومة الكهربائية بشدة فتتضاءل التيارات الدوامية.
                </p>
              </>
            )}

            {mode === 'furnace' && (
              <>
                <div className="flex items-center gap-2 text-base font-bold text-[#F3F6FA]">
                  <Flame className="w-5 h-5 text-[#FFAA52]" />
                  <span>الاستفادة من التيارات الدوامية: أفران الحث</span>
                </div>
                <p className="text-sm text-[#91A0B3] leading-relaxed">
                  رغم أن التيارات الدوامية تمثل فقدًا ضارًا في المحولات، إلا أنها تُستغل بذكاء في <strong className="text-[#FFAA52]">أفران الحث الكهربي</strong> لصهر المعادن دون أي تلامس مع لهب.
                </p>
                <p className="text-sm text-[#91A0B3] leading-relaxed">
                  يمرر تيار متردد عالي التردد في ملف نحاسي يلتف حول البوتقة المعدنية؛ فيتغير الفيض بسرعة فائقة وتتولد تيارات دوامية هائلة داخل المعدن ترفع حرارته تدريجيًا حتى الانصهار التام.
                </p>
              </>
            )}

            <button
              onClick={() =>
                onAskTutor(
                  'كيف تساعد الشرائح المعزولة في المحولات على تقليل التيارات الدوامية، وكيف نستفيد منها في أفران الحث؟'
                )
              }
              className="inline-flex items-center gap-2 text-xs text-[#50C8F0] hover:underline cursor-pointer pt-2"
            >
              <HelpCircle className="w-4 h-4" />
              <span>اسأل المعلم الذكي عن التيارات الدوامية</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
