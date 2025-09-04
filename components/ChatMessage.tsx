
import React from 'react';
import { Message, Role } from '../types';
import { UserIcon, BotIcon, SpeakerOnIcon } from './icons';
import MarkdownRenderer from './MarkdownRenderer';

interface ChatMessageProps {
  message: Message;
  isSpeaking?: boolean;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, isSpeaking = false }) => {
  const { role, content } = message;
  const isUser = role === Role.USER;
  const isError = role === Role.MODEL && content.startsWith('Error:');

  const containerClasses = [
    'flex', 'gap-4', 'p-4',
    isUser ? 'bg-gray-800/20' : 'bg-gray-700/20',
    isError ? '!bg-red-500/10 border-t border-b border-red-500/20' : '',
  ].join(' ');

  const contentClasses = [
      'flex-1', 'pt-1',
      isError ? 'text-red-300' : '',
  ].join(' ');

  return (
    <div className={containerClasses}>
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center relative">
        {isUser ? <UserIcon className="w-5 h-5"/> : <BotIcon className="w-5 h-5"/>}
        {isSpeaking && (
            <div className="absolute -bottom-1 -right-1 bg-sky-500 rounded-full p-0.5 animate-pulse">
                <SpeakerOnIcon className="w-3 h-3 text-white" />
            </div>
        )}
      </div>
      <div className={contentClasses}>
        {content ? (
            <MarkdownRenderer content={content} />
        ) : (
            role === Role.MODEL && <span className="animate-pulse">...</span>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;
