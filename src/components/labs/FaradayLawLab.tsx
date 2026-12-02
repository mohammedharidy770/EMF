import { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { HelpCircle, Pause, Play, RotateCcw, Video } from 'lucide-react';
import FaradayLawScene, { FaradayLawMode } from '../three/FaradayLawScene';

interface FaradayLawLabProps {
  onCompleteLab: () => void;
  onAskTutor: (prompt: string) => void;
}

export default function FaradayLawLab({ onCompleteLab, onAskTutor }: FaradayLawLabProps) {
  const [activeExp, setActiveExp] = useState<FaradayLawMode>('theta');
  const [turns, setTurns] = useState(200);

  // Parameters for B-change experiment
  const [b1, setB1] = useState(0.4);
  const [b2, setB2] = useState(1.2);

  // Parameters for A-change experiment
  const [a1, setA1] = useState(0.03);
  const [a2, setA2] = useState(0.08);

  // Parameters for θ rotation experiment & general law
  const [bConst, setBConst] = useState(0.8);
  const [aConst, setAConst] = useState(0.05);
  const [angleDeg, setAngleDeg] = useState(90); // 90° = perpendicular (max flux)
  const [startFromPerp, setStartFromPerp] = useState(true);
  const [deltaT, setDeltaT] = useState(0.2);
  const [isRotating, setIsRotating] = useState(false);

  const [resetCameraSeq, setResetCameraSeq] = useState(0);

  // Mark lab explored when student interacts across modes
  const [visitedModes, setVisitedModes] = useState<Record<FaradayLawMode, boolean>>({
    B: false,
    A: false,
    theta: true,
  });

  const switchExp = (m: FaradayLawMode) => {
    setActiveExp(m);
    setIsRotating(false);
    setVisitedModes((prev) => {
      const next = { ...prev, [m]: true };
      if (next.B && next.A && next.theta) {
        onCompleteLab();
      }
      return next;
    });
  };

  // Continuous rotation animation when playing
  useEffect(() => {
    if (!isRotating || activeExp !== 'theta') return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setAngleDeg((prev) => (prev + dt * 65) % 360);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isRotating, activeExp]);

  // Physics Calculations
  const calc = useMemo(() => {
    const sinTheta = Math.sin((angleDeg * Math.PI) / 180);
    if (activeExp === 'B') {
      const phi1 = b1 * aConst * sinTheta;
      const phi2 = b2 * aConst * sinTheta;
      const dPhi = aConst * sinTheta * (b2 - b1);
      const emf = -turns * (dPhi / deltaT);
      return {
        phiCurrent: phi2,
        phi1,
        phi2,
        dPhi,
        absDPhi: Math.abs(dPhi),
        emf,
        sceneB: b2,
        sceneA: aConst,
        sceneTheta: angleDeg,
      };
    }
    if (activeExp === 'A') {
      const phi1 = bConst * a1 * sinTheta;
      const phi2 = bConst * a2 * sinTheta;
      const dPhi = bConst * sinTheta * (a2 - a1);
      const emf = -turns * (dPhi / deltaT);
      return {
        phiCurrent: phi2,
        phi1,
        phi2,
        dPhi,
        absDPhi: Math.abs(dPhi),
        emf,
        sceneB: bConst,
        sceneA: a2,
        sceneTheta: angleDeg,
      };
    }

    // Mode: theta rotation
    const theta0 = startFromPerp ? 90 : 0;
    const phi1 = bConst * aConst * Math.sin((theta0 * Math.PI) / 180);
    const phi2 = bConst * aConst * sinTheta;
    const dPhi = phi2 - phi1;
    const emf = -turns * (dPhi / deltaT);
    return {
      phiCurrent: phi2,
      phi1,
      phi2,
      dPhi,
      absDPhi: Math.abs(dPhi),
      emf,
      sceneB: bConst,
      sceneA: aConst,
      sceneTheta: angleDeg,
    };
  }, [activeExp, b1, b2, a1, a2, bConst, aConst, angleDeg, deltaT, turns, startFromPerp]);

  // Chart.js: Dual time-series chart for Φ(t) and EMF(t) + Speed/Δt relationship
  const waveChartCanvasRef = useRef<HTMLCanvasElement>(null);
  const speedChartCanvasRef = useRef<HTMLCanvasElement>(null);
  const waveChartRef = useRef<Chart | null>(null);
  const speedChartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const waveCanvas = waveChartCanvasRef.current;
    const speedCanvas = speedChartCanvasRef.current;
    if (!waveCanvas || !speedCanvas) return;

    waveChartRef.current?.destroy();
    speedChartRef.current?.destroy();

    const labels = Array.from({ length: 37 }, (_, i) => `${i * 10}°`);
    const phiSeries = labels.map((_, i) => {
      const rad = ((i * 10) * Math.PI) / 180;
      return +(bConst * aConst * Math.sin(rad) * 1000).toFixed(2); // mWb
    });
    const emfSeries = labels.map((_, i) => {
      const rad = ((i * 10) * Math.PI) / 180;
      // Instantaneous EMF proportional to -dΦ/dθ * ω -> -cos(θ)
      const omega = (Math.PI * 2) / Math.max(deltaT * 4, 0.2);
      return +((-turns * bConst * aConst * Math.cos(rad) * omega) / 10).toFixed(1);
    });

    waveChartRef.current = new Chart(waveCanvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'الفيض Φ (mWb)',
            data: phiSeries,
            borderColor: '#50C8F0',
            backgroundColor: 'rgba(80, 200, 240, 0.12)',
            tension: 0.35,
            borderWidth: 2.5,
            pointRadius: 0,
            yAxisID: 'y',
          },
          {
            label: 'القوة الدافعة EMF (V)',
            data: emfSeries,
            borderColor: '#FFAA52',
            borderDash: [5, 4],
            tension: 0.35,
            borderWidth: 2,
            pointRadius: 0,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 200 },
        plugins: {
          legend: {
            labels: { color: '#F3F6FA', font: { family: 'IBM Plex Sans Arabic', size: 11 } },
          },
        },
        scales: {
          x: {
            ticks: { color: '#91A0B3', maxTicksLimit: 7 },
            grid: { color: 'rgba(145, 160, 179, 0.08)' },
          },
          y: {
            position: 'left',
            ticks: { color: '#50C8F0' },
            grid: { color: 'rgba(145, 160, 179, 0.08)' },
          },
          y1: {
            position: 'right',
            ticks: { color: '#FFAA52' },
            grid: { drawOnChartArea: false },
          },
        },
      },
    });

    const dtPoints = [0.05, 0.1, 0.2, 0.3, 0.5, 0.8, 1.0];
    const baseDeltaPhi = Math.max(calc.absDPhi, bConst * aConst);
    const emfVsDt = dtPoints.map((t) => +((turns * baseDeltaPhi) / t).toFixed(1));

    speedChartRef.current = new Chart(speedCanvas, {
      type: 'line',
      data: {
        labels: dtPoints.map((t) => `${t}s`),
        datasets: [
          {
            label: 'مقدار |EMF| مقابل الزمن Δt',
            data: emfVsDt,
            borderColor: '#7D9DFF',
            backgroundColor: 'rgba(125, 157, 255, 0.15)',
            fill: true,
            tension: 0.35,
            borderWidth: 2.5,
            pointRadius: 3,
            pointBackgroundColor: '#7D9DFF',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 200 },
        plugins: {
          legend: {
            labels: { color: '#F3F6FA', font: { family: 'IBM Plex Sans Arabic', size: 11 } },
          },
        },
        scales: {
          x: {
            title: { display: true, text: 'زمن التغير Δt (كلما قلّ الزمن زادت سرعة التغير)', color: '#91A0B3' },
            ticks: { color: '#91A0B3' },
            grid: { color: 'rgba(145, 160, 179, 0.08)' },
          },
          y: {
            ticks: { color: '#7D9DFF' },
            grid: { color: 'rgba(145, 160, 179, 0.08)' },
          },
        },
      },
    });

    return () => {
      waveChartRef.current?.destroy();
      speedChartRef.current?.destroy();
    };
  }, [bConst, aConst, turns, deltaT, calc.absDPhi]);

  const applyRotationPreset = (deltaAngle: number) => {
    setIsRotating(false);
    setStartFromPerp(true);
    setAngleDeg(90 + deltaAngle);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Title & Formula Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-[#0B111A] border border-slate-800/80 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs text-[#91A0B3]">القسم الثاني · الحالات الثلاث لتغير الفيض</div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F3F6FA] mt-1">
              قانون فاراداي والفيض المغناطيسي
            </h1>
            <p className="text-sm text-[#91A0B3] mt-2 leading-relaxed">
              تُقاس الزاوية <span dir="ltr" className="font-mono-num text-[#50C8F0]">θ</span> في المنهج بين{' '}
              <strong className="text-[#F3F6FA]">مستوى الملف</strong> و{' '}
              <strong className="text-[#F3F6FA]">خطوط المجال المغناطيسي</strong>؛ لذلك يكون الفيض نهاية عظمى عند الوضع العمودي (<span dir="ltr" className="font-mono-num">θ = 90°</span>) وينعدم عند الموازي (<span dir="ltr" className="font-mono-num">θ = 0°</span>).
            </p>
          </div>

          {/* Experiment Tabs */}
          <div className="flex flex-wrap gap-2 mt-5 p-1 bg-[#05070B] rounded-xl border border-slate-800">
            <button
              onClick={() => switchExp('B')}
              className={`flex-1 min-w-[140px] py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeExp === 'B'
                  ? 'bg-[#50C8F0] text-[#05070B] font-bold'
                  : 'text-[#91A0B3] hover:text-[#F3F6FA]'
              }`}
            >
              1. تغير كثافة الفيض B
            </button>
            <button
              onClick={() => switchExp('A')}
              className={`flex-1 min-w-[140px] py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeExp === 'A'
                  ? 'bg-[#50C8F0] text-[#05070B] font-bold'
                  : 'text-[#91A0B3] hover:text-[#F3F6FA]'
              }`}
            >
              2. تغير مساحة الملف A
            </button>
            <button
              onClick={() => switchExp('theta')}
              className={`flex-1 min-w-[140px] py-2 px-3 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeExp === 'theta'
                  ? 'bg-[#50C8F0] text-[#05070B] font-bold'
                  : 'text-[#91A0B3] hover:text-[#F3F6FA]'
              }`}
            >
              3. تغير الزاوية ودوران الملف θ
            </button>
          </div>
        </div>

        {/* Formula & Symbols Card */}
        <div className="lg:col-span-5 bg-[#111B28] border border-slate-800/90 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#91A0B3]">الصيغة الرياضية لقانون فاراداي</span>
            <span dir="ltr" className="text-xs font-mono-num text-[#7D9DFF]">Φ = B × A × sin(θ)</span>
          </div>
          <div
            dir="ltr"
            className="text-2xl sm:text-3xl font-bold font-mono-num text-center text-[#50C8F0] bg-[#0B111A] border border-slate-800 rounded-xl py-3"
          >
            EMF = -N × (ΔΦ / Δt)
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-[#0B111A] rounded-lg p-2.5 border border-slate-800/70">
              <span dir="ltr" className="font-mono-num text-[#50C8F0] font-bold">EMF</span>
              <span className="text-[#91A0B3] block mt-0.5">القوة الدافعة المستحثة (V)</span>
            </div>
            <div className="bg-[#0B111A] rounded-lg p-2.5 border border-slate-800/70">
              <span dir="ltr" className="font-mono-num text-[#FFAA52] font-bold">N</span>
              <span className="text-[#91A0B3] block mt-0.5">عدد لفات الملف</span>
            </div>
            <div className="bg-[#0B111A] rounded-lg p-2.5 border border-slate-800/70">
              <span dir="ltr" className="font-mono-num text-[#7D9DFF] font-bold">ΔΦ</span>
              <span className="text-[#91A0B3] block mt-0.5">التغير في الفيض (Wb)</span>
            </div>
            <div className="bg-[#0B111A] rounded-lg p-2.5 border border-slate-800/70">
              <span dir="ltr" className="font-mono-num text-[#F3F6FA] font-bold">Δt</span>
              <span className="text-[#91A0B3] block mt-0.5">الزمن المستغرق (s)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 3D Viewport + Parameters */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 flex flex-col bg-[#0B111A] border border-slate-800/80 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#91A0B3]">
              {activeExp === 'B' && 'تجربة 1: تغير كثافة خطوط الفيض B عبر الملف'}
              {activeExp === 'A' && 'تجربة 2: تغير مساحة مقطع الملف A بصريًا'}
              {activeExp === 'theta' && 'تجربة 3: دوران ملف مستطيل داخل مجال مغناطيسي منتظم'}
            </span>
            <div className="flex items-center gap-2">
              {activeExp === 'theta' && (
                <button
                  onClick={() => setIsRotating((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#50C8F0] text-[#05070B] font-bold cursor-pointer whitespace-nowrap"
                >
                  {isRotating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isRotating ? 'إيقاف الدوران' : 'تدوير مستمر'}</span>
                </button>
              )}
              <button
                onClick={() => setResetCameraSeq((c) => c + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#111B28] text-[#91A0B3] hover:text-[#F3F6FA] border border-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Video className="w-3.5 h-3.5" />
                <span>ضبط الكاميرا</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[370px] sm:min-h-[420px]">
            <FaradayLawScene
              mode={activeExp}
              magneticFieldB={calc.sceneB}
              areaA={calc.sceneA}
              angleDeg={calc.sceneTheta}
              resetCameraSeq={resetCameraSeq}
            />
          </div>

          {/* Instantaneous Readout Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-800/70 border-t border-slate-800/80">
            <div className="bg-[#0B111A] p-3.5">
              <div className="text-[11px] text-[#91A0B3]">الفيض اللحظي (Φ₂)</div>
              <div dir="ltr" className="text-base font-bold font-mono-num text-[#50C8F0] mt-0.5">
                {calc.phiCurrent.toFixed(4)} Wb
              </div>
            </div>
            <div className="bg-[#0B111A] p-3.5">
              <div className="text-[11px] text-[#91A0B3]">التغير في الفيض (ΔΦ)</div>
              <div dir="ltr" className="text-base font-bold font-mono-num text-[#7D9DFF] mt-0.5">
                {calc.dPhi >= 0 ? '+' : ''}
                {calc.dPhi.toFixed(4)} Wb
              </div>
            </div>
            <div className="bg-[#0B111A] p-3.5">
              <div className="text-[11px] text-[#91A0B3]">مقدار التغير |ΔΦ|</div>
              <div dir="ltr" className="text-base font-bold font-mono-num text-[#F3F6FA] mt-0.5">
                {calc.absDPhi.toFixed(4)} Wb
              </div>
            </div>
            <div className="bg-[#0B111A] p-3.5">
              <div className="text-[11px] text-[#91A0B3]">متوسط EMF المستحثة</div>
              <div dir="ltr" className="text-base font-bold font-mono-num text-[#FFAA52] mt-0.5">
                {calc.emf >= 0 ? '+' : ''}
                {calc.emf.toFixed(2)} V
              </div>
            </div>
          </div>
        </div>

        {/* Parameter Controls Column */}
        <div className="xl:col-span-5 flex flex-col gap-5">
          <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#F3F6FA]">لوحة متغيرات التجربة</h2>
              <button
                onClick={() => {
                  setIsRotating(false);
                  setAngleDeg(90);
                  setB1(0.4);
                  setB2(1.2);
                  setA1(0.03);
                  setA2(0.08);
                  setBConst(0.8);
                  setAConst(0.05);
                  setTurns(200);
                  setDeltaT(0.2);
                }}
                className="inline-flex items-center gap-1 text-xs text-[#91A0B3] hover:text-[#F3F6FA] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة القيم</span>
              </button>
            </div>

            {activeExp === 'B' && (
              <div className="space-y-4 bg-[#111B28] p-4 rounded-xl border border-slate-800">
                <div dir="ltr" className="text-xs font-mono-num text-[#50C8F0] text-center">
                  ΔΦ = A × sin(θ) × (B₂ - B₁)
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#91A0B3]">كثافة الفيض الابتدائية (B₁)</span>
                    <span dir="ltr" className="font-mono-num text-[#F3F6FA]">{b1.toFixed(2)} T</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={2.0}
                    step={0.1}
                    value={b1}
                    onChange={(e) => setB1(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#91A0B3]">كثافة الفيض النهائية (B₂)</span>
                    <span dir="ltr" className="font-mono-num text-[#50C8F0]">{b2.toFixed(2)} T</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={2.0}
                    step={0.1}
                    value={b2}
                    onChange={(e) => setB2(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </div>
              </div>
            )}

            {activeExp === 'A' && (
              <div className="space-y-4 bg-[#111B28] p-4 rounded-xl border border-slate-800">
                <div dir="ltr" className="text-xs font-mono-num text-[#50C8F0] text-center">
                  ΔΦ = B × sin(θ) × (A₂ - A₁)
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#91A0B3]">المساحة الابتدائية (A₁)</span>
                    <span dir="ltr" className="font-mono-num text-[#F3F6FA]">{a1.toFixed(3)} m²</span>
                  </div>
                  <input
                    type="range"
                    min={0.01}
                    max={0.1}
                    step={0.005}
                    value={a1}
                    onChange={(e) => setA1(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#91A0B3]">المساحة النهائية (A₂)</span>
                    <span dir="ltr" className="font-mono-num text-[#50C8F0]">{a2.toFixed(3)} m²</span>
                  </div>
                  <input
                    type="range"
                    min={0.01}
                    max={0.1}
                    step={0.005}
                    value={a2}
                    onChange={(e) => setA2(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </div>
              </div>
            )}

            {activeExp === 'theta' && (
              <div className="space-y-4 bg-[#111B28] p-4 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#91A0B3]">الزاوية الحالية بين مستوى الملف والمجال (θ)</span>
                  <span dir="ltr" className="font-mono-num font-bold text-[#50C8F0]">
                    {Math.round(angleDeg)}°
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={450}
                  step={5}
                  value={angleDeg}
                  onChange={(e) => {
                    setIsRotating(false);
                    setAngleDeg(Number(e.target.value));
                  }}
                  className="lab-slider w-full"
                />

                {/* Critical Curriculum Presets from Perpendicular Position (90°) */}
                <div className="space-y-2 pt-2">
                  <div className="text-xs text-[#91A0B3]">
                    حالات الدوران القياسية بدءًا من الوضع العمودي (θ₁ = 90°):
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => applyRotationPreset(90)}
                      className="px-3 py-2 rounded-lg bg-[#0B111A] hover:bg-[#172538] border border-slate-700 text-xs text-[#F3F6FA] cursor-pointer"
                    >
                      ربع دورة (90°)
                    </button>
                    <button
                      onClick={() => applyRotationPreset(180)}
                      className="px-3 py-2 rounded-lg bg-[#0B111A] hover:bg-[#172538] border border-slate-700 text-xs text-[#FFAA52] font-semibold cursor-pointer"
                    >
                      نصف دورة (180°) · 2BA
                    </button>
                    <button
                      onClick={() => applyRotationPreset(270)}
                      className="px-3 py-2 rounded-lg bg-[#0B111A] hover:bg-[#172538] border border-slate-700 text-xs text-[#F3F6FA] cursor-pointer"
                    >
                      ثلاثة أرباع دورة (270°)
                    </button>
                    <button
                      onClick={() => applyRotationPreset(360)}
                      className="px-3 py-2 rounded-lg bg-[#0B111A] hover:bg-[#172538] border border-slate-700 text-xs text-[#50C8F0] font-semibold cursor-pointer"
                    >
                      دورة كاملة (360°) · 0
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Shared Sliders (N, Δt, B/A/θ constants) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#91A0B3]">عدد اللفات (N)</span>
                  <span dir="ltr" className="font-mono-num text-[#FFAA52]">{turns}</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={600}
                  step={50}
                  value={turns}
                  onChange={(e) => setTurns(Number(e.target.value))}
                  className="lab-slider w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[#91A0B3]">زمن التغير (Δt)</span>
                  <span dir="ltr" className="font-mono-num text-[#7D9DFF]">{deltaT.toFixed(2)} s</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1.0}
                  step={0.05}
                  value={deltaT}
                  onChange={(e) => setDeltaT(Number(e.target.value))}
                  className="lab-slider w-full"
                />
              </div>

              {activeExp !== 'B' && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#91A0B3]">كثافة الفيض (B)</span>
                    <span dir="ltr" className="font-mono-num text-[#50C8F0]">{bConst.toFixed(2)} T</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={2.0}
                    step={0.1}
                    value={bConst}
                    onChange={(e) => setBConst(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </div>
              )}

              {activeExp !== 'A' && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#91A0B3]">مساحة الملف (A)</span>
                    <span dir="ltr" className="font-mono-num text-[#50C8F0]">{aConst.toFixed(3)} m²</span>
                  </div>
                  <input
                    type="range"
                    min={0.01}
                    max={0.1}
                    step={0.005}
                    value={aConst}
                    onChange={(e) => setAConst(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </div>
              )}

              {activeExp !== 'theta' && (
                <div className="space-y-1.5 sm:col-span-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#91A0B3]">زاوية الملف مع المجال (θ)</span>
                    <span dir="ltr" className="font-mono-num text-[#F3F6FA]">{Math.round(angleDeg)}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={5}
                    value={Math.min(90, angleDeg)}
                    onChange={(e) => setAngleDeg(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Crucial Curriculum Clarification Box */}
          <div className="bg-[#111B28] border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#FFAA52]">
              تمييز مهم جدًا: الفرق بين المفاهيم الثلاثة عند الدوران
            </h3>
            <ul className="space-y-2 text-xs text-[#91A0B3] leading-relaxed">
              <li>
                <strong className="text-[#F3F6FA]">1. التغير في الفيض (ΔΦ):</strong> قيمة جبرية لها إشارة (<span dir="ltr" className="font-mono-num">Φ₂ - Φ₁</span>). في نصف دورة من الوضع العمودي يكون <span dir="ltr" className="font-mono-num text-[#FFAA52]">ΔΦ = -BA - (+BA) = -2BA</span>.
              </li>
              <li>
                <strong className="text-[#F3F6FA]">2. مقدار التغير في الفيض |ΔΦ|:</strong> القيمة المطلقة دون إشارة سالبة (<span dir="ltr" className="font-mono-num">2BA</span> في نصف دورة، و <span dir="ltr" className="font-mono-num">0</span> في دورة كاملة).
              </li>
              <li>
                <strong className="text-[#F3F6FA]">3. متوسط القوة الدافعة المستحثة (EMF):</strong> ناتج قسمة <span dir="ltr" className="font-mono-num">-N × ΔΦ / Δt</span>؛ وفي الدورة الكاملة يعود الملف لحالته الأصلية فيكون متوسط <span dir="ltr" className="font-mono-num">EMF = 0</span>.
              </li>
            </ul>
            <button
              onClick={() =>
                onAskTutor('اشرح لي بالتفصيل لماذا يكون التغير في الفيض في نصف دورة من الوضع العمودي 2BA وليس صفرًا؟')
              }
              className="inline-flex items-center gap-2 text-xs text-[#50C8F0] hover:underline cursor-pointer pt-1"
            >
              <HelpCircle className="w-4 h-4" />
              <span>اسأل المعلم الذكي عن دوران نصف دورة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Animated Chart.js Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-5 space-y-3">
          <div>
            <h3 className="text-base font-bold text-[#F3F6FA]">منحنى تغير الفيض Φ والقوة الدافعة EMF خلال دورة</h3>
            <p className="text-xs text-[#91A0B3]">
              لاحظ أن EMF تكون نهاية عظمى عندما ينعدم الفيض (أقصى معدل للتغير)، وتنعدم لحظيًا عندما يبلغ الفيض نهايته العظمى.
            </p>
          </div>
          <div className="h-[240px]">
            <canvas ref={waveChartCanvasRef} />
          </div>
        </div>

        <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-5 space-y-3">
          <div>
            <h3 className="text-base font-bold text-[#F3F6FA]">العلاقة بين سرعة التغير (Δt) ومقدار القوة الدافعة</h3>
            <p className="text-xs text-[#91A0B3]">
              كلما قلّ الزمن Δt زادت سرعة تغير الفيض وارتفعت القوة الدافعة المستحثة عكسيًا (<span dir="ltr" className="font-mono-num">EMF ∝ 1/Δt</span>).
            </p>
          </div>
          <div className="h-[240px]">
            <canvas ref={speedChartCanvasRef} />
          </div>
        </div>
      </div>
    </div>
  );
}
