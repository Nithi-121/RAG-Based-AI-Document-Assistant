import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function askGemini(prompt: string, context: string) {
  try {
    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      systemInstruction: "You are DocuMind AI, a professional document assistant. You answer questions based strictly on the provided context. If the answer isn't in the context, clearly state that but offer to provide general knowledge if relevant. Keep formatting clean using and readable markdown."
    });

    const fullPrompt = `
CONTEXT FROM DOCUMENT:
---
${context.slice(0, 50000)} 
---

USER QUESTION: ${prompt}

TASK: Provide a precise answer based on the context above. Use bullet points or bold text where it helps clarity.
`;

    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Gemini Error:", error);
    throw error;
  }
}
