import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/curriculumData';
import { SectionId } from '../types/lab';

interface QuizCenterProps {
  quizScores: Record<number, { score: number; total: number }>;
  onSaveScore: (level: number, score: number, total: number) => void;
  onNavigate: (section: SectionId) => void;
}

const LEVELS: Array<{ level: 1 | 2 | 3 | 4; title: string; subtitle: string }> = [
  { level: 1, title: 'المستوى الأول: فهم الأساسيات', subtitle: 'مفاهيم الحث وتجربة فاراداي' },
  { level: 2, title: 'المستوى الثاني: تطبيق القوانين', subtitle: 'الفيض وقانون فاراداي ولنز' },
  { level: 3, title: 'المستوى الثالث: مسائل متوسطة', subtitle: 'الدوران وتغير المساحة وأفران الحث' },
  { level: 4, title: 'المستوى الرابع: تحديات متقدمة', subtitle: 'أسئلة استنتاجية ومسائل مركبة' },
];

export default function QuizCenter({ quizScores, onSaveScore, onNavigate }: QuizCenterProps) {
  const [activeLevel, setActiveLevel] = useState<1 | 2 | 3 | 4>(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const levelQuestions = useMemo(
    () => QUIZ_QUESTIONS.filter((q) => q.level === activeLevel),
    [activeLevel]
  );

  const selectLevel = (lvl: 1 | 2 | 3 | 4) => {
    setActiveLevel(lvl);
    setAnswers({});
    setSubmitted(false);
  };

  const handleSelectOption = (qId: string, optionIdx: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  };

  const handleSubmit = () => {
    setSubmitted(true);
    const score = levelQuestions.filter((q) => answers[q.id] === q.correctIndex).length;
    onSaveScore(activeLevel, score, levelQuestions.length);
  };

  const results = useMemo(() => {
    if (!submitted) return null;
    const correctCount = levelQuestions.filter((q) => answers[q.id] === q.correctIndex).length;
    const wrongQuestions = levelQuestions.filter((q) => answers[q.id] !== q.correctIndex);
    const reviewTopics = Array.from(
      new Map(wrongQuestions.map((q) => [q.topic, q.relatedSection])).entries()
    );
    return {
      correctCount,
      total: levelQuestions.length,
      percent: Math.round((correctCount / levelQuestions.length) * 100),
      reviewTopics,
    };
  }, [submitted, levelQuestions, answers]);

  const allAnswered = levelQuestions.every((q) => answers[q.id] !== undefined);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-[#91A0B3]">القسم السابع · التقييم الشامل والتحديات</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F3F6FA] mt-1">
            نظام الاختبارات والتحديات التفاعلية
          </h1>
          <p className="text-sm text-[#91A0B3] mt-1">
            أسئلة متنوعة تشمل الاختيار من متعدد، صح أم خطأ، أكمل، مسائل حسابية، تحديد اتجاه التيار، وتفسير التجارب.
          </p>
        </div>
      </div>

      {/* Level Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {LEVELS.map((lvl) => {
          const saved = quizScores[lvl.level];
          const active = activeLevel === lvl.level;
          return (
            <button
              key={lvl.level}
              onClick={() => selectLevel(lvl.level)}
              className={`text-right p-4 rounded-2xl border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                active
                  ? 'bg-[#111B28] border-[#50C8F0] text-[#F3F6FA]'
                  : 'bg-[#0B111A] border-slate-800/80 text-[#91A0B3] hover:text-[#F3F6FA]'
              }`}
            >
              <div>
                <div className="text-xs text-[#50C8F0] font-semibold">{lvl.subtitle}</div>
                <div className="text-sm font-bold text-[#F3F6FA] mt-1">{lvl.title}</div>
              </div>
              <div className="text-xs font-mono-num text-[#FFAA52]">
                {saved ? `أفضل نتيجة: ${saved.score} / ${saved.total}` : 'لم يُختبر بعد'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Results Banner if Submitted */}
      {results && (
        <div className="bg-[#111B28] border border-slate-700 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#0B111A] border border-slate-700 flex items-center justify-center text-[#FFAA52]">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs text-[#91A0B3]">النتيجة النهائية للمستوى {activeLevel}</div>
                <div className="text-2xl font-extrabold font-mono-num text-[#F3F6FA]">
                  {results.correctCount} / {results.total}{' '}
                  <span className="text-[#50C8F0] text-lg">({results.percent}%)</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                setAnswers({});
                setSubmitted(false);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B111A] hover:bg-[#172538] border border-slate-700 text-sm text-[#F3F6FA] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة اختبار هذا المستوى</span>
            </button>
          </div>

          {results.reviewTopics.length > 0 ? (
            <div className="bg-[#0B111A] border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="text-sm font-bold text-[#FFAA52]">
                الموضوعات التي يُنصح بمراجعتها بناءً على إجاباتك:
              </div>
              <div className="flex flex-wrap gap-2.5">
                {results.reviewTopics.map(([topic, section]) => (
                  <button
                    key={topic}
                    onClick={() => onNavigate(section)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#111B28] hover:bg-[#1a293d] border border-slate-700 text-xs text-[#50C8F0] cursor-pointer"
                  >
                    <span>مراجعة: {topic}</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-sm text-emerald-400 font-semibold">
              أداء ممتاز! جميع إجاباتك في هذا المستوى صحيحة تمامًا.
            </div>
          )}
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-4">
        {levelQuestions.map((q, qIdx) => {
          const userChoice = answers[q.id];
          const isCorrect = submitted && userChoice === q.correctIndex;
          return (
            <div
              key={q.id}
              className="bg-[#0B111A] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#91A0B3]">
                <span>
                  سؤال {qIdx + 1} · {q.typeLabel} · {q.topic}
                </span>
                {submitted && (
                  <span
                    className={`inline-flex items-center gap-1 font-bold ${
                      isCorrect ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>إجابة صحيحة</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>إجابة خاطئة</span>
                      </>
                    )}
                  </span>
                )}
              </div>

              <h3 className="text-base sm:text-lg font-bold text-[#F3F6FA] leading-relaxed">
                {q.question}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {q.options.map((opt, idx) => {
                  const selected = userChoice === idx;
                  let cls =
                    'bg-[#111B28] border-slate-800 text-[#F3F6FA] hover:border-[#50C8F0]/60';
                  if (submitted) {
                    if (idx === q.correctIndex) {
                      cls = 'bg-emerald-500/15 border-emerald-500 text-emerald-300 font-bold';
                    } else if (selected && idx !== q.correctIndex) {
                      cls = 'bg-rose-500/15 border-rose-500 text-rose-300';
                    } else {
                      cls = 'bg-[#111B28]/50 border-slate-800/60 text-[#91A0B3]';
                    }
                  } else if (selected) {
                    cls = 'bg-[#50C8F0]/15 border-[#50C8F0] text-[#50C8F0] font-bold';
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => handleSelectOption(q.id, idx)}
                      disabled={submitted}
                      className={`text-right p-3.5 rounded-xl border text-sm transition-colors cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div className="bg-[#111B28] border border-slate-800 rounded-xl p-4 text-xs sm:text-sm text-[#91A0B3] leading-relaxed">
                  <strong className="text-[#50C8F0]">التفسير العلمي: </strong>
                  {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!submitted && (
        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={!allAnswered}
            className="px-8 py-3.5 rounded-xl bg-[#50C8F0] hover:bg-[#3cb8e0] disabled:opacity-40 disabled:cursor-not-allowed text-[#05070B] font-bold text-base transition-colors cursor-pointer"
          >
            {allAnswered ? 'اعتماد الإجابات وعرض الدرجة' : 'أجب عن جميع الأسئلة أولاً'}
          </button>
        </div>
      )}
    </div>
  );
}
