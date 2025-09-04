
import React from 'react';
import { Conversation } from '../types';
import { PlusIcon, TrashIcon, SpeakerOnIcon, SpeakerOffIcon } from './icons';

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onClearConversation: () => void;
  systemPrompt: string;
  onSystemPromptChange: (prompt: string) => void;
  isTtsEnabled: boolean;
  onTtsToggle: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onClearConversation,
  systemPrompt,
  onSystemPromptChange,
  isTtsEnabled,
  onTtsToggle
}) => {
  return (
    <div className="w-80 bg-gray-950 p-4 flex flex-col h-full border-r border-gray-800">
      <div className="flex items-center gap-2">
        <button
            onClick={onNewChat}
            className="flex-1 flex items-center justify-center gap-2 w-full px-4 py-3 bg-sky-600 hover:bg-sky-500 rounded-lg transition-colors font-semibold"
        >
            <PlusIcon />
            New Chat
        </button>
        <button
            onClick={onClearConversation}
            disabled={!activeConversationId}
            aria-label="Clear current conversation"
            className="flex-shrink-0 flex items-center justify-center p-3 bg-gray-800 rounded-lg transition-colors text-gray-400 enabled:hover:bg-red-500/50 enabled:hover:text-white disabled:bg-gray-800/50 disabled:cursor-not-allowed disabled:text-gray-600"
        >
            <TrashIcon className="w-5 h-5"/>
        </button>
      </div>


      <div className="mt-6 flex-1 overflow-y-auto pr-2 -mr-2">
        <h2 className="text-sm font-semibold text-gray-400 mb-2">History</h2>
        <div className="flex flex-col gap-2">
          {conversations.map((conv) => (
            <div key={conv.id} className="group relative">
                <button
                onClick={() => onSelectConversation(conv.id)}
                className={`w-full text-left px-3 py-2 rounded-md truncate text-sm ${
                    activeConversationId === conv.id
                    ? 'bg-gray-700'
                    : 'hover:bg-gray-800'
                }`}
                >
                {conv.title}
                </button>
                <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConversation(conv.id);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    <TrashIcon />
                </button>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-gray-800">
        <div className="flex justify-between items-center mb-2">
            <h2 className="text-sm font-semibold text-gray-400">Settings</h2>
        </div>
         <div className="flex items-center justify-between p-2 bg-gray-800/50 rounded-md">
            <label htmlFor="tts-toggle" className="text-sm text-gray-300">Voice Output</label>
            <button onClick={onTtsToggle} className={`p-1.5 rounded-full ${isTtsEnabled ? 'bg-sky-600' : 'bg-gray-700'}`}>
                {isTtsEnabled ? <SpeakerOnIcon className="w-5 h-5" /> : <SpeakerOffIcon className="w-5 h-5" />}
            </button>
        </div>

        <div className="mt-4">
            <h2 className="text-sm font-semibold text-gray-400 mb-2">System Prompt</h2>
            <textarea
            value={systemPrompt}
            onChange={(e) => onSystemPromptChange(e.target.value)}
            placeholder="You are a helpful assistant."
            className="w-full h-28 bg-gray-800 border border-gray-700 rounded-md p-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
