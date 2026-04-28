import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = import.meta.env.VITE_GEMINI_KEY || "dummy";
const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

export interface AiSuggestion {
  department: string;
  estimatedDays: number;
  priority: "high" | "medium" | "low";
}

export async function generateComplaintSuggestion(category: string, description: string): Promise<AiSuggestion | null> {
  const prompt = `Given a civic complaint of category '${category}' with description: '${description}', suggest the responsible municipal department and estimated resolution time in days. Return JSON only: { "department": string, "estimatedDays": number, "priority": "high" | "medium" | "low" }`;
  
  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().replace(/```json\n|\n```|```/g, '').trim();
    return JSON.parse(text) as AiSuggestion;
  } catch (error) {
    console.error("Gemini AI generation failed:", error);
    return null;
  }
}
