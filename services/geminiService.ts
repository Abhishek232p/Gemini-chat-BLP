import { GoogleGenAI, Chat, Content } from "@google/genai";
import { Message, Role } from '../types';

// Initialize the Gemini AI client.
// It will be null if the API_KEY is not set, and functions will handle this gracefully.
const API_KEY = process.env.API_KEY;
const ai = API_KEY ? new GoogleGenAI({ apiKey: API_KEY }) : null;

// Maps the application's message format to the Gemini API's content format.
function mapMessagesToGemini(messages: Message[]): Content[] {
    const history: Content[] = [];
    let lastRole: Role | null = null;

    for (const message of messages) {
        if (message.role === Role.USER) {
            history.push({ role: message.role, parts: [{ text: message.content }] });
            lastRole = Role.USER;
        } else if (message.role === Role.MODEL && lastRole === Role.USER) {
            history.push({ role: message.role, parts: [{ text: message.content }] });
            lastRole = Role.MODEL;
        }
    }
    return history;
}

/**
 * Generates a concise title for a conversation based on the initial exchange.
 * @param messages The first two messages of the conversation.
 * @returns A string representing the generated title.
 */
export const generateConversationTitle = async (messages: Message[]): Promise<string> => {
    if (!ai) {
        // Return a default title if the AI client isn't available.
        return "New Conversation";
    }

    if (messages.length < 2) {
        return "New Conversation"; // Not enough context to generate a title.
    }

    const prompt = `Based on the following conversation, create a short, concise title (4 words maximum). Only return the title text, nothing else.\n\nUser: ${messages[0].content}\nAssistant: ${messages[1].content}\n\nTitle:`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        // Clean up the response to get just the title.
        return response.text.trim().replace(/"/g, '');
    } catch (error) {
        console.error("Error generating title:", error);
        return "Chat"; // Provide a fallback title on error.
    }
};


/**
 * Streams a chat response from the Gemini API.
 * @param messages The full message history for the chat.
 * @param systemInstruction The system prompt to guide the model's behavior.
 * @param onChunk Callback function for each piece of the streamed response.
 * @param onError Callback function for handling errors.
 */
export const streamChatResponse = async (
    messages: Message[], 
    systemInstruction: string,
    onChunk: (chunk: string) => void,
    onError: (error: string) => void
): Promise<void> => {
    if (!ai) {
        onError("Error: Gemini API key not configured. Please set the API_KEY environment variable.");
        return;
    }
    
    try {
        const chat: Chat = ai.chats.create({
            model: 'gemini-2.5-flash',
            history: mapMessagesToGemini(messages.slice(0, -1)),
            config: {
                systemInstruction: systemInstruction,
            },
        });

        const lastMessage = messages[messages.length - 1];
        if (!lastMessage || lastMessage.role !== Role.USER) {
            return; // Should not happen with current app logic.
        }
        
        const response = await chat.sendMessageStream({ message: lastMessage.content });

        for await (const chunk of response) {
            onChunk(chunk.text);
        }

    } catch (error) {
        console.error("Error streaming from Gemini:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        onError(`Error: Could not get a response from the model. Details: ${errorMessage}`);
    }
};
