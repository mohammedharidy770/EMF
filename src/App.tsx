import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, Sparkles, X } from 'lucide-react';
import AITutorPanel from './components/AITutorPanel';
import HomeDashboard from './components/HomeDashboard';
import EddyCurrentsLab from './components/labs/EddyCurrentsLab';
import FaradayExperimentLab from './components/labs/FaradayExperimentLab';
import FaradayLawLab from './components/labs/FaradayLawLab';
import LenzLawLab from './components/labs/LenzLawLab';
import LawsReference from './components/LawsReference';
import ProblemSolver from './components/ProblemSolver';
import QuizCenter from './components/QuizCenter';
import { LabProgress, SectionId } from './types/lab';

const STORAGE_KEY = 'em_induction_lab_progress_v1';

const DEFAULT_PROGRESS: LabProgress = {
  completedLabs: [],
  faradayObservedStates: { approach: false, retreat: false, stop: false },
  lenzObservedStates: { northApproach: false, northRetreat: false, flippedPole: false },
  eddyObservedStates: { solidCore: false, laminatedCore: false, furnace: false },
  solvedProblemIds: [],
  quizScores: {},
};

const LAB_SECTIONS: Array<{ id: SectionId; label: string }> = [
  { id: 'faraday-exp', label: '1. تجربة فاراداي' },
  { id: 'faraday-law', label: '2. قانون فاراداي' },
  { id: 'lenz-law', label: '3. قاعدة لنز' },
  { id: 'eddy-currents', label: '4. التيارات الدوامية' },
];

const SECTION_LABELS: Record<SectionId, string> = {
  home: 'الصفحة الرئيسية',
  'faraday-exp': 'تجربة فاراداي ثلاثية الأبعاد',
  'faraday-law': 'قانون فاراداي وتغير الفيض',
  'lenz-law': 'قاعدة لنز وبقاء الطاقة',
  'eddy-currents': 'التيارات الدوامية وأفران الحث',
  laws: 'القوانين والملاحظات المهمة',
  problems: 'بنك المسائل المتدرجة',
  quiz: 'الاختبارات والتحديات',
};

