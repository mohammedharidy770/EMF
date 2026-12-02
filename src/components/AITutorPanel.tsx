import { useEffect, useRef, useState } from 'react';
import { BookMarked, Loader2, Send, Sparkles, X } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

interface AITutorPanelProps {
  isOpen: boolean;
  currentSectionLabel: string;
  initialPrompt: string | null;
  onClearInitialPrompt: () => void;
  onClose: () => void;
}

const STARTER_QUESTIONS = [
  'لماذا لا يتولد تيار عند ثبات المغناطيس؟',
  'لماذا ينعكس اتجاه التيار عند إبعاد المغناطيس؟',
  'اشرح لي قاعدة لنز بطريقة بسيطة.',
  'لماذا يكون التغير في الفيض في نصف دورة 2BA؟',
  'كيف أميز بين الحالات الثلاث لتغير الفيض؟',
];

export default function AITutorPanel({
  isOpen,
  currentSectionLabel,
  initialPrompt,
  onClearInitialPrompt,
  onClose,
}: AITutorPanelProps) {
  const [dialect, setDialect] = useState<'egyptian' | 'msa'>('egyptian');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'أهلاً بك في مختبر الحث الكهرومغناطيسي! أنا معلمك الذكي لمادة الفيزياء. اسألني أي سؤال في الدرس أو اضغط على توليد سؤال تدريبي على الجزء الذي تدرسه الآن.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (textToSend: string, mode: 'chat' | 'practice_question' = 'chat') => {
    if (isLoading) return;
    if (mode === 'chat' && !textToSend.trim()) return;

    setErrorMsg(null);
    let nextMessages = messages;
    if (mode === 'chat') {
      nextMessages = [...messages, { role: 'user', text: textToSend.trim() }];
      setMessages(nextMessages);
      setInput('');
    } else {
      nextMessages = [
        ...messages,
        { role: 'user', text: `أنشئ لي سؤالًا تدريبيًا على: ${currentSectionLabel}` },
      ];
      setMessages(nextMessages);
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          dialect,
          currentSection: currentSectionLabel,
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'تعذر الحصول على رد من المعلم الذكي.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالخادم.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && initialPrompt) {
      const prompt = initialPrompt;
      onClearInitialPrompt();
      void sendMessage(prompt, 'chat');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialPrompt]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label="المعلم الذكي للفيزياء"
    >
      <div className="w-full max-w-lg h-full bg-[#0B111A] border-r border-slate-800 flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#111B28] border border-slate-700 flex items-center justify-center text-[#50C8F0]">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#F3F6FA]">المعلم الذكي للفيزياء</h2>
              <div className="text-[11px] text-[#91A0B3]">القسم الحالي: {currentSectionLabel}</div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق المعلم الذكي"
            className="p-2 rounded-lg text-[#91A0B3] hover:text-[#F3F6FA] hover:bg-[#111B28] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dialect Toggle & Generate Practice Question */}
        <div className="px-5 py-3 border-b border-slate-800/80 bg-[#05070B]/60 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#111B28] rounded-lg border border-slate-800">
            <button
              onClick={() => setDialect('egyptian')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                dialect === 'egyptian'
                  ? 'bg-[#50C8F0] text-[#05070B] font-bold'
                  : 'text-[#91A0B3] hover:text-[#F3F6FA]'
              }`}
            >
              باللهجة المصرية
            </button>
            <button
              onClick={() => setDialect('msa')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                dialect === 'msa'
                  ? 'bg-[#50C8F0] text-[#05070B] font-bold'
                  : 'text-[#91A0B3] hover:text-[#F3F6FA]'
              }`}
            >
              بالفصحى العلمية
            </button>
          </div>

          <button
            onClick={() => sendMessage('', 'practice_question')}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111B28] hover:bg-[#19283b] border border-slate-700 text-xs text-[#FFAA52] font-medium cursor-pointer disabled:opacity-50"
          >
            <BookMarked className="w-3.5 h-3.5" />
            <span>أنشئ سؤالًا تدريبيًا</span>
          </button>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#50C8F0] text-[#05070B] font-medium'
                    : 'bg-[#111B28] border border-slate-800 text-[#F3F6FA]'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-end">
              <div className="bg-[#111B28] border border-slate-800 rounded-2xl px-4 py-3 text-sm text-[#91A0B3] inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#50C8F0]" />
                <span>جاري إعداد الشرح العلمي...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-500/15 border border-rose-500/40 text-rose-300 rounded-xl p-3 text-xs leading-relaxed">
              {errorMsg}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Starter Questions */}
        <div className="px-5 py-2.5 border-t border-slate-800/80 flex gap-2 overflow-x-auto">
          {STARTER_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => sendMessage(q, 'chat')}
              disabled={isLoading}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-[#111B28] hover:bg-[#19283b] border border-slate-800 text-xs text-[#91A0B3] hover:text-[#F3F6FA] transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input, 'chat');
          }}
          className="p-4 border-t border-slate-800 flex items-center gap-2.5 bg-[#05070B]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="اكتب سؤالك في الحث الكهرومغناطيسي..."
            className="flex-1 bg-[#111B28] border border-slate-800 focus:border-[#50C8F0] rounded-xl px-4 py-2.5 text-sm text-[#F3F6FA] placeholder-[#91A0B3] outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="إرسال السؤال"
            className="p-2.5 rounded-xl bg-[#50C8F0] hover:bg-[#3cb8e0] disabled:opacity-40 text-[#05070B] cursor-pointer"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
