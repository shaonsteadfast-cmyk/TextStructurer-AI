import { GoogleGenAI, Type } from "@google/genai";

// Use a robust way to get the API key that works in both AI Studio and Vercel
const getApiKey = () => {
  return (
    import.meta.env.VITE_GEMINI_API_KEY || 
    process.env.GEMINI_API_KEY || 
    ""
  );
};

const apiKey = getApiKey();
if (!apiKey) {
  console.warn("GEMINI_API_KEY is missing. AI features will not work. Please set VITE_GEMINI_API_KEY in your environment.");
}

const ai = new GoogleGenAI({ apiKey });

export interface ExtractedInfo {
  name: string;
  id: string;
  email?: string;
  role?: string;
  additionalInfo?: string;
}

export async function extractStructuredData(text: string): Promise<ExtractedInfo[]> {
  if (!text.trim()) return [];

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Extract names, IDs, and any other relevant information (email, role, etc.) from the following messy text. 
    
    The text may contain multiple languages (e.g. English and Bengali). 
    
    IMPORTANT: If the same person (same name or same ID) appears multiple times with different pieces of information, AGGREGATE all their data into a single entry for that person. 
    
    Return a list of unique people found.
    
    Text:
    ${text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Full name of the person" },
            id: { type: Type.STRING, description: "ID number or unique identifier (if multiple, separate by comma)" },
            email: { type: Type.STRING, description: "Email address (if multiple, separate by comma)" },
            role: { type: Type.STRING, description: "Job title or role (if multiple, separate by comma)" },
            additionalInfo: { type: Type.STRING, description: "Any other relevant details found, listed line by line if multiple" },
          },
          required: ["name"],
        },
      },
    },
  });

  try {
    const data = JSON.parse(response.text || "[]");
    return data;
  } catch (error) {
    console.error("Failed to parse AI response", error);
    return [];
  }
}
