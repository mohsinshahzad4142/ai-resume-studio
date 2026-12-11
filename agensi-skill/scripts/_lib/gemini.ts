export const MODEL_FLASH = 'gemini-4-hydrogen';

export function hasGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim() && key !== 'MY_GEMINI_API_KEY');
}

export async function createGeminiClient() {
  if (!hasGeminiKey()) {
    throw new Error(
      'GEMINI_API_KEY is not set. Provide GEMINI_API_KEY in the environment to use AI mode, or run with deterministic offline mode.'
    );
  }

  let sdk: typeof import('@google/genai');
  try {
    sdk = await import('@google/genai');
  } catch {
    throw new Error(
      'Missing dependency "@google/genai". Run "npm install" inside the skill directory to enable Gemini AI features.'
    );
  }

  const ai = new sdk.GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'ai-resume-studio-agensi-skill',
      },
    },
  });

  return { ai, Type: sdk.Type, ThinkingLevel: sdk.ThinkingLevel };
}

export function buildResumeContentSchema(Type: typeof import('@google/genai').Type) {
  return {
    type: Type.OBJECT,
    properties: {
      personal: {
        type: Type.OBJECT,
        properties: {
          fullName: { type: Type.STRING },
          headline: { type: Type.STRING },
          email: { type: Type.STRING },
          phone: { type: Type.STRING },
          location: { type: Type.STRING },
          website: { type: Type.STRING },
          linkedin: { type: Type.STRING },
          github: { type: Type.STRING },
        },
        required: ['fullName', 'headline', 'email', 'phone', 'location'],
      },
      summary: { type: Type.STRING },
      experience: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            role: { type: Type.STRING },
            company: { type: Type.STRING },
            location: { type: Type.STRING },
            startDate: { type: Type.STRING },
            endDate: { type: Type.STRING },
            current: { type: Type.BOOLEAN },
            bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['id', 'role', 'company', 'startDate', 'endDate', 'bullets'],
        },
      },
      education: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            degree: { type: Type.STRING },
            school: { type: Type.STRING },
            location: { type: Type.STRING },
            startDate: { type: Type.STRING },
            endDate: { type: Type.STRING },
            gpa: { type: Type.STRING },
            honors: { type: Type.STRING },
          },
          required: ['id', 'degree', 'school', 'startDate', 'endDate'],
        },
      },
      projects: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            name: { type: Type.STRING },
            role: { type: Type.STRING },
            url: { type: Type.STRING },
            description: { type: Type.STRING },
            highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['id', 'name', 'description', 'highlights'],
        },
      },
      skills: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            category: { type: Type.STRING },
            items: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['id', 'category', 'items'],
        },
      },
      certifications: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            name: { type: Type.STRING },
            issuer: { type: Type.STRING },
            date: { type: Type.STRING },
            credentialUrl: { type: Type.STRING },
          },
          required: ['id', 'name', 'issuer', 'date'],
        },
      },
      languages: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            name: { type: Type.STRING },
            proficiency: { type: Type.STRING },
          },
          required: ['id', 'name', 'proficiency'],
        },
      },
    },
    required: ['personal', 'summary', 'experience', 'education', 'skills'],
  };
}
