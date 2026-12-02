import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FlipHorizontal2,
  Hand,
  HelpCircle,
  Pause,
  RotateCcw,
  Video,
  Zap,
} from 'lucide-react';
import LenzLawScene, { LenzCommand, LenzTelemetry } from '../three/LenzLawScene';

interface LenzLawLabProps {
  observedStates: { northApproach: boolean; northRetreat: boolean; flippedPole: boolean };
  onObserveState: (key: 'northApproach' | 'northRetreat' | 'flippedPole') => void;
  onAskTutor: (prompt: string) => void;
}

export default function LenzLawLab({
  observedStates,
  onObserveState,
  onAskTutor,
}: LenzLawLabProps) {
  const [facingPole, setFacingPole] = useState<'N' | 'S'>('N');
  const [commandSignal, setCommandSignal] = useState<{ type: LenzCommand; seq: number } | null>(null);
  const [resetCameraSeq, setResetCameraSeq] = useState(0);

  const [telemetry, setTelemetry] = useState<LenzTelemetry>({
    facingPole: 'N',
    motion: 'stopped',
    inducedNearPole: 'none',
    forceType: 'none',
    clockRule: 'none',
    mechanicalWorkRate: 0,
  });

  const sendCommand = (type: LenzCommand) => {
    setCommandSignal((prev) => ({ type, seq: (prev?.seq ?? 0) + 1 }));
  };

  const handleFlipPole = () => {
    setFacingPole((p) => (p === 'N' ? 'S' : 'N'));
    onObserveState('flippedPole');
  };

  const handleTelemetry = useCallback((data: LenzTelemetry) => {
    setTelemetry(data);
  }, []);

  useEffect(() => {
    if (telemetry.facingPole === 'N' && telemetry.motion === 'approaching' && !observedStates.northApproach) {
      onObserveState('northApproach');
    } else if (telemetry.facingPole === 'N' && telemetry.motion === 'retreating' && !observedStates.northRetreat) {
      onObserveState('northRetreat');
    }
  }, [telemetry.facingPole, telemetry.motion, observedStates, onObserveState]);

  const isRepulsion = telemetry.forceType === 'repulsion';
  const isAttraction = telemetry.forceType === 'attraction';

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#91A0B3]">القسم الثالث · تحديد اتجاه التيار المستحث وبقاء الطاقة</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F3F6FA] mt-1">
            قاعدة لنز (Lenz&apos;s Law)
          </h1>
          <p className="text-sm text-[#91A0B3] mt-1">
            يكون اتجاه التيار المستحث بحيث يعاكس <strong className="text-[#F3F6FA]">التغير في الفيض المغناطيسي</strong> المسبب له، وليس بالضرورة المجال الأصلي نفسه.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className={`inline-flex items-center gap-1.5 ${observedStates.northApproach ? 'text-emerald-400' : 'text-[#91A0B3]'}`}>
            <CheckCircle2 className="w-4 h-4" />
            <span>حالة التقريب</span>
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span className={`inline-flex items-center gap-1.5 ${observedStates.northRetreat ? 'text-emerald-400' : 'text-[#91A0B3]'}`}>
            <CheckCircle2 className="w-4 h-4" />
            <span>حالة الإبعاد</span>
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span className={`inline-flex items-center gap-1.5 ${observedStates.flippedPole ? 'text-emerald-400' : 'text-[#91A0B3]'}`}>
            <CheckCircle2 className="w-4 h-4" />
            <span>قلب القطب S/N</span>
          </span>
        </div>
      </div>

      {/* Main 3D Stage + Right Explanation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 flex flex-col bg-[#0B111A] border border-slate-800/80 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#91A0B3]">
              القطب المواجه للملف حاليًا:{' '}
              <strong className={facingPole === 'N' ? 'text-rose-400' : 'text-blue-400'}>
                {facingPole === 'N' ? 'القطب الشمالي (N)' : 'القطب الجنوبي (S)'}
              </strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleFlipPole}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#111B28] hover:bg-[#19283b] text-[#50C8F0] border border-slate-700 cursor-pointer whitespace-nowrap"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                <span>قلب المغناطيس ({facingPole === 'N' ? 'إلى S' : 'إلى N'})</span>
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
            <LenzLawScene
              facingPole={facingPole}
              commandSignal={commandSignal}
              resetCameraSeq={resetCameraSeq}
              onTelemetry={handleTelemetry}
            />
          </div>

          {/* Action Bar */}
          <div className="p-4 bg-[#0B111A] border-t border-slate-800/80 flex flex-wrap gap-3">
            <button
              onClick={() => sendCommand('approach')}
              className="flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#50C8F0] hover:bg-[#3cb8e0] text-[#05070B] font-bold text-sm cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>تقريب القطب {facingPole}</span>
            </button>
            <button
              onClick={() => sendCommand('retreat')}
              className="flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFAA52] hover:bg-[#f09a3f] text-[#05070B] font-bold text-sm cursor-pointer"
            >
              <span>إبعاد القطب {facingPole}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => sendCommand('stop')}
              className="px-4 py-2.5 rounded-xl bg-[#111B28] hover:bg-[#19283b] border border-slate-700 text-[#F3F6FA] text-sm cursor-pointer inline-flex items-center gap-1.5"
            >
              <Pause className="w-4 h-4" />
              <span>إيقاف</span>
            </button>
            <button
              onClick={() => sendCommand('reset')}
              className="px-4 py-2.5 rounded-xl bg-[#111B28] hover:bg-[#19283b] border border-slate-700 text-[#91A0B3] text-sm cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة</span>
            </button>
          </div>
        </div>

        {/* Visual Rules & Energy Conservation */}
        <div className="xl:col-span-5 flex flex-col gap-5">
          {/* Induced Pole & Force Status */}
          <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-[#F3F6FA]">التحليل اللحظي للظاهرة</h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#111B28] border border-slate-800 rounded-xl p-3.5">
                <div className="text-xs text-[#91A0B3]">القطب المستحث القريب</div>
                <div
                  className={`text-lg font-bold mt-1 ${
                    telemetry.inducedNearPole === 'N'
                      ? 'text-rose-400'
                      : telemetry.inducedNearPole === 'S'
                      ? 'text-blue-400'
                      : 'text-[#91A0B3]'
                  }`}
                >
                  {telemetry.inducedNearPole === 'N'
                    ? 'قطب شمالي (N)'
                    : telemetry.inducedNearPole === 'S'
                    ? 'قطب جنوبي (S)'
                    : 'لا يوجد (المغناطيس ساكن)'}
                </div>
              </div>

              <div className="bg-[#111B28] border border-slate-800 rounded-xl p-3.5">
                <div className="text-xs text-[#91A0B3]">القوة المتبادلة</div>
                <div
                  className={`text-lg font-bold mt-1 ${
                    isRepulsion
                      ? 'text-rose-400'
                      : isAttraction
                      ? 'text-[#50C8F0]'
                      : 'text-[#91A0B3]'
                  }`}
                >
                  {isRepulsion ? 'قوة تنافر' : isAttraction ? 'قوة تجاذب' : 'منعدمة'}
                </div>
              </div>
            </div>

            <p className="text-sm text-[#91A0B3] leading-relaxed bg-[#111B28] border border-slate-800 rounded-xl p-3.5">
              {telemetry.motion === 'approaching'
                ? `عند تقريب القطب (${telemetry.facingPole}) يزداد الفيض في الملف، فيتكون على الوجه القريب قطب مماثل (${telemetry.inducedNearPole}) ليُحدث تنافرًا يعاكس الاقتراب.`
                : telemetry.motion === 'retreating'
                ? `عند إبعاد القطب (${telemetry.facingPole}) يتناقص الفيض في الملف، فيتكون على الوجه القريب قطب مخالف (${telemetry.inducedNearPole}) ليُحدث تجاذبًا يعاكس الابتعاد.`
                : 'حرّك المغناطيس (أو اسحبه بالماوس) لمشاهدة تكون القطب المعاكس واتجاه المجال المستحث البرتقالي.'}
            </p>
          </div>

          {/* Clock Face Rule & Right Hand Grip Rule */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Clock Face Rule SVG */}
            <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-4 flex flex-col items-center text-center space-y-2.5">
              <div className="text-xs font-bold text-[#F3F6FA]">قاعدة عقارب الساعة</div>
              <svg viewBox="0 0 120 120" className="w-24 h-24">
                <circle cx="60" cy="60" r="46" fill="#111B28" stroke="#334155" strokeWidth="3" />
                {telemetry.clockRule === 'ccw' && (
                  <>
                    <path
                      d="M 60 14 A 46 46 0 0 0 16 74"
                      fill="none"
                      stroke="#50C8F0"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <polygon points="10,68 23,70 15,82" fill="#50C8F0" />
                    <text x="60" y="68" textAnchor="middle" fill="#f87171" fontSize="34" fontWeight="bold" fontFamily="IBM Plex Mono">
                      N
                    </text>
                  </>
                )}
                {telemetry.clockRule === 'cw' && (
                  <>
                    <path
                      d="M 60 14 A 46 46 0 0 1 104 74"
                      fill="none"
                      stroke="#FFAA52"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <polygon points="110,68 97,70 105,82" fill="#FFAA52" />
                    <text x="60" y="68" textAnchor="middle" fill="#60a5fa" fontSize="34" fontWeight="bold" fontFamily="IBM Plex Mono">
                      S
                    </text>
                  </>
                )}
                {telemetry.clockRule === 'none' && (
                  <text x="60" y="66" textAnchor="middle" fill="#91A0B3" fontSize="14">
                    ساكن
                  </text>
                )}
              </svg>
              <div className="text-xs text-[#91A0B3]">
                {telemetry.clockRule === 'ccw'
                  ? 'عكس عقارب الساعة ⇐ قطب شمالي N'
                  : telemetry.clockRule === 'cw'
                  ? 'مع عقارب الساعة ⇐ قطب جنوبي S'
                  : 'N عكس العقارب · S مع العقارب'}
              </div>
            </div>

            {/* Right-Hand Rule Card */}
            <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#F3F6FA]">
                <Hand className="w-4 h-4 text-[#FFAA52]" />
                <span>قاعدة اليد اليمنى لأمبير</span>
              </div>
              <p className="text-xs text-[#91A0B3] leading-relaxed">
                عند التفاف أصابع اليد اليمنى مع اتجاه <strong className="text-[#FFAA52]">التيار المستحث</strong> في اللفات، يشير الإبهام مباشرةً إلى <strong className="text-rose-400">القطب الشمالي (N)</strong> للمجال المستحث داخل الملف.
              </p>
              <div className="text-[11px] font-mono-num text-[#50C8F0] bg-[#111B28] rounded-lg p-2 border border-slate-800">
                {telemetry.inducedNearPole === 'N'
                  ? 'الإبهام يشير يسارًا نحو المغناطيس (N قريب)'
                  : telemetry.inducedNearPole === 'S'
                  ? 'الإبهام يشير يمينًا بعيدًا عن المغناطيس (N بعيد)'
                  : 'في انتظار حركة المغناطيس...'}
              </div>
            </div>
          </div>

          {/* Conservation of Energy Explanation */}
          <div className="bg-[#111B28] border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#F3F6FA]">
                <Zap className="w-4 h-4 text-[#50C8F0]" />
                <span>لماذا تحقق قاعدة لنز قانون بقاء الطاقة؟</span>
              </div>
              <span dir="ltr" className="text-xs font-mono-num text-[#FFAA52]">
                P_mech = {telemetry.mechanicalWorkRate.toFixed(1)} W
              </span>
            </div>

            <div className="w-full h-2 bg-[#05070B] rounded-full overflow-hidden border border-slate-800">
              <div
                className="h-full bg-[#FFAA52] transition-all duration-150"
                style={{ width: `${Math.min(100, telemetry.mechanicalWorkRate * 4)}%` }}
              />
            </div>

            <p className="text-xs text-[#91A0B3] leading-relaxed">
              عند التقريب نقاوم <strong className="text-[#F3F6FA]">التنافر</strong> وعند الإبعاد نقاوم <strong className="text-[#F3F6FA]">التجاذب</strong>؛ في الحالتين يبذل الشخص شغلًا ميكانيكيًا للتغلب على القوة المعاكسة، ويتحول هذا الشغل إلى <strong className="text-[#50C8F0]">طاقة كهربية</strong> في الملف.
            </p>

            <button
              onClick={() => onAskTutor('اشرح لي قاعدة لنز بطريقة مبسطة وكيف ترتبط بقانون بقاء الطاقة.')}
              className="inline-flex items-center gap-2 text-xs text-[#50C8F0] hover:underline cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>اسأل المعلم الذكي عن قاعدة لنز</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
