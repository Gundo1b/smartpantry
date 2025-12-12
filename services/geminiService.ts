import { GoogleGenAI, Type } from "@google/genai";
import { Recipe } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Constants for Models
const MODEL_VISION = 'gemini-2.5-flash';
const MODEL_TEXT = 'gemini-2.5-flash';

/**
 * Analyzes an image (base64) and identifies food items.
 */
export const identifyItemsFromImage = async (base64Image: string): Promise<string[]> => {
  try {
    // Remove header if present (e.g., "data:image/jpeg;base64,")
    const cleanBase64 = base64Image.split(',')[1] || base64Image;

    const response = await ai.models.generateContent({
      model: MODEL_VISION,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64,
            },
          },
          {
            text: "Identify the food ingredients and grocery items in this image. Return a list of distinct item names (e.g., 'Chicken', 'Maize Meal', 'Tomatoes'). Ignore non-food items.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of identified food items",
            },
          },
          required: ["items"],
        },
      },
    });

    const json = JSON.parse(response.text || '{"items": []}');
    return json.items || [];
  } catch (error) {
    console.error("Error identifying items:", error);
    throw new Error("Failed to identify items from image.");
  }
};

/**
 * Generates meal suggestions based on available inventory.
 */
export const suggestMeals = async (inventoryItems: string[]): Promise<Recipe[]> => {
  if (inventoryItems.length === 0) return [];

  try {
    const prompt = `
      I have the following ingredients in my pantry/fridge: ${inventoryItems.join(', ')}.
      Suggest 3 distinct, delicious dinner recipes I can make. 
      You can assume I have basic staples like oil, salt, pepper, and water.
      If I am missing minor ingredients, list them.
      Focus on what I can make MAINLY with what I have.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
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
              ingredientsUsed: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Ingredients from my list used in this recipe"
              },
              missingIngredients: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Ingredients I need to buy or might be missing" 
              },
              instructions: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Step by step instructions" 
              },
              difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] },
              timeMinutes: { type: Type.INTEGER }
            },
            required: ["name", "description", "ingredientsUsed", "instructions", "difficulty", "timeMinutes"],
          },
        },
      },
    });

    const json = JSON.parse(response.text || '[]');
    return json as Recipe[];
  } catch (error) {
    console.error("Error generating recipes:", error);
    throw new Error("Failed to generate meal suggestions.");
  }
};

/**
 * Creates a chat session with the Chef persona, aware of current inventory.
 */
export const createChefChat = (inventoryItems: string[]) => {
  const inventoryContext = inventoryItems.length > 0 
    ? `The user currently has these items in their pantry: ${inventoryItems.join(', ')}.`
    : "The user's pantry is currently empty.";

  const systemInstruction = `You are "Chef AI", a friendly, expert culinary assistant. 
  ${inventoryContext}
  
  Your goal is to help the user decide what to eat, explain recipes, or answer cooking questions.
  - If they ask for advice, prioritize using their pantry items.
  - Keep responses concise, encouraging, and easy to read on a mobile device.
  - If they simply ask "What can I eat?", suggest something simple using their ingredients.
  - You can answer general food questions even if they don't have ingredients.
  `;

  return ai.chats.create({
    model: MODEL_TEXT,
    config: {
      systemInstruction,
    },
  });
};