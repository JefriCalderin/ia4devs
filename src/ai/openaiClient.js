import OpenAI from 'openai';
import { config } from '../config/env.js';
import { SYSTEM_PROMPT, FEW_SHOT_EXAMPLES, buildUserPrompt } from './prompts.js';
import { geminiService } from './geminiClient.js';

export class OpenAIService {
  constructor(apiKey = config.openaiApiKey) {
    this.apiKey = apiKey;
    this.client = this.apiKey ? new OpenAI({ apiKey: this.apiKey }) : null;
  }

  /**
   * Generates a response using Google Gemini, OpenAI, or local fallback.
   * @param {string} query 
   * @param {string} context 
   * @param {boolean} isOutOfScope 
   * @returns {Promise<{answer: string, escalate_to_human: boolean, escalation_reason: string|null, topic: string, usage: object}>}
   */
  async generateResponse(query, context, isOutOfScope = false, history = [], studentName = '', lang = 'es') {
    const startTime = Date.now();

    // Use Gemini if AI_PROVIDER is set to gemini or Gemini API key exists and OpenAI key is not provided
    if ((config.aiProvider === 'gemini' || config.geminiApiKey) && !this.apiKey) {
      return geminiService.generateResponse(query, context, isOutOfScope, history, studentName, lang);
    }

    // If context is completely empty and out of scope, fast-track escalation
    if (isOutOfScope && (!context || context.trim().length === 0)) {
      return {
        answer: "¡Hola! En la **Academia de Idiomas Riwi Global** nos enfocamos exclusivamente en la enseñanza de idiomas (Inglés, Francés, Alemán, Italiano y Portugués). La consulta solicitada se encuentra fuera de nuestro alcance académico oficial.\n\nHe transferido tu caso a un asesor humano de admisiones para brindarte mayor orientación personalizada.",
        escalate_to_human: true,
        escalation_reason: "Consulta fuera del catálogo oficial de la academia",
        topic: "fuera_de_alcance",
        usage: { prompt_tokens: 50, completion_tokens: 45, total_tokens: 95 },
        latencyMs: Date.now() - startTime
      };
    }

    if (this.client) {
      try {
        const messages = [
          { role: "system", content: SYSTEM_PROMPT },
          ...FEW_SHOT_EXAMPLES,
          { role: "user", content: buildUserPrompt(query, context) }
        ];

        const completion = await this.client.chat.completions.create({
          model: config.openaiModel,
          messages,
          temperature: 0.1, // Low temperature to prevent hallucinations
          response_format: { type: "json_object" }
        });

        const rawContent = completion.choices[0]?.message?.content || '{}';
        const parsed = this._parseJsonResponse(rawContent);

        return {
          answer: parsed.answer || "No fue posible procesar la respuesta adecuadamente.",
          escalate_to_human: Boolean(parsed.escalate_to_human),
          escalation_reason: parsed.escalation_reason || null,
          topic: parsed.topic || "general",
          usage: completion.usage || { prompt_tokens: 300, completion_tokens: 150, total_tokens: 450 },
          latencyMs: Date.now() - startTime
        };
      } catch (err) {
        console.error(`[OpenAIService] API error: ${err.message}. Falling back to rule-based generation.`);
      }
    }

    // Fallback heuristic processor (for offline testing / missing API key)
    return this._generateMockResponse(query, context, isOutOfScope, startTime);
  }

  _parseJsonResponse(raw) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      // Try to extract JSON between braces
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

