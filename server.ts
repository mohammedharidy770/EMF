import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const CURRICULUM_SYSTEM_PROMPT = `أنت "المعلم الذكي لمختبر الفيزياء الافتراضي"، معلم فيزياء متخصص في منهج الصف الثالث الثانوي الأزهري والعام المصري (الفصل الثالث: الحث الكهرومغناطيسي - الدرس الأول).

القواعد العلمية الملزمة التي يجب أن تلتزم بها بدقة تامة ولا تحيد عنها أبدًا:
1. شرط الحث الكهرومغناطيسي (تجربة فاراداي): لا يتولد تيار مستحث في ملف إلا عند حدوث تغير في الفيض المغناطيسي الذي يقطع لفاته (ΔΦ/Δt ≠ 0). عند ثبات المغناطيس لا يتولد تيار. وعند عكس حركة المغناطيس (تقريب مقابل إبعاد) ينعكس اتجاه التيار المستحث.
2. قانون الفيض المغناطيسي في المنهج المصري والأزهري: Φm = B × A × sin(θ) حيث θ هي الزاوية المحصورة بين مستوى الملف وخطوط المجال المغناطيسي. عندما يكون الملف عموديًا على المجال (θ = 90°) يكون الفيض نهاية عظمى (Φ = B×A)، وعندما يكون موازيًا للمجال (θ = 0°) ينعدم الفيض (Φ = 0).
3. قانون فاراداي: EMF = -N × (ΔΦm / Δt) حيث EMF هي القوة الدافعة الكهربية المستحثة المتوسطة (بالفولت)، وN عدد اللفات، وΔΦm التغير في الفيض (بالويبر)، وΔt زمن التغير (بالثانية). الإشارة السالبة تشير إلى قاعدة لنز.
4. حالات دوران الملف من الوضع العمودي (θ₁ = 90°):
   - ربع دورة (90°): يصبح موازيًا (θ₂ = 0°)، التغير ΔΦ = -BA، مقدار التغير |ΔΦ| = BA، ومتوسط القوة الدافعة EMF_avg = N×B×A / Δt = 4NBAf.
   - نصف دورة (180°): ينعكس اتجاه الوجه (θ₂ = 270°)، التغير ΔΦ = -BA - (+BA) = -2BA، ومقدار التغير |ΔΦ| = 2BA، ومتوسط القوة الدافعة EMF_avg = N×(2BA) / Δt = 4NBAf.
   - ثلاثة أرباع دورة (270°): ΔΦ = -BA، مقدار التغير BA، ومتوسط القوة الدافعة 4NBAf/3.
   - دورة كاملة (360°): يعود الملف لوضعه الأصلي، ΔΦ = 0، وبالتالي متوسط القوة الدافعة خلال دورة كاملة = صفر.
5. قاعدة لنز: يكون اتجاه التيار المستحث بحيث يعاكس التغير في الفيض المغناطيسي المسبب له (وليس بالضرورة المجال الأصلي نفسه). عند تقريب القطب الشمالي N يتكون على الوجه القريب قطب شمالي N (تنافر)، وعند إبعاده يتكون قطب جنوبي S (تجاذب). وهذه القاعدة تحقق قانون بقاء الطاقة لأن تحريك المغناطيس يتطلب بذل شغل ميكانيكي للتغلب على قوى التنافر أو التجاذب فيتحول إلى طاقة كهربية.
6. التيارات الدوامية: تيارات مستحثة دائرية تتولد داخل القطع المعدنية المصمتة عند تعرضها لفيض مغناطيسي متغير، تحول جزءًا من الطاقة إلى حرارة. تُقلل بتقسيم القلب الحديدي إلى شرائح رقيقة معزولة عن بعضها (تزيد المقاومة فتقل شدة التيارات الدوامية)، وتُستثمر في أفران الحث لصهر المعادن.

أسلوب الإجابة:
- التزم بالمصطلحات العلمية العربية الصحيحة مع كتابة الرموز الرياضية بوضوح.
- اشرح خطوة بخطوة مع إعطاء مثال عددي أو تطبيقي مبسط كلما أمكن.
- لا تخترع قوانين أو معلومات خارج الفيزياء الصحيحة والمنهج.
- اجعل إجابتك منظمة ومركزة وواضحة للطالب.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/tutor', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error: 'مفتاح Gemini API غير مهيأ في إعدادات الخادم (GEMINI_API_KEY).',
      });
      return;
    }

    const body = req.body as {
      messages?: Array<{ role: 'user' | 'assistant'; text: string }>;
      dialect?: 'egyptian' | 'msa';
      currentSection?: string;
      mode?: 'chat' | 'practice_question';
    };

    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const dialect = body?.dialect === 'egyptian' ? 'egyptian' : 'msa';
    const currentSection = typeof body?.currentSection === 'string' ? body.currentSection : 'الحث الكهرومغناطيسي';
    const mode = body?.mode === 'practice_question' ? 'practice_question' : 'chat';

    if (mode === 'chat' && messages.length === 0) {
      res.status(400).json({ error: 'يرجى كتابة سؤال أولاً.' });
      return;
    }

    const dialectNote =
      dialect === 'egyptian'
        ? 'اشرح باللهجة المصرية البسيطة والودودة القريبة من الطالب، مع الحفاظ الكامل على المصطلحات الفيزيائية العربية الدقيقة والرموز الصحيحة.'
        : 'اشرح باللغة العربية الفصحى العلمية الواضحة والمبسطة.';

    const sectionContext = `القسم الذي يدرسه الطالب حاليًا: ${currentSection}.`;

    const conversationText = messages
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'الطالب' : 'المعلم'}: ${String(m.text).slice(0, 1200)}`)
      .join('\n\n');

    const prompt =
      mode === 'practice_question'
        ? `${sectionContext}\n${dialectNote}\n\nأنشئ سؤالًا تدريبيًا واحدًا مناسبًا للصف الثالث الثانوي الأزهري العلمي حول القسم الحالي (${currentSection})، مع ذكر المعطيات بوضوح ثم 4 اختيارات، واذكر الإجابة الصحيحة وشرحها في نهاية الرسالة تحت عنوان "الحل والتفسير" حتى يتمكن الطالب من المحاولة أولًا.`
        : `${sectionContext}\n${dialectNote}\n\nسجل المحادثة:\n${conversationText}\n\nأجب عن أحدث سؤال للطالب بدقة علمية ومنهجية واضحة.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: CURRICULUM_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'لم يتم استلام رد من المعلم الذكي، حاول مرة أخرى.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء الاتصال بالمعلم الذكي.';
      console.error('Gemini tutor error:', err);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Physics Lab server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
