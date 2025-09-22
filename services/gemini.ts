

import { GoogleGenAI } from "@google/genai";

// Use a singleton pattern to lazily initialize the AI client
let aiClient: GoogleGenAI | null = null;
const getAiClient = (): GoogleGenAI => {
    if (!aiClient) {
        // Defer initialization until the first time an AI feature is used.
        // This prevents the app from crashing on load in a browser environment
        // where process.env.API_KEY is not available at startup.
        if (typeof process === 'undefined' || !process.env.API_KEY) {
             console.warn("API_KEY environment variable not set. Gemini services will not be available.");
             // Return a mock or throw an error, depending on desired behavior
             // For now, we'll let it fail on usage to make it obvious.
        }
        aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
    return aiClient;
}

// FIX: Added getRoutePlan function to use Gemini for route planning.
export const getRoutePlan = async (prompt: string): Promise<string> => {
    try {
        const ai = getAiClient();
        const systemInstruction = "You are an expert route planner for truck drivers in Turkey. " +
            "Provide a clear, concise route plan. Include major highways (e.g., O-4, D-100), " +
            "estimated travel time, and potential rest stops or notable landmarks. " +
            "Consider truck-specific restrictions and suggest the most efficient path. " +
            "Format your response using markdown for clarity (e.g., use bold for highway names).";

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                systemInstruction: systemInstruction,
            },
        });

        return response.text;
    } catch (error) {
        console.error("Error calling Gemini API for route plan:", error);
        throw new Error("Failed to generate route plan from Gemini API.");
    }
};