  _generateMockResponse(query, context, isOutOfScope, startTime) {
    const q = query.toLowerCase();

    // Check for obvious out-of-scope triggers
    const outOfScopeKeywords = ['python', 'programacion', 'cocina', 'medicina', 'violin', 'abogado', 'legal', 'musica', 'javascript'];
    const hasOutKeyword = outOfScopeKeywords.some(k => q.includes(k));

    if (isOutOfScope || hasOutKeyword) {
      return {
        answer: "¡Hola! En la **Academia de Idiomas Riwi Global** nos especializamos en la formación y certificación de lenguas extranjeras (Inglés, Francés, Alemán, Italiano y Portugués). En este momento no disponemos de cursos para la temática solicitada.\n\nHe escalado tu consulta a uno de nuestros asesores académicos humanos para que te oriente personalmente con mucho gusto.",
        escalate_to_human: true,
        escalation_reason: "Tema fuera del alcance oficial de idiomas o sin registros en la base de conocimiento",
        topic: "fuera_de_alcance",
        usage: { prompt_tokens: 280, completion_tokens: 65, total_tokens: 345 },
        latencyMs: Date.now() - startTime
      };
    }

    // Schedules detection
    if (q.includes('horario') || q.includes('sabado') || q.includes('fin de semana') || q.includes('noche') || q.includes('manana')) {
      return {
        answer: "¡Hola! En la **Academia de Idiomas Riwi Global** contamos con excelentes opciones de horarios adaptadas a tu disponibilidad:\n\n- **Entre semana (Lunes a Jueves):**\n  - Mañanas: 6:00 a.m. a 8:00 a.m. o 8:00 a.m. a 10:00 a.m.\n  - Tardes: 2:00 p.m. a 4:00 p.m.\n  - Noches: 6:30 p.m. a 8:30 p.m.\n- **Fines de Semana:** Sábados de 8:00 a.m. a 1:00 p.m. o 1:30 p.m. a 6:30 p.m., y Domingos de 8:00 a.m. a 1:00 p.m. (Virtual en Vivo).\n- **Súper Intensivo:** Lunes a Viernes de 8:00 a.m. a 12:00 p.m.\n\n¿Te gustaría presentar nuestro examen de clasificación gratuito?",
        escalate_to_human: false,
        escalation_reason: null,
        topic: "horarios",
        usage: { prompt_tokens: 310, completion_tokens: 140, total_tokens: 450 },
        latencyMs: Date.now() - startTime
      };
    }

    // Pricing & discounts detection
    if (q.includes('precio') || q.includes('costo') || q.includes('tarifa') || q.includes('descuento') || q.includes('pagar') || q.includes('pse') || q.includes('cop')) {
      return {
        answer: "¡Hola! Nuestras tarifas oficiales en pesos colombianos (COP) son:\n\n- **Plan Mensual Virtual en Vivo:** $280.000 COP.\n- **Plan Mensual Presencial (Medellín/Bogotá):** $350.000 COP.\n- **Paquete Nivel Completo Virtual (8 meses):** $1.850.000 COP (17% de ahorro).\n- **Paquete Nivel Completo Presencial:** $2.300.000 COP (18% de ahorro).\n\n🎁 **Descuento Pronto Pago:** 15% de descuento inscribiéndote 10 días antes.\n💳 **Medios de Pago:** PSE, Tarjetas de Crédito/Débito, Transferencia Bancolombia y financiación directa a 3 cuotas sin intereses.",
        escalate_to_human: false,
        escalation_reason: null,
        topic: "precios",
        usage: { prompt_tokens: 290, completion_tokens: 130, total_tokens: 420 },
        latencyMs: Date.now() - startTime
      };
    }

    // Certifications & levels detection
    if (q.includes('ielts') || q.includes('toefl') || q.includes('cambridge') || q.includes('certifica') || q.includes('mcer') || q.includes('b2') || q.includes('c1') || q.includes('diploma')) {
      return {
        answer: "¡Hola! En **Riwi Global** preparamos y certificamos bajo el Marco Común Europeo (MCER desde A1 hasta C2):\n\n- **Cursos de Preparación para Exámenes Internacionales (8 semanas):**\n  - **IELTS (Academic & General):** Incluye 4 simulacros completos y retroalimentación personalizada.\n  - **TOEFL iBT:** Práctica en plataforma con tiempo real.\n  - **Cambridge English (B2 First / C1 Advanced):** Certificación vitalicia internacional.\n- **Diplomas Institucionales:** Otorgamos certificado de aptitud ocupacional con código QR avalado por la Secretaría de Educación.\n\n¿Te gustaría programar tu test de clasificación online gratuito?",
        escalate_to_human: false,
        escalation_reason: null,
        topic: "certificaciones",
        usage: { prompt_tokens: 320, completion_tokens: 150, total_tokens: 470 },
        latencyMs: Date.now() - startTime
      };
    }

    // Default general informative answer
    return {
      answer: "¡Hola! En la **Academia de Idiomas Riwi Global** te ofrecemos programas de formación en Inglés, Francés, Alemán, Italiano y Portugués en modalidades Presencial (Medellín y Bogotá), Virtual en Vivo y Auto-estudio.\n\nPuedes consultarme sobre horarios, precios en COP, niveles MCER, exámenes internacionales (TOEFL/IELTS) o el proceso de matrícula.",
      escalate_to_human: false,
      escalation_reason: null,
      topic: "modalidades",
      usage: { prompt_tokens: 270, completion_tokens: 80, total_tokens: 350 },
      latencyMs: Date.now() - startTime
    };
  }
}

export const openaiService = new OpenAIService();
