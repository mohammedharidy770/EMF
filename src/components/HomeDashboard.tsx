import { ArrowLeft, Atom, BookOpen, Calculator, CheckCircle2, Compass, Flame, Magnet, Sparkles, Trophy } from 'lucide-react';
import { LabProgress, SectionId } from '../types/lab';
import HeroMagnetScene from './three/HeroMagnetScene';

interface HomeDashboardProps {
  progress: LabProgress;
  progressPercent: number;
  onNavigate: (section: SectionId) => void;
  onOpenTutor: (prompt?: string) => void;
}

export default function HomeDashboard({
  progress,
  progressPercent,
  onNavigate,
  onOpenTutor,
}: HomeDashboardProps) {
  const labCards: Array<{
    id: SectionId;
    index: string;
    title: string;
    subtitle: string;
    description: string;
    icon: typeof Magnet;
    completed: boolean;
  }> = [
    {
      id: 'faraday-exp',
      index: '01',
      title: 'تجربة فاراداي',
      subtitle: 'نشأة التيار المستحث ولحظيته',
      description: 'حرّك المغناطيس بالماوس أو الأزرار داخل الملف النحاسي، وراقب انحراف إبرة الجلفانومتر وتأثير السرعة وعدد اللفات.',
      icon: Magnet,
      completed: progress.completedLabs.includes('faraday-exp'),
    },
    {
      id: 'faraday-law',
      index: '02',
      title: 'قانون فاراداي وتغير الفيض',
      subtitle: 'حساب EMF وحالات الدوران',
      description: 'استكشف تغير كثافة الفيض B والمساحة A وزاوية الدوران θ برسوم بيانية متحركة ومحاكاة ربع ونصف ودورة كاملة.',
      icon: Calculator,
      completed: progress.completedLabs.includes('faraday-law'),
    },
    {
      id: 'lenz-law',
      index: '03',
      title: 'قاعدة لنز وبقاء الطاقة',
      subtitle: 'اتجاه التيار والأقطاب المستحثة',
      description: 'شاهد تكون الأقطاب المعاكسة للتغير، وقوى التنافر والتجاذب، واقلب المغناطيس مع شرح بصري لقاعدة اليد اليمنى.',
      icon: Compass,
      completed: progress.completedLabs.includes('lenz-law'),
    },
    {
      id: 'eddy-currents',
      index: '04',
      title: 'التيارات الدوامية وأفران الحث',
      subtitle: 'الفقد الحراري والقلب المصفح',
      description: 'قارن بين القلب الحديدي المصمت والمصفح في تقليل الفقد، وشاهد صهر المعادن داخل فرن حث ثلاثي الأبعاد.',
      icon: Flame,
      completed: progress.completedLabs.includes('eddy-currents'),
    },
  ];

  const completedQuizCount = Object.keys(progress.quizScores).length;

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section: Two-column balanced showcase */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-[#0B111A] border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#91A0B3]">
              <span>فيزياء الصف الثالث الثانوي الأزهري العلمي</span>
              <span aria-hidden="true">·</span>
              <span>الفصل الثالث</span>
              <span aria-hidden="true">·</span>
              <span>الدرس الأول</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-[#F3F6FA] leading-tight">
              الحث الكهرومغناطيسي
            </h1>

            <p className="text-base sm:text-lg text-[#91A0B3] leading-relaxed">
              مختبر فيزياء افتراضي ثلاثي الأبعاد يحوّل المفاهيم النظرية إلى تجارب عملية تفاعلية: اختبر تجربة فاراداي بيدك، دوّر الملف داخل المجال المغناطيسي، واكتشف كيف تحكم قاعدة لنز والتيارات الدوامية عالم الكهرباء.
            </p>
          </div>

          <div className="pt-8 space-y-6">
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => onNavigate('faraday-exp')}
                className="inline-flex items-center gap-3 px-7 py-3.5 rounded-xl bg-[#50C8F0] hover:bg-[#3cb8e0] text-[#05070B] font-bold text-base transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>ابدأ التجربة</span>
                <ArrowLeft className="w-5 h-5" />
              </button>

              <button
                onClick={() => onOpenTutor('أريد ملخصًا سريعًا لفكرة الحث الكهرومغناطيسي قبل بدء التجارب')}
                className="inline-flex items-center gap-2.5 px-5 py-3.5 rounded-xl bg-[#111B28] hover:bg-[#182638] border border-slate-700/80 text-[#F3F6FA] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-[#50C8F0]" />
                <span>اسأل المعلم الذكي</span>
              </button>
            </div>

            {/* Clean quantitative metrics bar (No pills, tabular numbers) */}
            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-slate-800/80">
              <div>
                <div className="text-xs text-[#91A0B3]">نسبة التقدم</div>
                <div className="text-2xl font-bold text-[#50C8F0] font-mono-num mt-1">
                  {progressPercent}%
                </div>
              </div>
              <div>
                <div className="text-xs text-[#91A0B3]">التجارب المكتملة</div>
                <div className="text-2xl font-bold text-[#F3F6FA] font-mono-num mt-1">
                  {progress.completedLabs.length} / 4
                </div>
              </div>
              <div>
                <div className="text-xs text-[#91A0B3]">المسائل المحلولة</div>
                <div className="text-2xl font-bold text-[#FFAA52] font-mono-num mt-1">
                  {progress.solvedProblemIds.length} / 8
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live 3D Interactive Showcase */}
        <div className="lg:col-span-6 relative bg-[#0B111A] border border-slate-800/80 rounded-2xl overflow-hidden min-h-[340px] lg:min-h-[430px] flex flex-col">
          <div className="flex-1 relative">
            <HeroMagnetScene />
          </div>
          <div className="px-5 py-3 bg-[#0B111A] border-t border-slate-800/80 flex items-center justify-between text-xs text-[#91A0B3]">
            <span>مشهد تفاعلي: حركة مغناطيس دائم داخل ملف حلزوني نحاسي</span>
            <span className="font-mono-num text-[#50C8F0]">اسحب لتدوير المشهد</span>
          </div>
        </div>
      </section>

      {/* Progress & Quick Actions Strip */}
      <section className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
          <div>
            <h2 className="text-lg font-bold text-[#F3F6FA]">مسار إتقان الدرس</h2>
            <p className="text-sm text-[#91A0B3]">
              يتم حفظ تقدمك تلقائيًا عند استكشاف التجارب الثلاثية الأبعاد وحل المسائل والاختبارات.
            </p>
          </div>
          <span className="text-sm font-mono-num font-semibold text-[#50C8F0]">
            {progressPercent}% مكتمل
          </span>
        </div>
        <div className="w-full h-2.5 bg-[#05070B] rounded-full overflow-hidden border border-slate-800">
          <div
            className="h-full bg-[#50C8F0] transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </section>

      {/* The 4 Core Interactive 3D Lab Sections */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-[#F3F6FA]">أقسام المختبر الافتراضي الأربعة</h2>
            <p className="text-sm text-[#91A0B3] mt-1">
              اختر القسم الذي تريد دراسته وتجربته عمليًا داخل بيئة ثلاثية الأبعاد.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {labCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                onClick={() => onNavigate(card.id)}
                className="text-right group bg-[#111B28] hover:bg-[#162334] border border-slate-800/90 hover:border-[#50C8F0]/50 rounded-2xl p-6 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[#0B111A] border border-slate-700/70 flex items-center justify-center text-[#50C8F0]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs text-[#91A0B3] font-mono-num">
                          القسم {card.index} · {card.subtitle}
                        </div>
                        <h3 className="text-xl font-bold text-[#F3F6FA] group-hover:text-[#50C8F0] transition-colors mt-0.5">
                          {card.title}
                        </h3>
                      </div>
                    </div>
                    {card.completed && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-medium shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>مكتمل</span>
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#91A0B3] leading-relaxed">{card.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-sm font-medium text-[#50C8F0]">
                  <span>دخول المختبر التفاعلي</span>
                  <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Core Mathematical Laws & Physics Challenges Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Key Formulas */}
        <div className="lg:col-span-7 bg-[#0B111A] border border-slate-800/80 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#F3F6FA]">أهم القوانين الرياضية في الدرس</h2>
              <p className="text-xs text-[#91A0B3] mt-1">
                الالتزام بالرموز واتجاه الزاوية θ بين مستوى الملف والمجال
              </p>
            </div>
            <button
              onClick={() => onNavigate('laws')}
              className="text-xs font-medium text-[#50C8F0] hover:underline cursor-pointer"
            >
              عرض المرجع الكامل
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#111B28] border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs text-[#91A0B3]">قانون فاراداي للحث</div>
              <div dir="ltr" className="text-lg sm:text-xl font-bold text-[#50C8F0] font-mono-num py-1">
                EMF = -N × (ΔΦ / Δt)
              </div>
              <p className="text-xs text-[#91A0B3] leading-relaxed">
                القوة الدافعة المستحثة تتناسب طرديًا مع عدد اللفات N والمعدل الزمني للتغير في الفيض.
              </p>
            </div>

            <div className="bg-[#111B28] border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs text-[#91A0B3]">قانون الفيض المغناطيسي</div>
              <div dir="ltr" className="text-lg sm:text-xl font-bold text-[#7D9DFF] font-mono-num py-1">
                Φ = B × A × sin(θ)
              </div>
              <p className="text-xs text-[#91A0B3] leading-relaxed">
                θ هي الزاوية المحصورة بين مستوى الملف وخطوط المجال (عند العمودي θ = 90°).
              </p>
            </div>

            <div className="bg-[#111B28] border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs text-[#91A0B3]">نصف دورة من الوضع العمودي</div>
              <div dir="ltr" className="text-lg font-bold text-[#FFAA52] font-mono-num py-1">
                |ΔΦ| = 2 × B × A
              </div>
              <p className="text-xs text-[#91A0B3] leading-relaxed">
                ينعكس اتجاه الفيض من +BA إلى -BA؛ فيكون مقدار التغير الكلي ضعف القيمة العظمى.
              </p>
            </div>

            <div className="bg-[#111B28] border border-slate-800 rounded-xl p-4 space-y-2">
              <div className="text-xs text-[#91A0B3]">دورة كاملة (360°)</div>
              <div dir="ltr" className="text-lg font-bold text-[#F3F6FA] font-mono-num py-1">
                ΔΦ = 0  ⇒  EMF_avg = 0
              </div>
              <p className="text-xs text-[#91A0B3] leading-relaxed">
                يعود الملف إلى وضعه الأصلي فينعدم التغير الكلي في الفيض ومتوسط EMF.
              </p>
            </div>
          </div>
        </div>

        {/* Physics Challenges & Problem Solving */}
        <div className="lg:col-span-5 bg-[#0B111A] border border-slate-800/80 rounded-2xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-[#FFAA52]">
              <Trophy className="w-5 h-5" />
              <h2 className="text-xl font-bold text-[#F3F6FA]">تحديات الفيزياء وحل المسائل</h2>
            </div>
            <p className="text-sm text-[#91A0B3] leading-relaxed">
              اختبر فهمك عبر 4 مستويات متدرجة من الأساسيات حتى التحديات المتقدمة، وتدرّب على مسائل الامتحان بالخطوات الكاملة.
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => onNavigate('quiz')}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-[#111B28] hover:bg-[#172538] border border-slate-800 hover:border-[#FFAA52]/50 transition-colors cursor-pointer text-right"
            >
              <div className="flex items-center gap-3">
                <Atom className="w-5 h-5 text-[#FFAA52]" />
                <div>
                  <div className="font-bold text-sm text-[#F3F6FA]">الاختبارات التفاعلية (4 مستويات)</div>
                  <div className="text-xs text-[#91A0B3] font-mono-num mt-0.5">
                    المستويات المجتازة: {completedQuizCount} / 4
                  </div>
                </div>
              </div>
              <ArrowLeft className="w-4 h-4 text-[#91A0B3]" />
            </button>

            <button
              onClick={() => onNavigate('problems')}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-[#111B28] hover:bg-[#172538] border border-slate-800 hover:border-[#7D9DFF]/50 transition-colors cursor-pointer text-right"
            >
              <div className="flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-[#7D9DFF]" />
                <div>
                  <div className="font-bold text-sm text-[#F3F6FA]">بنك المسائل المتدرجة بالخطوات</div>
                  <div className="text-xs text-[#91A0B3] font-mono-num mt-0.5">
                    المسائل المحلولة: {progress.solvedProblemIds.length} / 8
                  </div>
                </div>
              </div>
              <ArrowLeft className="w-4 h-4 text-[#91A0B3]" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
