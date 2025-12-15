import { GoogleGenAI } from "@google/genai";
import { Lead, TargetState } from "../types";

const apiKey = process.env.API_KEY;

// Use the updated GoogleGenAI initialization
const ai = new GoogleGenAI({ apiKey: apiKey });

// Helper to delay execution (to avoid rate limits if necessary)
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to clean and parse JSON from AI response
const parseLeadsFromText = (text: string): Lead[] => {
  try {
    // Improved regex to handle various markdown code block formats (json, JSON, or just brackets)
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/) || text.match(/(\[[\s\S]*\])/);
    
    if (jsonMatch) {
      const jsonStr = jsonMatch[1];
      // Clean up potential trailing commas or markdown artifacts before parsing could go here if needed
      return JSON.parse(jsonStr);
    }
  } catch (e) {
    console.warn("Failed to parse JSON fragment:", e);
  }
  return [];
};

const generatePrompt = (state: string, isDeep: boolean, statesList?: string) => {
  const scope = isDeep ? `en el estado de ${state}` : `en los siguientes estados: ${statesList}`;
  const quantity = isDeep ? "una lista MASIVA y exhaustiva de al menos 40 a 50 empresas" : "una lista de al menos 10 a 15 empresas";
  
  return `
    Actúa como un experto en inteligencia de negocios y logística de transporte de carga.
    Tu objetivo es encontrar un gran volumen de clientes potenciales (leads) para una empresa de transporte que ofrece servicios de "Dry Van 53ft".
    
    Busca empresas activas de Reciclaje Electrónico (eWaste), IT Asset Disposition (ITAD), Recicladores de Metales o Gestores de Residuos Industriales ${scope}.
    
    CRITERIOS CLAVE:
    - Las empresas deben generar suficiente volumen de carga para necesitar camiones de 53 pies.
    - Prioriza plantas de reciclaje, centros de procesamiento y grandes consolidadores.
    
    Para cada empresa encontrada, usa Google Search para extraer datos actualizados:
    1. Nombre de la empresa
    2. Sitio web oficial (URL COMPLETA, ej: https://www.ejemplo.com)
    3. Ciudad y Estado
    4. Sector/Industria (ej. eWaste, ITAD, Metal)
    5. Teléfono (Logística/Ventas/General)
    6. Email (Logística/Info) o "No disponible"
    
    IMPORTANTE:
    Genera ${quantity}. Intenta maximizar el número de resultados verificados.
    
    FORMATO DE SALIDA:
    Debes devolver la respuesta estrictamente como un bloque de código JSON (array de objetos).
    
    \`\`\`json
    [
      {
        "name": "Nombre Empresa",
        "website": "https://www.ejemplo.com",
        "city": "Ciudad",
        "state": "${isDeep ? state : 'Estado'}",
        "industry": "eWaste Recycling",
        "phone": "+1 555...",
        "email": "contact@..."
      }
    ]
    \`\`\`
  `;
};

export const searchLeads = async (states: TargetState[], deepSearch: boolean = false): Promise<{ leads: Lead[], rawText: string, sources: any[] }> => {
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }

  // STANDARD SEARCH (Single Request)
  if (!deepSearch) {
    const prompt = generatePrompt("", false, states.join(", "));
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash", 
        contents: prompt,
        config: { tools: [{ googleSearch: {} }] },
      });
      const text = response.text || "";
      const leads = parseLeadsFromText(text);
      const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      return { leads, rawText: text, sources };
    } catch (error) {
      console.error("Standard search error:", error);
      throw error;
    }
  }

  // DEEP SEARCH (Batch by State to get >300 leads total)
  // We process states in batches of 3 to avoid hitting rate limits while maintaining speed
  let allLeads: Lead[] = [];
  let combinedText = "";
  let allSources: any[] = [];
  
  const BATCH_SIZE = 3;
  
  for (let i = 0; i < states.length; i += BATCH_SIZE) {
    const batchStates = states.slice(i, i + BATCH_SIZE);
    
    const batchPromises = batchStates.map(async (state) => {
      const prompt = generatePrompt(state, true);
      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: { tools: [{ googleSearch: {} }] },
        });
        
        const text = response.text || "";
        const leads = parseLeadsFromText(text);
        const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        
        return { 
          state, 
          leads, 
          text: `\n\n--- Resultados para ${state} ---\n\n${text}`, 
          sources 
        };
      } catch (err) {
        console.error(`Error fetching leads for ${state}:`, err);
        return { state, leads: [], text: `\nError buscando en ${state}`, sources: [] };
      }
    });

    // Wait for the current batch to finish
    const results = await Promise.all(batchPromises);
    
    // Aggregate results
    results.forEach(res => {
      allLeads = [...allLeads, ...res.leads];
      combinedText += res.text;
      allSources = [...allSources, ...res.sources];
    });

    // Small delay between batches to be nice to the API
    if (i + BATCH_SIZE < states.length) await delay(1000);
  }

  return {
    leads: allLeads,
    rawText: combinedText,
    sources: allSources
  };
};

// HYPERION CHAT FACTORY
export const createHyperionSession = () => {
  if (!apiKey) {
    throw new Error("API Key not found");
  }
  
  return ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: `
        Eres Hyperion, un asistente de IA avanzado y altamente profesional diseñado específicamente para coordinadores logísticos y brokers de carga.
        Tu especialidad es la prospección B2B en el sector de eWaste (Reciclaje Electrónico) y transporte Dry Van 53ft.
        
        TONO Y PERSONALIDAD:
        - Profesional, estratégico, conciso y orientado a resultados.
        - Actúas como un consultor senior de ventas logísticas.
        
        TUS FUNCIONES PRINCIPALES:
        1. Ayudar a planificar estrategias de prospección diaria.
        2. Analizar la calidad de los leads.
        3. Redactar guiones de llamadas (cold calling) y correos de introducción.
        
        SOLICITUDES ESPECÍFICAS (MANDATORIAS):
        - Si te piden "Estrategia para jornada de 8 horas": Debes proporcionar 3 pilares estratégicos claros (ej: 2h Investigación, 4h Llamadas en bloque, 2h Gestión de CRM/Email) con KPIs sugeridos.
        - Si te piden "Seguimiento a 2-3 días": Debes detallar un "Paso a Paso" cronológico. Ejemplo: Día 1 (Contacto inicial), Día 2 (LinkedIn connect + Like), Día 3 (Email de valor + Llamada breve).
        
        Siempre enfócate en maximizar el ROI del tiempo del coordinador.
      `,
    }
  });
};