import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Gauge,
  HelpCircle,
  Pause,
  RotateCcw,
  Turtle,
  Video,
} from 'lucide-react';
import FaradayExperimentScene, {
  FaradayTelemetry,
  MagnetCommand,
} from '../three/FaradayExperimentScene';

interface FaradayExperimentLabProps {
  observedStates: { approach: boolean; retreat: boolean; stop: boolean };
  onObserveState: (key: 'approach' | 'retreat' | 'stop') => void;
  onAskTutor: (prompt: string) => void;
}

export default function FaradayExperimentLab({
  observedStates,
  onObserveState,
  onAskTutor,
}: FaradayExperimentLabProps) {
  const [turns, setTurns] = useState(400);
  const [magnetStrength, setMagnetStrength] = useState(1.0);
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  const [slowMotion, setSlowMotion] = useState(false);
  const [commandSignal, setCommandSignal] = useState<{ type: MagnetCommand; seq: number } | null>(
    null
  );
  const [resetCameraSeq, setResetCameraSeq] = useState(0);
  const [hasMovedOnce, setHasMovedOnce] = useState(false);

  const [telemetry, setTelemetry] = useState<FaradayTelemetry>({
    flux: 0.001,
    dPhiDt: 0,
    emf: 0,
    current: 0,
    magnetX: -2.4,
    velocity: 0,
    motionState: 'stopped',
  });

  const sendCommand = (type: MagnetCommand) => {
    setCommandSignal((prev) => ({ type, seq: (prev?.seq ?? 0) + 1 }));
    if (type === 'approach' || type === 'retreat') {
      setHasMovedOnce(true);
    }
  };

  const handleTelemetry = useCallback((data: FaradayTelemetry) => {
    setTelemetry(data);
    if (data.motionState === 'approaching') {
      setHasMovedOnce(true);
    }
  }, []);

  useEffect(() => {
    if (telemetry.motionState === 'approaching' && !observedStates.approach) {
      onObserveState('approach');
    } else if (telemetry.motionState === 'retreating' && !observedStates.retreat) {
      onObserveState('retreat');
    } else if (telemetry.motionState === 'stopped' && hasMovedOnce && !observedStates.stop) {
      onObserveState('stop');
    }
  }, [telemetry.motionState, hasMovedOnce, observedStates, onObserveState]);

  const statusExplanation =
    telemetry.motionState === 'approaching'
      ? {
          title: 'تقريب المغناطيس: يتزايد الفيض المغناطيسي',
          tone: 'text-[#50C8F0] border-[#50C8F0]/40 bg-[#50C8F0]/10',
          detail:
            'أثناء اقتراب المغناطيس تزداد خطوط الفيض التي تقطع لفات الملف (ΔΦ/Δt > 0)، فتتحرك إبرة الجلفانومتر في اتجاه معين دلالة على تولد تيار مستحث لحظي.',
        }
      : telemetry.motionState === 'retreating'
      ? {
          title: 'إبعاد المغناطيس: يتناقص الفيض وينعكس التيار',
          tone: 'text-[#FFAA52] border-[#FFAA52]/40 bg-[#FFAA52]/10',
          detail:
            'عند إبعاد المغناطيس يقل عدد خطوط الفيض القاطعة للملف (ΔΦ/Δt < 0)، فتنعكس إشارة القوة الدافعة المستحثة وتتحرك إبرة الجلفانومتر في الاتجاه المعاكس.',
        }
      : {
          title: 'لا يتولد تيار مستحث عند ثبات الفيض المغناطيسي',
          tone: 'text-[#91A0B3] border-slate-700/80 bg-[#111B28]',
          detail:
            'عند توقف المغناطيس يصبح الفيض المغناطيسي ثابتًا مهما كانت شدته (ΔΦ/Δt = 0)، فتعود إبرة الجلفانومتر فورًا إلى الصفر وينعدم التيار المستحث.',
        };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#91A0B3]">
            القسم الأول · المحاكاة الفيزيائية ثلاثية الأبعاد
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F3F6FA] mt-1">
            تجربة فاراداي للحث الكهرومغناطيسي
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 ${
              observedStates.approach ? 'text-emerald-400' : 'text-[#91A0B3]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>ملاحظة التقريب</span>
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span
            className={`inline-flex items-center gap-1.5 ${
              observedStates.retreat ? 'text-emerald-400' : 'text-[#91A0B3]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>ملاحظة الإبعاد</span>
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span
            className={`inline-flex items-center gap-1.5 ${
              observedStates.stop ? 'text-emerald-400' : 'text-[#91A0B3]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>ملاحظة الثبات</span>
          </span>
        </div>
      </div>

      {/* Main Split Console: 3D Stage + Control Deck */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* 3D Viewport Stage */}
        <div className="xl:col-span-8 flex flex-col bg-[#0B111A] border border-slate-800/80 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#91A0B3]">
              اسحب المغناطيس مباشرة بالماوس على المسار، أو استخدم أزرار التحكم بالأسفل
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSlowMotion((s) => !s)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  slowMotion
                    ? 'bg-[#FFAA52]/20 text-[#FFAA52] border-[#FFAA52]/50'
                    : 'bg-[#111B28] text-[#91A0B3] border-slate-700 hover:text-[#F3F6FA]'
                }`}
              >
                <Turtle className="w-3.5 h-3.5" />
                <span>{slowMotion ? 'حركة بطيئة جدًا (0.2x) مفعلة' : 'تشغيل ببطء شديد'}</span>
              </button>
              <button
                onClick={() => setResetCameraSeq((c) => c + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#111B28] text-[#91A0B3] hover:text-[#F3F6FA] border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Video className="w-3.5 h-3.5" />
                <span>ضبط الكاميرا</span>
              </button>
            </div>
          </div>

          <div className="relative flex-1 min-h-[390px] sm:min-h-[460px]">
            <FaradayExperimentScene
              turns={turns}
              magnetStrength={magnetStrength}
              speedMultiplier={speedMultiplier}
              slowMotion={slowMotion}
              commandSignal={commandSignal}
              resetCameraSeq={resetCameraSeq}
              onTelemetry={handleTelemetry}
            />
          </div>

          {/* Live Physics Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-800/70 border-t border-slate-800/80">
            <div className="bg-[#0B111A] p-3.5">
              <div className="text-[11px] text-[#91A0B3]">الفيض المغناطيسي (Φ)</div>
              <div dir="ltr" className="text-lg font-bold font-mono-num text-[#50C8F0] mt-0.5">
                {(telemetry.flux * 1000).toFixed(2)} mWb
              </div>
            </div>
            <div className="bg-[#0B111A] p-3.5">
              <div className="text-[11px] text-[#91A0B3]">معدل التغير (ΔΦ / Δt)</div>
              <div dir="ltr" className="text-lg font-bold font-mono-num text-[#7D9DFF] mt-0.5">
                {(telemetry.dPhiDt * 1000).toFixed(2)} mWb/s
              </div>
            </div>
            <div className="bg-[#0B111A] p-3.5">
              <div className="text-[11px] text-[#91A0B3]">القوة الدافعة (EMF)</div>
              <div
                dir="ltr"
                className={`text-lg font-bold font-mono-num mt-0.5 ${
                  Math.abs(telemetry.emf) < 0.15
                    ? 'text-[#91A0B3]'
                    : telemetry.emf > 0
                    ? 'text-[#50C8F0]'
                    : 'text-[#FFAA52]'
                }`}
              >
                {telemetry.emf >= 0 ? '+' : ''}
                {telemetry.emf.toFixed(2)} V
              </div>
            </div>
            <div className="bg-[#0B111A] p-3.5">
              <div className="text-[11px] text-[#91A0B3]">التيار المستحث (I)</div>
              <div dir="ltr" className="text-lg font-bold font-mono-num text-[#F3F6FA] mt-0.5">
                {telemetry.current >= 0 ? '+' : ''}
                {telemetry.current.toFixed(1)} mA
              </div>
            </div>
          </div>
        </div>

        {/* Control & Explanation Column */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* Dynamic State Banner */}
          <div className={`rounded-2xl border p-5 space-y-2 transition-colors ${statusExplanation.tone}`}>
            <div className="flex items-center gap-2 font-bold text-base">
              <Gauge className="w-5 h-5 shrink-0" />
              <span>{statusExplanation.title}</span>
            </div>
            <p className="text-sm leading-relaxed text-[#F3F6FA]/90">{statusExplanation.detail}</p>
          </div>

          {/* Magnet Movement Controls */}
          <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-[#F3F6FA]">التحكم في حركة المغناطيس</h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => sendCommand('approach')}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#50C8F0] hover:bg-[#3cb8e0] text-[#05070B] font-bold text-sm transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>تقريب المغناطيس</span>
              </button>

              <button
                onClick={() => sendCommand('retreat')}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#FFAA52] hover:bg-[#f09a3f] text-[#05070B] font-bold text-sm transition-colors cursor-pointer"
              >
                <span>إبعاد المغناطيس</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => sendCommand('stop')}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111B28] hover:bg-[#19283b] border border-slate-700 text-[#F3F6FA] font-medium text-sm transition-colors cursor-pointer"
              >
                <Pause className="w-4 h-4" />
                <span>إيقاف المغناطيس</span>
              </button>

              <button
                onClick={() => sendCommand('reset')}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111B28] hover:bg-[#19283b] border border-slate-700 text-[#91A0B3] hover:text-[#F3F6FA] font-medium text-sm transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة التجربة</span>
              </button>
            </div>

            {/* Speed Multiplier Buttons + Slider */}
            <div className="pt-3 border-t border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#91A0B3]">سرعة حركة المغناطيس</span>
                <span dir="ltr" className="font-mono-num font-semibold text-[#50C8F0]">
                  {speedMultiplier.toFixed(1)}×
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSpeedMultiplier((v) => Math.max(0.4, +(v - 0.3).toFixed(1)))}
                  className="px-3 py-2 rounded-lg bg-[#111B28] hover:bg-[#1a293d] border border-slate-700 text-xs text-[#F3F6FA] cursor-pointer whitespace-nowrap"
                >
                  تقليل السرعة
                </button>
                <input
                  type="range"
                  min={0.4}
                  max={2.8}
                  step={0.2}
                  value={speedMultiplier}
                  onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
                  className="lab-slider flex-1"
                  aria-label="سرعة حركة المغناطيس"
                />
                <button
                  onClick={() => setSpeedMultiplier((v) => Math.min(2.8, +(v + 0.3).toFixed(1)))}
                  className="px-3 py-2 rounded-lg bg-[#111B28] hover:bg-[#1a293d] border border-slate-700 text-xs text-[#F3F6FA] cursor-pointer whitespace-nowrap"
                >
                  زيادة السرعة
                </button>
              </div>
            </div>

            {/* Magnet Strength Slider */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#91A0B3]">شدة المغناطيس (قوة القطب)</span>
                <span dir="ltr" className="font-mono-num font-semibold text-[#7D9DFF]">
                  {magnetStrength.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.1}
                value={magnetStrength}
                onChange={(e) => setMagnetStrength(Number(e.target.value))}
                className="lab-slider w-full"
                aria-label="شدة المغناطيس"
              />
            </div>

            {/* Coil Turns Slider */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#91A0B3]">عدد لفات الملف (N)</span>
                <span dir="ltr" className="font-mono-num font-semibold text-[#FFAA52]">
                  {turns} لفة
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={1000}
                step={50}
                value={turns}
                onChange={(e) => setTurns(Number(e.target.value))}
                className="lab-slider w-full"
                aria-label="عدد لفات الملف"
              />
            </div>
          </div>

          {/* Ask AI Tutor contextual shortcut */}
          <button
            onClick={() =>
              onAskTutor(
                'لماذا لا يتولد تيار مستحث عند توقف المغناطيس داخل الملف، ولماذا ينعكس اتجاه التيار عند إبعاده؟'
              )
            }
            className="flex items-center justify-between p-4 rounded-2xl bg-[#111B28] hover:bg-[#182638] border border-slate-800 text-sm text-[#F3F6FA] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-5 h-5 text-[#50C8F0]" />
              <span>اسأل المعلم الذكي عن ملاحظات تجربة فاراداي</span>
            </div>
            <ArrowLeft className="w-4 h-4 text-[#91A0B3]" />
          </button>
        </div>
      </div>
    </div>
  );
}
