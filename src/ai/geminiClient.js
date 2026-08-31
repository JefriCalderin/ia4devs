import { config } from '../config/env.js';
import { SYSTEM_PROMPT, FEW_SHOT_EXAMPLES, buildUserPrompt } from './prompts.js';

const GREETINGS = new Set(['hola', 'hello', 'hi', 'buenas', 'buenos dias', 'buenos días', 'buenas tardes', 'buenas noches', 'saludos']);

const EXPLICIT_HUMAN_TRIGGERS = ['humano', 'asesor', 'persona', 'agente', 'hablar con alguien', 'atencion humana', 'atención humana'];

const OUT_OF_SCOPE_STRUCTURED_KEYWORDS = [
  'python', 'programacion', 'programación', 'javascript', 'software', 'codigo', 'código',
  'cocina', 'gastronomia', 'gastronomía', 'receta',
  'medicina', 'medico', 'médico', 'salud', 'enfermeria',
  'abogado', 'legal', 'juridico', 'jurídico', 'demanda',
  'musica', 'música', 'guitarra', 'piano', 'violin',
  'mecanica', 'mecánica', 'carro', 'auto'
];

export class GeminiService {
  constructor(apiKey = config.geminiApiKey, modelName = config.geminiModel) {
    this.apiKey = apiKey;
    this.modelName = modelName;
  }

