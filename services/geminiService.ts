import { GoogleGenAI, Chat, Content, Part } from "@google/genai";
import { UploadedFile, Message } from "../types";

// Initialize the client
// API Key is assumed to be in process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// System instruction to guide the model's behavior as a RAG tool
const SYSTEM_INSTRUCTION = `You are an expert knowledge assistant. 
Your primary task is to answer questions based strictly on the provided documents. 
If the answer cannot be found in the documents, polititely state that the information is not available in the context.
Do not hallucinate facts. Cite the document name if possible when providing answers.
You are helpful, concise, and professional.`;

let chatSession: Chat | null = null;

export const initializeChat = () => {
  chatSession = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.2, // Lower temperature for more factual responses
    },
  });
  return chatSession;
};

export const resetChat = () => {
  chatSession = null;
};

export const sendMessageToGemini = async (
  text: string,
  files: UploadedFile[]
): Promise<string> => {
  if (!chatSession) {
    initializeChat();
  }

  if (!chatSession) {
    throw new Error("Failed to initialize chat session");
  }

  // Construct the message parts
  const parts: Part[] = [];

  // Add files as inline data
  // Note: We only need to send files once, but for simplicity in this stateless-ish wrapper,
  // we might want to manage when files are sent. 
  // However, `chatSession` maintains history. 
  // Strategy: The UI should track "new" files that haven't been sent yet.
  // For this implementation, we will assume the UI passes ONLY the files that need to be introduced
  // to the context in this turn, OR we rely on the model handling repeat content gracefully (though wasteful).
  
  // Ideally, the UI passes 'newFiles' separate from 'allFiles'.
  // We will iterate and add them.
  
  for (const file of files) {
    parts.push({
      inlineData: {
        mimeType: file.type,
        data: file.data
      }
    });
  }

  // Add the text prompt
  parts.push({ text });

  try {
    const result = await chatSession.sendMessage({
      message: { 
        role: 'user', 
        parts: parts 
      }
    });
    
    return result.text || "No response generated.";
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "An error occurred while communicating with Gemini.");
  }
};
