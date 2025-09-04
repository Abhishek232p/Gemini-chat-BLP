
import { useState, useEffect } from 'react';

export const useTextToSpeech = () => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    
    const synth = window.speechSynthesis;

    const speak = (text: string) => {
        if (synth.speaking) {
            console.error('SpeechSynthesis.speaking');
            return;
        }
        if (text !== '') {
            const utterThis = new SpeechSynthesisUtterance(text);
            utterThis.onend = () => {
                setIsSpeaking(false);
            };
            utterThis.onerror = (event) => {
                console.error('SpeechSynthesisUtterance.onerror', event);
                setIsSpeaking(false);
            };
            setIsSpeaking(true);
            synth.speak(utterThis);
        }
    };

    const cancel = () => {
        synth.cancel();
        setIsSpeaking(false);
    };

    useEffect(() => {
        // Cancel speech when the component unmounts
        return () => {
            cancel();
        };
    }, []);

    return {
        isSpeaking,
        speak,
        cancel,
    };
};
