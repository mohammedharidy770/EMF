import { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, Search } from 'lucide-react';
import { LAWS_REFERENCE } from '../data/curriculumData';

export default function LawsReference() {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('all');

  const filteredLaws = useMemo(() => {
    return LAWS_REFERENCE.filter((law) => {
      if (selectedId !== 'all' && law.id !== selectedId) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        law.title.toLowerCase().includes(q) ||
        law.formula.toLowerCase().includes(q) ||
        law.whenToUse.toLowerCase().includes(q) ||
        law.commonMistake.toLowerCase().includes(q)
      );
    });
  }, [query, selectedId]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-[#91A0B3]">القسم الخامس · المرجع العلمي المنظم</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F3F6FA] mt-1">
            القوانين والملاحظات المهمة
          </h1>
          <p className="text-sm text-[#91A0B3] mt-1">
            كل قانون مع صيغته الرياضية، دلالة رموزه، متى يُستخدم، مثال محلول، والخطأ الشائع الذي يجب تجنبه.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#91A0B3] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن قانون أو مصطلح..."
            className="w-full bg-[#0B111A] border border-slate-800 focus:border-[#50C8F0] rounded-xl pr-10 pl-4 py-2.5 text-sm text-[#F3F6FA] placeholder-[#91A0B3] outline-none"
          />
        </div>
      </div>

      {/* Topic Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedId('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            selectedId === 'all'
              ? 'bg-[#50C8F0] text-[#05070B] font-bold'
              : 'bg-[#0B111A] text-[#91A0B3] border border-slate-800 hover:text-[#F3F6FA]'
          }`}
        >
          جميع الموضوعات (9)
        </button>
        {LAWS_REFERENCE.map((law) => (
          <button
            key={law.id}
            onClick={() => setSelectedId(law.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              selectedId === law.id
                ? 'bg-[#50C8F0] text-[#05070B] font-bold'
                : 'bg-[#0B111A] text-[#91A0B3] border border-slate-800 hover:text-[#F3F6FA]'
            }`}
          >
            {law.number}. {law.title}
          </button>
        ))}
      </div>

      {/* Laws Cards Grid */}
      {filteredLaws.length === 0 ? (
        <div className="bg-[#0B111A] border border-slate-800 rounded-2xl p-10 text-center text-[#91A0B3]">
          لم يتم العثور على نتائج مطابقة لبحثك. جرّب كلمة مفتاحية أخرى.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredLaws.map((law) => (
            <article
              key={law.id}
              className="bg-[#0B111A] border border-slate-800/90 rounded-2xl p-6 space-y-5 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono-num text-[#50C8F0]">البند {law.number}</div>
                    <h2 className="text-xl font-bold text-[#F3F6FA] mt-0.5">{law.title}</h2>
                  </div>
                  <BookOpen className="w-5 h-5 text-[#7D9DFF] shrink-0" />
                </div>

                {/* Mathematical Formula */}
                <div
                  dir="ltr"
                  className="bg-[#111B28] border border-slate-800 rounded-xl px-4 py-3 text-center font-mono-num text-base sm:text-lg font-bold text-[#50C8F0]"
                >
                  {law.formula}
                </div>

                {/* Symbols Table */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#F3F6FA]">تفسير الرموز:</div>
                  <div className="divide-y divide-slate-800/70 bg-[#111B28]/60 border border-slate-800/80 rounded-xl overflow-hidden">
                    {law.symbols.map((s, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs">
                        <span dir="ltr" className="font-mono-num font-bold text-[#7D9DFF] shrink-0">
                          {s.symbol}
                        </span>
                        <span className="text-[#91A0B3] flex-1 text-right">{s.meaning}</span>
                        <span dir="ltr" className="font-mono-num text-[#F3F6FA] shrink-0">
                          {s.unit}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* When to use */}
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#F3F6FA]">متى نستخدم القانون؟</div>
                  <p className="text-sm text-[#91A0B3] leading-relaxed">{law.whenToUse}</p>
                </div>

                {/* Applied Example */}
                <div className="bg-[#111B28] border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>مثال تطبيقي</span>
                  </div>
                  <p className="text-xs text-[#F3F6FA] leading-relaxed">{law.example.statement}</p>
                  <p className="text-xs text-[#50C8F0] leading-relaxed pt-1 border-t border-slate-800">
                    الحل: {law.example.solution}
                  </p>
                </div>
              </div>

              {/* Common Mistake Warning */}
              <div className="bg-[#FFAA52]/10 border border-[#FFAA52]/30 rounded-xl p-3.5 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#FFAA52] shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <strong className="text-[#FFAA52]">خطأ شائع تجنبه: </strong>
                  <span className="text-[#F3F6FA]/90">{law.commonMistake}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
