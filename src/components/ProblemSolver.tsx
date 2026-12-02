import { useState } from 'react';
import { CheckCircle2, Eye, HelpCircle, Lightbulb, XCircle } from 'lucide-react';
import { PHYSICS_PROBLEMS } from '../data/curriculumData';

interface ProblemSolverProps {
  solvedProblemIds: string[];
  onSolveProblem: (problemId: string) => void;
  onAskTutor: (prompt: string) => void;
}

export default function ProblemSolver({
  solvedProblemIds,
  onSolveProblem,
  onAskTutor,
}: ProblemSolverProps) {
  const [selectedId, setSelectedId] = useState(PHYSICS_PROBLEMS[0].id);
  const [chosenIndex, setChosenIndex] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [revealSolution, setRevealSolution] = useState(false);

  const problem = PHYSICS_PROBLEMS.find((p) => p.id === selectedId) ?? PHYSICS_PROBLEMS[0];
  const isCorrect = submitted && chosenIndex === problem.correctChoiceIndex;

  const selectProblem = (id: string) => {
    setSelectedId(id);
    setChosenIndex(null);
    setSubmitted(false);
    setShowHint(false);
    setRevealSolution(false);
  };

  const handleCheckAnswer = () => {
    if (chosenIndex === null) return;
    setSubmitted(true);
    if (chosenIndex === problem.correctChoiceIndex) {
      setRevealSolution(true);
      onSolveProblem(problem.id);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-[#91A0B3]">القسم السادس · التدريب الموجه خطوة بخطوة</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F3F6FA] mt-1">
            نظام حل مسائل الحث الكهرومغناطيسي
          </h1>
          <p className="text-sm text-[#91A0B3] mt-1">
            في وضع التدريب، جرّب حل المسألة أولًا قبل عرض الحل الكامل لتثبيت الفهم.
          </p>
        </div>
        <div className="text-sm font-mono-num text-[#50C8F0]">
          المسائل المنجزة: {solvedProblemIds.length} / {PHYSICS_PROBLEMS.length}
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Problems List */}
        <div className="lg:col-span-4 space-y-2.5 bg-[#0B111A] border border-slate-800/80 rounded-2xl p-4">
          <div className="text-xs font-bold text-[#91A0B3] px-1 pb-1">اختر المسألة للتدريب</div>
          {PHYSICS_PROBLEMS.map((p, idx) => {
            const solved = solvedProblemIds.includes(p.id);
            const active = p.id === problem.id;
            return (
              <button
                key={p.id}
                onClick={() => selectProblem(p.id)}
                className={`w-full text-right p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                  active
                    ? 'bg-[#111B28] border-[#50C8F0] text-[#F3F6FA]'
                    : 'bg-[#05070B]/60 border-slate-800/70 text-[#91A0B3] hover:text-[#F3F6FA] hover:bg-[#111B28]/50'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-mono-num text-[#50C8F0]">
                    {String(idx + 1).padStart(2, '0')} · {p.category} · {p.difficulty}
                  </div>
                  <div className="text-sm font-semibold leading-snug">{p.title}</div>
                </div>
                {solved && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />}
              </button>
            );
          })}
        </div>

        {/* Active Problem Practice Area */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-[#0B111A] border border-slate-800/80 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#50C8F0] font-medium">
                {problem.category} · المستوى: {problem.difficulty}
              </span>
              <button
                onClick={() =>
                  onAskTutor(`ساعدني في فهم فكرة هذه المسألة دون إفساد الحل: ${problem.statement}`)
                }
                className="inline-flex items-center gap-1.5 text-xs text-[#91A0B3] hover:text-[#50C8F0] cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                <span>اسأل المعلم الذكي</span>
              </button>
            </div>

            <h2 className="text-xl font-bold text-[#F3F6FA]">{problem.title}</h2>

            <p className="text-base text-[#F3F6FA]/95 leading-relaxed bg-[#111B28] border border-slate-800 rounded-xl p-4">
              {problem.statement}
            </p>

            {/* Student Attempt Section (Before showing solution) */}
            <div className="space-y-3">
              <div className="text-sm font-bold text-[#F3F6FA]">اختر الناتج الصحيح بعد الحساب:</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {problem.choices.map((choice, idx) => {
                  const isSelected = chosenIndex === idx;
                  let cls =
                    'bg-[#111B28] border-slate-800 text-[#F3F6FA] hover:border-[#50C8F0]/60';
                  if (submitted) {
                    if (idx === problem.correctChoiceIndex) {
                      cls = 'bg-emerald-500/15 border-emerald-500 text-emerald-300 font-bold';
                    } else if (isSelected && idx !== problem.correctChoiceIndex) {
                      cls = 'bg-rose-500/15 border-rose-500 text-rose-300';
                    }
                  } else if (isSelected) {
                    cls = 'bg-[#50C8F0]/15 border-[#50C8F0] text-[#50C8F0] font-bold';
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setChosenIndex(idx);
                        setSubmitted(false);
                      }}
                      dir="ltr"
                      className={`py-3 px-4 rounded-xl border font-mono-num text-sm transition-colors cursor-pointer ${cls}`}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={handleCheckAnswer}
                disabled={chosenIndex === null}
                className="px-6 py-2.5 rounded-xl bg-[#50C8F0] hover:bg-[#3cb8e0] disabled:opacity-40 disabled:cursor-not-allowed text-[#05070B] font-bold text-sm transition-colors cursor-pointer"
              >
                تحقق من إجابتي
              </button>

              <button
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#111B28] hover:bg-[#19283b] border border-slate-700 text-[#FFAA52] text-sm cursor-pointer"
              >
                <Lightbulb className="w-4 h-4" />
                <span>{showHint ? 'إخفاء التلميح' : 'عرض تلميح للحل'}</span>
              </button>

              <button
                onClick={() => setRevealSolution((r) => !r)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#111B28] hover:bg-[#19283b] border border-slate-700 text-[#91A0B3] hover:text-[#F3F6FA] text-sm cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>{revealSolution ? 'إخفاء خطوات الحل' : 'عرض الحل الكامل'}</span>
              </button>
            </div>

            {submitted && (
              <div
                className={`rounded-xl p-4 flex items-center gap-3 text-sm ${
                  isCorrect
                    ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
                }`}
              >
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>إجابة صحيحة! أحسنت، راجع خطوات الحل النموذجي بالأسفل للتأكد من طريقتك.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 shrink-0" />
                    <span>ليست الإجابة الدقيقة بعد. يمكنك الاستعانة بالتلميح أو مراجعة القانون والمحاولة مجددًا.</span>
                  </>
                )}
              </div>
            )}

            {showHint && (
              <div className="bg-[#FFAA52]/10 border border-[#FFAA52]/30 rounded-xl p-4 text-sm text-[#F3F6FA] leading-relaxed">
                <strong className="text-[#FFAA52]">تلميح: </strong>
                {problem.hint}
              </div>
            )}
          </div>

          {/* 7-Part Structured Solution (Only shown after solving or user requesting reveal) */}
          {revealSolution && (
            <div className="bg-[#111B28] border border-slate-800 rounded-2xl p-6 space-y-5">
              <h3 className="text-lg font-bold text-[#50C8F0]">الحل النموذجي المفصل (7 خطوات)</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#0B111A] border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="text-xs font-bold text-[#7D9DFF]">1. المعطيات</div>
                  <ul className="space-y-1 text-xs font-mono-num text-[#F3F6FA]">
                    {problem.givens.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#0B111A] border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="text-xs font-bold text-[#7D9DFF]">2. المطلوب</div>
                  <p className="text-sm text-[#F3F6FA]">{problem.required}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#0B111A] border border-slate-800 rounded-xl p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#50C8F0]">3. القانون المناسب</div>
                  <div dir="ltr" className="font-mono-num text-sm text-[#F3F6FA]">
                    {problem.formula}
                  </div>
                </div>
                <div className="bg-[#0B111A] border border-slate-800 rounded-xl p-4 space-y-1.5">
                  <div className="text-xs font-bold text-[#50C8F0]">4. التعويض المباشر</div>
                  <div dir="ltr" className="font-mono-num text-sm text-[#F3F6FA]">
                    {problem.substitution}
                  </div>
                </div>
              </div>

              <div className="bg-[#0B111A] border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold text-[#FFAA52]">5. خطوات الحل</div>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-[#F3F6FA]/90">
                  {problem.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4">
                  <div className="text-xs font-bold text-emerald-400">6. الناتج النهائي</div>
                  <div dir="ltr" className="text-2xl font-bold font-mono-num text-[#F3F6FA] mt-1">
                    {problem.finalAnswer}
                  </div>
                </div>
                <div className="md:col-span-2 bg-[#0B111A] border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-bold text-[#50C8F0]">7. التفسير الفيزيائي للنتيجة</div>
                  <p className="text-sm text-[#91A0B3] leading-relaxed mt-1">{problem.interpretation}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