function loadProgress(): LabProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LabProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      faradayObservedStates: {
        ...DEFAULT_PROGRESS.faradayObservedStates,
        ...(parsed.faradayObservedStates ?? {}),
      },
      lenzObservedStates: {
        ...DEFAULT_PROGRESS.lenzObservedStates,
        ...(parsed.lenzObservedStates ?? {}),
      },
      eddyObservedStates: {
        ...DEFAULT_PROGRESS.eddyObservedStates,
        ...(parsed.eddyObservedStates ?? {}),
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [progress, setProgress] = useState<LabProgress>(loadProgress);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorPrompt, setTutorPrompt] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const navigate = useCallback((section: SectionId) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openTutor = useCallback((prompt?: string) => {
    if (prompt) setTutorPrompt(prompt);
    setTutorOpen(true);
  }, []);

  const markLabCompleted = useCallback((labId: SectionId) => {
    setProgress((prev) => {
      if (prev.completedLabs.includes(labId)) return prev;
      return { ...prev, completedLabs: [...prev.completedLabs, labId] };
    });
  }, []);

  const handleObserveFaraday = useCallback((key: 'approach' | 'retreat' | 'stop') => {
    setProgress((prev) => {
      const updated = { ...prev.faradayObservedStates, [key]: true };
      const allDone = updated.approach && updated.retreat && updated.stop;
      const completedLabs =
        allDone && !prev.completedLabs.includes('faraday-exp')
          ? [...prev.completedLabs, 'faraday-exp' as SectionId]
          : prev.completedLabs;
      return { ...prev, faradayObservedStates: updated, completedLabs };
    });
  }, []);

  const handleObserveLenz = useCallback(
    (key: 'northApproach' | 'northRetreat' | 'flippedPole') => {
      setProgress((prev) => {
        const updated = { ...prev.lenzObservedStates, [key]: true };
        const allDone = updated.northApproach && updated.northRetreat && updated.flippedPole;
        const completedLabs =
          allDone && !prev.completedLabs.includes('lenz-law')
            ? [...prev.completedLabs, 'lenz-law' as SectionId]
            : prev.completedLabs;
        return { ...prev, lenzObservedStates: updated, completedLabs };
      });
    },
    []
  );

  const handleObserveEddy = useCallback((key: 'solidCore' | 'laminatedCore' | 'furnace') => {
    setProgress((prev) => {
      const updated = { ...prev.eddyObservedStates, [key]: true };
      const allDone = updated.solidCore && updated.laminatedCore && updated.furnace;
      const completedLabs =
        allDone && !prev.completedLabs.includes('eddy-currents')
          ? [...prev.completedLabs, 'eddy-currents' as SectionId]
          : prev.completedLabs;
      return { ...prev, eddyObservedStates: updated, completedLabs };
    });
  }, []);

  const handleSolveProblem = useCallback((problemId: string) => {
    setProgress((prev) => {
      if (prev.solvedProblemIds.includes(problemId)) return prev;
      return { ...prev, solvedProblemIds: [...prev.solvedProblemIds, problemId] };
    });
  }, []);

  const handleSaveQuizScore = useCallback((level: number, score: number, total: number) => {
    setProgress((prev) => {
      const existing = prev.quizScores[level];
      if (existing && existing.score >= score) return prev;
      return {
        ...prev,
        quizScores: { ...prev.quizScores, [level]: { score, total } },
      };
    });
  }, []);

  const progressPercent = useMemo(() => {
    const labsPart = (progress.completedLabs.length / 4) * 60;
    const problemsPart = (progress.solvedProblemIds.length / 8) * 20;
    const quizPart = (Object.keys(progress.quizScores).length / 4) * 20;
    return Math.min(100, Math.round(labsPart + problemsPart + quizPart));
  }, [progress]);

  const isLabSection =
    activeSection === 'faraday-exp' ||
    activeSection === 'faraday-law' ||
    activeSection === 'lenz-law' ||
    activeSection === 'eddy-currents';

  return (
    <div className="min-h-screen bg-[#05070B] text-[#F3F6FA] flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#05070B]/95 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand title */}
          <button
            onClick={() => navigate('home')}
            className="font-display text-lg font-extrabold text-[#F3F6FA] hover:text-[#50C8F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            معمل الحث الكهرومغناطيسي
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              onClick={() => navigate('home')}
              className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                activeSection === 'home'
                  ? 'text-[#50C8F0] border-[#50C8F0]'
                  : 'text-[#91A0B3] border-transparent hover:text-[#F3F6FA]'
              }`}
            >
              الرئيسية
            </button>
            <button
              onClick={() => navigate('faraday-exp')}
              className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                isLabSection
                  ? 'text-[#50C8F0] border-[#50C8F0]'
                  : 'text-[#91A0B3] border-transparent hover:text-[#F3F6FA]'
              }`}
            >
              المختبرات
            </button>
            <button
              onClick={() => navigate('laws')}
              className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                activeSection === 'laws'
                  ? 'text-[#50C8F0] border-[#50C8F0]'
                  : 'text-[#91A0B3] border-transparent hover:text-[#F3F6FA]'
              }`}
            >
              القوانين
            </button>
            <button
              onClick={() => navigate('problems')}
              className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                activeSection === 'problems'
                  ? 'text-[#50C8F0] border-[#50C8F0]'
                  : 'text-[#91A0B3] border-transparent hover:text-[#F3F6FA]'
              }`}
            >
              المسائل
            </button>
            <button
              onClick={() => navigate('quiz')}
              className={`whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                activeSection === 'quiz'
                  ? 'text-[#50C8F0] border-[#50C8F0]'
                  : 'text-[#91A0B3] border-transparent hover:text-[#F3F6FA]'
              }`}
            >
              الاختبار
            </button>
          </nav>

          {/* Zone 3: Primary action + mobile toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => openTutor()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#50C8F0] hover:bg-[#3cb8e0] text-[#05070B] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>المعلم الذكي</span>
            </button>
            <button
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label="القائمة"
              className="md:hidden p-2 rounded-lg bg-[#111B28] border border-slate-800 text-[#F3F6FA] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-[#0B111A] px-4 py-3 space-y-1.5">
            {(
              [
                ['home', 'الرئيسية'],
                ['faraday-exp', '1. تجربة فاراداي'],
                ['faraday-law', '2. قانون فاراداي'],
                ['lenz-law', '3. قاعدة لنز'],
                ['eddy-currents', '4. التيارات الدوامية'],
                ['laws', 'القوانين والملاحظات'],
                ['problems', 'بنك المسائل'],
                ['quiz', 'الاختبارات'],
              ] as Array<[SectionId, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => navigate(id)}
                className={`w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                  activeSection === id
                    ? 'bg-[#50C8F0]/15 text-[#50C8F0] font-bold'
                    : 'text-[#91A0B3] hover:text-[#F3F6FA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Secondary Lab Switcher Toolbar when inside 3D Labs */}
      {isLabSection && (
        <div className="bg-[#0B111A] border-b border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto">
            {LAB_SECTIONS.map((lab) => (
              <button
                key={lab.id}
                onClick={() => navigate(lab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeSection === lab.id
                    ? 'bg-[#50C8F0] text-[#05070B] font-bold'
                    : 'bg-[#111B28] text-[#91A0B3] hover:text-[#F3F6FA] border border-slate-800'
                }`}
              >
                {lab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-8">
        {activeSection === 'home' && (
          <HomeDashboard
            progress={progress}
            progressPercent={progressPercent}
            onNavigate={navigate}
            onOpenTutor={openTutor}
          />
        )}

        {activeSection === 'faraday-exp' && (
          <FaradayExperimentLab
            observedStates={progress.faradayObservedStates}
            onObserveState={handleObserveFaraday}
            onAskTutor={openTutor}
          />
        )}

        {activeSection === 'faraday-law' && (
          <FaradayLawLab
            onCompleteLab={() => markLabCompleted('faraday-law')}
            onAskTutor={openTutor}
          />
        )}

        {activeSection === 'lenz-law' && (
          <LenzLawLab
            observedStates={progress.lenzObservedStates}
            onObserveState={handleObserveLenz}
            onAskTutor={openTutor}
          />
        )}

        {activeSection === 'eddy-currents' && (
          <EddyCurrentsLab
            observedStates={progress.eddyObservedStates}
            onObserveState={handleObserveEddy}
            onAskTutor={openTutor}
          />
        )}

        {activeSection === 'laws' && <LawsReference />}

        {activeSection === 'problems' && (
          <ProblemSolver
            solvedProblemIds={progress.solvedProblemIds}
            onSolveProblem={handleSolveProblem}
            onAskTutor={openTutor}
          />
        )}

        {activeSection === 'quiz' && (
          <QuizCenter
            quizScores={progress.quizScores}
            onSaveScore={handleSaveQuizScore}
            onNavigate={navigate}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-800/80 bg-[#05070B] mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#91A0B3]">
          <span>المختبر الافتراضي للحث الكهرومغناطيسي · الصف الثالث الثانوي الأزهري العلمي</span>
          <div className="flex items-center gap-4">
            <button onClick={() => navigate('laws')} className="hover:text-[#F3F6FA] cursor-pointer">
              القوانين
            </button>
            <button onClick={() => navigate('problems')} className="hover:text-[#F3F6FA] cursor-pointer">
              المسائل
            </button>
            <button onClick={() => navigate('quiz')} className="hover:text-[#F3F6FA] cursor-pointer">
              الاختبار
            </button>
          </div>
        </div>
      </footer>

      {/* Embedded AI Physics Tutor Drawer */}
      <AITutorPanel
        isOpen={tutorOpen}
        currentSectionLabel={SECTION_LABELS[activeSection]}
        initialPrompt={tutorPrompt}
        onClearInitialPrompt={() => setTutorPrompt(null)}
        onClose={() => setTutorOpen(false)}
      />
    </div>
  );
}
