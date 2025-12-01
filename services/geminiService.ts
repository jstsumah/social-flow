import { GoogleGenAI, Type } from "@google/genai";
import { Platform } from "../types";

const apiKey = process.env.API_KEY || '';

// Initialize client only if API key exists to avoid immediate crash, though functionality will fail.
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const generatePostContent = async (
  topic: string,
  platform: Platform,
  tone: string,
  framework?: string
): Promise<{ content: string; hashtags: string[] }> => {
  if (!ai) throw new Error("API Key is missing");

  const model = "gemini-2.5-flash";
  
  let frameworkPrompt = "";
  if (framework && framework !== 'Standard') {
      switch(framework) {
          case 'Promotional': frameworkPrompt = "Structure: Hook -> Value Proposition -> Call to Action (Sale/Launch focus)."; break;
          case 'Educational': frameworkPrompt = "Structure: Problem -> Solution/Tip -> Takeaway (How-to focus)."; break;
          case 'AIDA': frameworkPrompt = "Structure: Attention -> Interest -> Desire -> Action."; break;
          case 'PAS': frameworkPrompt = "Structure: Problem -> Agitation -> Solution."; break;
          case 'Question': frameworkPrompt = "Start with an engaging question/poll to drive comments."; break;
          case 'Storytelling': frameworkPrompt = "Use a narrative structure (Beginning, Middle, End) to be relatable and personal."; break;
          default: frameworkPrompt = "";
      }
  }

  const prompt = `Write a social media post for ${platform} about: "${topic}".
  Tone: ${tone}.
  ${frameworkPrompt}
  Include relevant hashtags.
  Return JSON with 'content' (the post text without hashtags) and 'hashtags' (an array of strings).`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Error generating text:", error);
    throw error;
  }
};

export const generatePostImage = async (prompt: string): Promise<string> => {
  if (!ai) throw new Error("API Key is missing");

  const model = "gemini-2.5-flash-image";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
    });

    // Iterate parts to find inlineData (image)
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Error generating image:", error);
    throw error;
  }
};

export const optimizeText = async (text: string): Promise<string> => {
  if (!ai) throw new Error("API Key missing");

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Rewrite the following text to be more engaging, concise, and viral-ready for social media. Keep the original meaning but punch it up: "${text}"`,
  });

  return response.text || text;
};

export const generatePostVideo = async (prompt: string): Promise<string> => {
  // Create a new instance to ensure we use the latest key (e.g. if user just selected a paid key)
  // The environment variable is automatically updated by the window.aistudio flow
  const freshAi = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    let operation = await freshAi.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await freshAi.operations.getVideosOperation({operation: operation});
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed");

    // Fetch the video content
    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const blob = await response.blob();
    
    // Convert to base64 for app usage
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
  } catch (error: any) {
    console.error("Error generating video:", error);
    throw error;
  }
};