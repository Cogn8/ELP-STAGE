import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateCampaignIdeas(category: string, targetAudience: string) {
  const prompt = `Generate 3 creative enterprise promotional campaign ideas for a ${category} business targeting ${targetAudience}. 
  Each idea should include:
  1. A catchy name
  2. A brief description
  3. Suggested prize structure
  4. Best participation channel (Web, SMS, USSD, or WhatsApp)`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            description: { type: Type.STRING },
            prizes: { type: Type.STRING },
            channel: { type: Type.STRING }
          }
        }
      }
    }
  });

  if (response.text) {
    return JSON.parse(response.text);
  }
  return [];
}
