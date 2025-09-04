
import React, { useState, useRef, useEffect } from 'react';
import { SendIcon, MicrophoneIcon } from './icons';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { isListening, transcript, startListening, stopListening, hasRecognitionSupport } = useSpeechRecognition();

  // Update input field with transcript from speech recognition
  useEffect(() => {
    if (transcript) {
        setInput(transcript);
    }
  }, [transcript]);

  // Auto-resize textarea height based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
      if (isListening) {
        stopListening();
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  const handleMicClick = () => {
      if (isListening) {
          stopListening();
      } else {
          startListening();
      }
  };

  return (
    <div className="px-4 pb-4 bg-gray-900">
        <form
        onSubmit={handleSubmit}
        className="flex items-end gap-3 p-3 bg-gray-800 rounded-2xl shadow-lg border border-gray-700"
        >
        <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            rows={1}
            disabled={isLoading}
            className="flex-1 bg-transparent resize-none focus:outline-none max-h-48"
        />
        {hasRecognitionSupport && (
            <button
                type="button"
                onClick={handleMicClick}
                className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors relative ${
                    isListening ? 'bg-red-600 text-white' : 'bg-gray-700 hover:bg-gray-600'
                }`}
            >
                {isListening && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>}
                <MicrophoneIcon className="w-5 h-5" />
            </button>
        )}
        <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="w-10 h-10 flex items-center justify-center bg-sky-600 rounded-full text-white disabled:bg-gray-600 disabled:cursor-not-allowed hover:bg-sky-500 transition-colors"
        >
            <SendIcon className="w-5 h-5" />
        </button>
        </form>
    </div>
  );
};

export default ChatInput;