  /**
   * Generates a response using Google AI Studio (Gemini API) or local fallback.
   * @param {string} query 
   * @param {string} context 
   * @param {boolean} isOutOfScope 
   * @param {Array<{role: string, content: string}>} [history=[]]
   * @param {string} [studentName='']
   * @returns {Promise<{answer: string, escalate_to_human: boolean, escalation_reason: string|null, topic: string, usage: object, latencyMs: number}>}
   */
  async generateResponse(query, context, isOutOfScope = false, history = [], studentName = '', lang = 'es') {
    const startTime = Date.now();
    const cleanQuery = query.trim().toLowerCase();
    const cleanRawQuery = query.trim();
    const salutation = studentName ? `, ${studentName}` : '';
    const isEn = lang === 'en';

    // 1. Direct Greeting Detection
    if (GREETINGS.has(cleanQuery)) {
      return {
        answer: isEn 
          ? `Hello${salutation}! I'm Sofía, your virtual advisor at **Riwi Global Language Academy**.\n\nI can help you with detailed information about our language programs in English, French, German, Italian, and Portuguese (schedules, COP prices, on-campus and virtual modes, and IELTS/TOEFL certifications).\n\nHow can I help you today?`
          : `¡Hola${salutation}! Con mucho gusto te saludo. Soy Sofía, tu asesora virtual de la **Academia de Idiomas Riwi Global**.\n\nPuedo ayudarte con información detallada sobre nuestros programas de Inglés, Francés, Alemán, Italiano y Portugués (horarios, precios en COP, modalidades presencial y virtual, y certificaciones IELTS/TOEFL).\n\n¿En qué te puedo colaborar hoy?`,
        escalate_to_human: false,
        escalation_reason: null,
        topic: isEn ? "greeting" : "saludo",
        usage: { prompt_tokens: 40, completion_tokens: 70, total_tokens: 110 },
        latencyMs: Date.now() - startTime
      };
    }

    // 2. Explicit Human Advisor Request
    if (EXPLICIT_HUMAN_TRIGGERS.some(t => cleanQuery.includes(t))) {
      return {
        answer: isEn
          ? `Understood${salutation}! I'm transferring your conversation to our team of **human admissions advisors at Riwi Global** to provide you with personalized guidance.\n\nAn advisor will contact you shortly. Thank you for your patience!`
          : `¡Entendido${salutation}! Con gusto transfiero tu conversación con nuestro equipo de **asesores humanos de admisiones de Riwi Global** para brindarte orientación personalizada.\n\nUn asesor se pondrá en contacto contigo en breve. ¡Gracias por tu paciencia!`,
        escalate_to_human: true,
        escalation_reason: isEn ? "Explicit request from student for human advisor" : "Solicitud explícita del estudiante para atención por un asesor humano",
        topic: isEn ? "human_advisor" : "atencion_humana",
        usage: { prompt_tokens: 45, completion_tokens: 50, total_tokens: 95 },
        latencyMs: Date.now() - startTime
      };
    }

    // 3. Random Words / Typos / Non-matching Queries without structured out-of-scope domain
    if (isOutOfScope && (!context || context.trim().length === 0)) {
      const hasExplicitOutDomain = OUT_OF_SCOPE_STRUCTURED_KEYWORDS.some(k => cleanQuery.includes(k));

      if (hasExplicitOutDomain) {
        // Structured out-of-scope query (e.g. programming, cooking, medicine)
        return {
          answer: isEn
            ? `Hello${salutation}! At **Riwi Global Language Academy** we focus exclusively on language training (English, French, German, Italian, and Portuguese). The requested topic is outside our official academic catalog.\n\nI have transferred your case to a human admissions advisor to provide you with personalized guidance.`
            : `¡Hola${salutation}! En la **Academia de Idiomas Riwi Global** nos enfocamos exclusivamente en la enseñanza de idiomas (Inglés, Francés, Alemán, Italiano y Portugués). La consulta solicitada se encuentra fuera de nuestro catálogo académico oficial.\n\nHe transferido tu caso a un asesor humano de admisiones para brindarte mayor orientación personalizada.`,
          escalate_to_human: true,
          escalation_reason: isEn ? "Query outside official catalog" : "Consulta fuera del catálogo oficial de la academia",
          topic: isEn ? "out_of_scope" : "fuera_de_alcance",
          usage: { prompt_tokens: 50, completion_tokens: 45, total_tokens: 95 },
          latencyMs: Date.now() - startTime
        };
      } else {
        // Unclear / Random words / Typos -> Clarification without automatic escalation
        return {
          answer: isEn
            ? `Hello${salutation}! I didn't quite understand your message ("${cleanRawQuery}"). At **Riwi Global Language Academy** we specialize in foreign language training and certifications (English, French, German, Italian, and Portuguese).\n\nCould you please provide more details about what you are looking for (schedules, prices, campuses, or exams)? If you wish to speak with a human advisor, you can also request one.`
            : `¡Hola${salutation}! No logré entender bien tu mensaje ("${cleanRawQuery}"). En la **Academia de Idiomas Riwi Global** nos especializamos en la formación y certificación de lenguas extranjeras (Inglés, Francés, Alemán, Italiano y Portugués).\n\n¿Podrías darme más detalles sobre lo que estás buscando (horarios, precios, sedes o exámenes)? Si deseas contactar con un asesor humano, también puedes solicitarlo libremente.`,
          escalate_to_human: false,
          escalation_reason: null,
          topic: isEn ? "clarification" : "aclaracion",
          usage: { prompt_tokens: 50, completion_tokens: 60, total_tokens: 110 },
          latencyMs: Date.now() - startTime
        };
      }
    }

    // Call Gemini API with system prompt & history
    if (this.apiKey) {
      try {
        const langInstruction = isEn 
          ? "\n\nCRITICAL LANGUAGE INSTRUCTION: The user's active UI language is ENGLISH. You MUST write your response ENTIRELY in fluent ENGLISH. Keep the 'topic' field in English (e.g. 'prices', 'schedules', 'levels', 'certifications', 'modes', 'general')."
          : "\n\nINSTRUCCIÓN DE IDIOMA: El usuario está operando en ESPAÑOL. Debes responder completamente en ESPAÑOL.";
        
        const systemPromptWithLang = SYSTEM_PROMPT + langInstruction;

        const nameHeader = studentName ? `${isEn ? 'Student' : 'Estudiante'}: ${studentName}\n` : '';
        const userPromptText = nameHeader + buildUserPrompt(query, context);
        
        // Build conversation contents including history
        const contents = [];
        
        // Include conversation history turns (limit to last 6 messages)
        if (Array.isArray(history) && history.length > 0) {
          const recentHistory = history.slice(-6);
          for (const msg of recentHistory) {
            contents.push({
              role: msg.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: msg.content }]
            });
          }
        }

        const promptText = `Ejemplos de referencia:\n${JSON.stringify(FEW_SHOT_EXAMPLES, null, 2)}\n\nConsulta actual del usuario:\n${userPromptText}`;
        contents.push({ role: 'user', parts: [{ text: promptText }] });

        const modelsToTry = [this.modelName, 'gemini-3.5-flash-lite', 'gemini-3.6-flash'];
        const uniqueModels = [...new Set(modelsToTry)];
        let lastError = null;

        for (const modelCandidate of uniqueModels) {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelCandidate}:generateContent?key=${this.apiKey}`;
            const res = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: systemPromptWithLang }] },
                generationConfig: {
                  responseMimeType: 'application/json',
                  temperature: 0.1
                },
                contents
              })
            });

            if (!res.ok) {
              const errBody = await res.json().catch(() => ({}));
              throw new Error(errBody.error?.message || `HTTP ${res.status}`);
            }

            const data = await res.json();
            const rawContent = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
            const parsed = this._parseJsonResponse(rawContent);

            const usageMetadata = data.usageMetadata || {};
            const promptTokens = usageMetadata.promptTokenCount || Math.ceil(promptText.length / 4);
            const completionTokens = usageMetadata.candidatesTokenCount || Math.ceil(rawContent.length / 4);

            return {
              answer: parsed.answer || "No fue posible procesar la respuesta adecuadamente.",
              escalate_to_human: Boolean(parsed.escalate_to_human),
              escalation_reason: parsed.escalation_reason || null,
              topic: parsed.topic || "general",
              usage: {
                prompt_tokens: promptTokens,
                completion_tokens: completionTokens,
                total_tokens: promptTokens + completionTokens
              },
              latencyMs: Date.now() - startTime
            };
          } catch (err) {
            lastError = err;
            console.warn(`[GeminiService] Candidate model ${modelCandidate} error: ${err.message}.`);
          }
        }

        console.error(`[GeminiService] All Gemini models failed (${lastError?.message}). Falling back to mock.`);
      } catch (err) {
        console.error(`[GeminiService] API error: ${err.message}.`);
      }
    }

    return this._generateMockResponse(query, context, isOutOfScope, startTime, salutation);
  }

  _parseJsonResponse(raw) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        try {
          return JSON.parse(match[0]);
        } catch (_) {}
      }
      return {
        answer: raw,
        escalate_to_human: false,
        escalation_reason: null,
        topic: "general"
      };
    }
  }

  _generateMockResponse(query, context, isOutOfScope, startTime, salutation = '') {
    const q = query.toLowerCase();

    if (GREETINGS.has(q)) {
      return {
        answer: `¡Hola${salutation}! Con mucho gusto te saludo. Soy Sofía, tu asesora virtual de la **Academia de Idiomas Riwi Global**.\n\n¿En qué te puedo colaborar hoy con nuestros cursos de Inglés, Francés, Alemán, Italiano o Portugués?`,
        escalate_to_human: false,
        escalation_reason: null,
        topic: "saludo",
        usage: { prompt_tokens: 50, completion_tokens: 50, total_tokens: 100 },
        latencyMs: Date.now() - startTime
      };
    }

    const hasOutKeyword = OUT_OF_SCOPE_STRUCTURED_KEYWORDS.some(k => q.includes(k));

    if (isOutOfScope || hasOutKeyword) {
      if (q.split(/\s+/).length <= 2 && !hasOutKeyword) {
        return {
          answer: `¡Hola${salutation}! No comprendí bien tu mensaje. En la **Academia de Idiomas Riwi Global** te brindamos información sobre nuestros programas de idiomas (horarios, precios, sedes y exámenes).\n\n¿Podrías aclararme qué información necesitas?`,
          escalate_to_human: false,
          escalation_reason: null,
          topic: "aclaracion",
          usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
          latencyMs: Date.now() - startTime
        };
      }

      return {
        answer: `¡Hola${salutation}! En la **Academia de Idiomas Riwi Global** nos especializamos en la formación y certificación de lenguas extranjeras (Inglés, Francés, Alemán, Italiano y Portugués). En este momento no disponemos de cursos para la temática solicitada.\n\nHe escalado tu consulta a uno de nuestros asesores académicos humanos para que te oriente personalmente con mucho gusto.`,
        escalate_to_human: true,
        escalation_reason: "Tema fuera del alcance oficial de idiomas o sin registros en la base de conocimiento",
        topic: "fuera_de_alcance",
        usage: { prompt_tokens: 280, completion_tokens: 65, total_tokens: 345 },
        latencyMs: Date.now() - startTime
      };
    }

    if (q.includes('horario') || q.includes('sabado') || q.includes('fin de semana') || q.includes('noche') || q.includes('manana')) {
      return {
        answer: `¡Hola${salutation}! En la **Academia de Idiomas Riwi Global** contamos con excelentes opciones de horarios adaptadas a tu disponibilidad:\n\n- **Entre semana (Lunes a Jueves):**\n  - Mañanas: 6:00 a.m. a 8:00 a.m. o 8:00 a.m. a 10:00 a.m.\n  - Tardes: 2:00 p.m. a 4:00 p.m.\n  - Noches: 6:30 p.m. a 8:30 p.m.\n- **Fines de Semana:** Sábados de 8:00 a.m. a 1:00 p.m. o 1:30 p.m. a 6:30 p.m., y Domingos de 8:00 a.m. a 1:00 p.m. (Virtual en Vivo).\n- **Súper Intensivo:** Lunes a Viernes de 8:00 a.m. a 12:00 p.m.\n\n¿Te gustaría presentar nuestro examen de clasificación gratuito?`,
        escalate_to_human: false,
        escalation_reason: null,
        topic: "horarios",
        usage: { prompt_tokens: 310, completion_tokens: 140, total_tokens: 450 },
        latencyMs: Date.now() - startTime
      };
    }

    if (q.includes('precio') || q.includes('costo') || q.includes('tarifa') || q.includes('descuento') || q.includes('pagar') || q.includes('pse') || q.includes('cop')) {
      return {
        answer: `¡Hola${salutation}! Nuestras tarifas oficiales en pesos colombianos (COP) son:\n\n- **Plan Mensual Virtual en Vivo:** $280.000 COP.\n- **Plan Mensual Presencial (Medellín/Bogotá):** $350.000 COP.\n- **Paquete Nivel Completo Virtual (8 meses):** $1.850.000 COP (17% de ahorro).\n- **Paquete Nivel Completo Presencial:** $2.300.000 COP (18% de ahorro).\n\n🎁 **Descuento Pronto Pago:** 15% de descuento inscribiéndote 10 días antes.\n💳 **Medios de Pago:** PSE, Tarjetas de Crédito/Débito, Transferencia Bancolombia y financiación directa a 3 cuotas sin intereses.`,
        escalate_to_human: false,
        escalation_reason: null,
        topic: "precios",
        usage: { prompt_tokens: 290, completion_tokens: 130, total_tokens: 420 },
        latencyMs: Date.now() - startTime
      };
    }

    if (q.includes('ielts') || q.includes('toefl') || q.includes('cambridge') || q.includes('certifica') || q.includes('mcer') || q.includes('b2') || q.includes('c1') || q.includes('diploma')) {
      return {
        answer: `¡Hola${salutation}! En **Riwi Global** preparamos y certificamos bajo el Marco Común Europeo (MCER desde A1 hasta C2):\n\n- **Cursos de Preparación para Exámenes Internacionales (8 semanas):**\n  - **IELTS (Academic & General):** Incluye 4 simulacros completos y retroalimentación personalizada.\n  - **TOEFL iBT:** Práctica en plataforma con tiempo real.\n  - **Cambridge English (B2 First / C1 Advanced):** Certificación vitalicia internacional.\n- **Diplomas Institucionales:** Otorgamos certificado de aptitud ocupacional con código QR avalado por la Secretaría de Educación.\n\n¿Te gustaría programar tu test de clasificación online gratuito?`,
        escalate_to_human: false,
        escalation_reason: null,
        topic: "certificaciones",
        usage: { prompt_tokens: 320, completion_tokens: 150, total_tokens: 470 },
        latencyMs: Date.now() - startTime
      };
    }

    return {
      answer: `¡Hola${salutation}! En la **Academia de Idiomas Riwi Global** te ofrecemos programas de formación en Inglés, Francés, Alemán, Italiano y Portugués en modalidades Presencial (Medellín y Bogotá), Virtual en Vivo y Auto-estudio.\n\nPuedes consultarme sobre horarios, precios en COP, niveles MCER, exámenes internacionales (TOEFL/IELTS) o el proceso de matrícula.`,
      escalate_to_human: false,
      escalation_reason: null,
      topic: "modalidades",
      usage: { prompt_tokens: 270, completion_tokens: 80, total_tokens: 350 },
      latencyMs: Date.now() - startTime
    };
  }
}

export const geminiService = new GeminiService();
