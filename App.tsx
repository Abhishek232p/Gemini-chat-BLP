
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Conversation, Message, Role } from './types';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import { streamChatResponse, generateConversationTitle } from './services/geminiService';
import { useTextToSpeech } from './hooks/useTextToSpeech';
import { BotIcon } from './components/icons';

// Constants for localStorage keys
const CONVERSATIONS_KEY = 'gemini_conversations';
const SYSTEM_PROMPT_KEY = 'gemini_system_prompt';
const TTS_ENABLED_KEY = 'gemini_tts_enabled';

const App: React.FC = () => {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
    const [systemPrompt, setSystemPrompt] = useState<string>('You are a helpful, honest, and concise assistant. You prefer to reason step-by-step. You must refuse unsafe requests. Cite your sources when using RAG.');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isTtsEnabled, setIsTtsEnabled] = useState<boolean>(false);
    const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

    const { speak, cancel, isSpeaking } = useTextToSpeech();
    const chatEndRef = useRef<HTMLDivElement>(null);
    
    // Load state from localStorage on initial render
    useEffect(() => {
        try {
            const storedConversations = localStorage.getItem(CONVERSATIONS_KEY);
            if (storedConversations) {
                const parsedConversations: Conversation[] = JSON.parse(storedConversations);
                setConversations(parsedConversations);
                if (parsedConversations.length > 0) {
                    setActiveConversationId(parsedConversations[0].id);
                }
            }

            const storedPrompt = localStorage.getItem(SYSTEM_PROMPT_KEY);
            if (storedPrompt) {
                setSystemPrompt(storedPrompt);
            }
            
            const storedTtsEnabled = localStorage.getItem(TTS_ENABLED_KEY);
            if (storedTtsEnabled) {
                setIsTtsEnabled(JSON.parse(storedTtsEnabled));
            }
        } catch (error) {
            console.error("Failed to load state from localStorage:", error);
        }
    }, []);

    // Save conversations to localStorage whenever they change
    useEffect(() => {
        try {
            localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
        } catch (error) {
            console.error("Failed to save conversations to localStorage:", error);
        }
    }, [conversations]);

    // Save system prompt to localStorage whenever it changes
    useEffect(() => {
        try {
            localStorage.setItem(SYSTEM_PROMPT_KEY, systemPrompt);
        } catch (error) {
            console.error("Failed to save system prompt to localStorage:", error);
        }
    }, [systemPrompt]);

    // Save TTS setting to localStorage
    useEffect(() => {
        try {
            localStorage.setItem(TTS_ENABLED_KEY, JSON.stringify(isTtsEnabled));
        } catch (error) {
            console.error("Failed to save TTS setting to localStorage:", error);
        }
    }, [isTtsEnabled]);
    
    // Manage speaking state indicator
    useEffect(() => {
        if (!isSpeaking) {
            setSpeakingMessageId(null);
        }
    }, [isSpeaking]);

    const activeConversation = conversations.find(c => c.id === activeConversationId);
    const generateId = () => `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const handleNewChat = useCallback(() => {
        cancel(); // Stop any ongoing speech
        const newId = generateId();
        const newConversation: Conversation = {
            id: newId,
            title: 'New Conversation',
            messages: [],
        };
        setConversations(prev => [newConversation, ...prev]);
        setActiveConversationId(newId);
    }, [cancel]);

    const handleDeleteConversation = (id: string) => {
        setConversations(prev => prev.filter(c => c.id !== id));
        if (activeConversationId === id) {
            const remainingConversations = conversations.filter(c => c.id !== id);
            setActiveConversationId(remainingConversations.length > 0 ? remainingConversations[0].id : null);
        }
    };
    
    const handleSelectConversation = (id: string) => {
        cancel(); // Stop speech when switching conversations
        setActiveConversationId(id);
    };

    const handleClearConversation = useCallback(() => {
        if (!activeConversationId) return;
        if (window.confirm('Are you sure you want to clear all messages in this conversation?')) {
            setConversations(prev =>
                prev.map(c =>
                    c.id === activeConversationId ? { ...c, messages: [] } : c
                )
            );
        }
    }, [activeConversationId]);
    
    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if(activeConversation?.messages.length) {
            setTimeout(scrollToBottom, 100);
        }
    }, [activeConversation?.messages]);

    const handleSendMessage = async (input: string) => {
        if (!activeConversation) return;
        cancel();

        const isNewConversation = activeConversation.messages.length === 0;
        const userMessage: Message = { role: Role.USER, content: input };
        
        const updatedMessages: Message[] = [...activeConversation.messages, userMessage];
        const placeholderModelMessage: Message = { role: Role.MODEL, content: '' };

        setConversations(prev =>
            prev.map(c =>
                c.id === activeConversationId ? { ...c, messages: [...updatedMessages, placeholderModelMessage] } : c
            )
        );
        setIsLoading(true);
        
        let fullModelResponse = '';
        let finalMessageId = '';

        const onChunk = (chunk: string) => {
            fullModelResponse += chunk;
            setConversations(prev =>
                prev.map(c => {
                    if (c.id === activeConversationId) {
                        const newMessages = [...c.messages];
                        if (newMessages.length > 0 && newMessages[newMessages.length-1].role === Role.MODEL) {
                            newMessages[newMessages.length-1].content = fullModelResponse;
                        }
                        return { ...c, messages: newMessages };
                    }
                    return c;
                })
            );
        };

        const onError = (error: string) => {
            fullModelResponse = error;
             setConversations(prev =>
                prev.map(c => {
                    if (c.id === activeConversationId) {
                        const newMessages = [...c.messages];
                         if (newMessages.length > 0 && newMessages[newMessages.length-1].role === Role.MODEL) {
                            newMessages[newMessages.length-1].content = fullModelResponse;
                        }
                        return { ...c, messages: newMessages };
                    }
                    return c;
                })
            );
        };

        await streamChatResponse(updatedMessages, systemPrompt, onChunk, onError);
        
        // After streaming is complete, speak the response if TTS is enabled.
        if (isTtsEnabled && !fullModelResponse.startsWith('Error:')) {
            // Get the ID of the last message to track speaking state
            const currentConv = conversations.find(c => c.id === activeConversationId);
            if(currentConv && currentConv.messages.length > 0) {
                finalMessageId = `${activeConversationId}-${currentConv.messages.length - 1}`;
                setSpeakingMessageId(finalMessageId);
            }
            speak(fullModelResponse);
        }

        setIsLoading(false);

        if (isNewConversation && !fullModelResponse.startsWith('Error:')) {
            const finalMessagesForTitle: Message[] = [userMessage, { role: Role.MODEL, content: fullModelResponse }];
            const title = await generateConversationTitle(finalMessagesForTitle);
            setConversations(prev =>
                prev.map(c =>
                    c.id === activeConversationId ? { ...c, title } : c
                )
            );
        }
    };

    return (
        <div className="flex h-screen font-sans">
            <Sidebar
                conversations={conversations}
                activeConversationId={activeConversationId}
                onNewChat={handleNewChat}
                onSelectConversation={handleSelectConversation}
                onDeleteConversation={handleDeleteConversation}
                onClearConversation={handleClearConversation}
                systemPrompt={systemPrompt}
                onSystemPromptChange={setSystemPrompt}
                isTtsEnabled={isTtsEnabled}
                onTtsToggle={() => setIsTtsEnabled(prev => !prev)}
            />
            <main className="flex-1 flex flex-col bg-gray-800">
                {activeConversation ? (
                    <>
                        <div className="flex-1 overflow-y-auto">
                            {activeConversation.messages.map((msg, index) => {
                                const messageId = `${activeConversation.id}-${index}`;
                                return (
                                    <ChatMessage 
                                        key={index} 
                                        message={msg}
                                        isSpeaking={speakingMessageId === messageId}
                                    />
                                );
                            })}
                           <div ref={chatEndRef} />
                        </div>
                        <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-400">
                        <BotIcon className="w-16 h-16 mb-4 text-gray-500" />
                        <h1 className="text-2xl font-semibold text-gray-200">Gemini Chat Blueprint</h1>
                        <p className="mt-2">Start a new conversation to begin.</p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default App;
