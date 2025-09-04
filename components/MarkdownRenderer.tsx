
import React, { useState, useEffect } from 'react';
import { CopyIcon, CheckIcon } from './icons';

interface CodeBlockProps {
    code: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ code }) => {
    const [isCopied, setIsCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(code).then(() => {
            setIsCopied(true);
        });
    };

    useEffect(() => {
        if (isCopied) {
            const timer = setTimeout(() => {
                setIsCopied(false);
            }, 2000);
            return () => clearTimeout(timer);
        }
    }, [isCopied]);

    return (
        <div className="bg-gray-950 rounded-md my-4 relative">
            <div className="flex justify-between items-center px-4 py-2 bg-gray-800 rounded-t-md">
                <span className="text-gray-400 text-sm">Code</span>
                <button onClick={handleCopy} className="flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors">
                    {isCopied ? <CheckIcon /> : <CopyIcon />}
                    <span className="text-sm">{isCopied ? 'Copied!' : 'Copy'}</span>
                </button>
            </div>
            <pre className="p-4 overflow-x-auto text-white">
                <code className="font-mono text-sm">{code}</code>
            </pre>
        </div>
    );
};

interface MarkdownRendererProps {
    content: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
    const parts = content.split(/(```[\s\S]*?```)/g);

    return (
        <div>
            {parts.map((part, index) => {
                if (part.startsWith('```') && part.endsWith('```')) {
                    const code = part.slice(3, -3).trim();
                    return <CodeBlock key={index} code={code} />;
                }
                return (
                    <span key={index} className="whitespace-pre-wrap">
                        {part}
                    </span>
                );
            })}
        </div>
    );
};

export default MarkdownRenderer;
