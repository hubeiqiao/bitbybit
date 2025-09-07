'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

interface ShadowingPlayerProps {
  text: string;
  pauseLength?: number;
  autoPlay?: boolean;
  onPhrase?: (phrase: string, index: number) => void;
  className?: string;
}

export default function ShadowingPlayer({ 
  text, 
  pauseLength = 3000, 
  autoPlay = false,
  onPhrase,
  className = '' 
}: ShadowingPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phrases, setPhrases] = useState<string[]>([]);
  const [audioUrls, setAudioUrls] = useState<string[]>([]);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const splitTextIntoPhrases = useCallback((inputText: string): string[] => {
    const sentences = inputText.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const phraseList: string[] = [];
    
    sentences.forEach(sentence => {
      const trimmed = sentence.trim();
      if (trimmed.length < 100) {
        phraseList.push(trimmed);
      } else {
        const chunks = trimmed.split(/[,;]+/).filter(s => s.trim().length > 0);
        phraseList.push(...chunks.map(chunk => chunk.trim()));
      }
    });
    
    return phraseList.filter(phrase => phrase.length > 0);
  }, []);

  useEffect(() => {
    const newPhrases = splitTextIntoPhrases(text);
    setPhrases(newPhrases);
    setCurrentPhraseIndex(0);
    setAudioUrls([]);
  }, [text, splitTextIntoPhrases]);

  const generateTTS = useCallback(async (phraseText: string): Promise<string> => {
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: phraseText }),
      });

      if (!response.ok) {
        throw new Error(`TTS failed: ${response.statusText}`);
      }

      const audioBlob = await response.blob();
      return URL.createObjectURL(audioBlob);
    } catch (err: any) {
      throw new Error(`Failed to generate audio: ${err.message}`);
    }
  }, []);

  const preloadNextPhrases = useCallback(async (startIndex: number, count: number = 3) => {
    const promises: Promise<void>[] = [];
    
    for (let i = startIndex; i < Math.min(startIndex + count, phrases.length); i++) {
      if (!audioUrls[i] && phrases[i]) {
        promises.push(
          generateTTS(phrases[i])
            .then(url => {
              setAudioUrls(prev => {
                const newUrls = [...prev];
                newUrls[i] = url;
                return newUrls;
              });
            })
            .catch(err => {
              console.error(`Failed to generate TTS for phrase ${i}:`, err);
            })
        );
      }
    }
    
    return Promise.all(promises);
  }, [phrases, audioUrls, generateTTS]);

  const playPhrase = useCallback(async (phraseIndex: number) => {
    if (phraseIndex >= phrases.length || !phrases[phraseIndex]) {
      setIsPlaying(false);
      return;
    }

    setCurrentPhraseIndex(phraseIndex);
    onPhrase?.(phrases[phraseIndex], phraseIndex);
    
    if (!audioUrls[phraseIndex]) {
      setIsGeneratingAudio(true);
      try {
        const audioUrl = await generateTTS(phrases[phraseIndex]);
        setAudioUrls(prev => {
          const newUrls = [...prev];
          newUrls[phraseIndex] = audioUrl;
          return newUrls;
        });
      } catch (err: any) {
        setError(`Failed to generate audio: ${err.message}`);
        setIsGeneratingAudio(false);
        setIsPlaying(false);
        return;
      }
      setIsGeneratingAudio(false);
    }

    const audio = audioRef.current;
    if (audio && audioUrls[phraseIndex]) {
      audio.src = audioUrls[phraseIndex];
      
      try {
        await audio.play();
        
        audio.onended = () => {
          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
          }
          
          timeoutRef.current = setTimeout(() => {
            if (isPlaying && phraseIndex < phrases.length - 1) {
              playPhrase(phraseIndex + 1);
            } else {
              setIsPlaying(false);
              setCurrentPhraseIndex(0);
            }
          }, pauseLength);
        };
        
      } catch (playError) {
        console.error('Audio playback failed:', playError);
        setError('Audio playback failed');
        setIsPlaying(false);
      }
    }
  }, [phrases, audioUrls, generateTTS, pauseLength, isPlaying, onPhrase]);

  const startShadowing = useCallback(async () => {
    if (phrases.length === 0) {
      setError('No text to play');
      return;
    }

    setError(null);
    setIsPlaying(true);
    setCurrentPhraseIndex(0);
    
    await preloadNextPhrases(0);
    await playPhrase(0);
  }, [phrases, preloadNextPhrases, playPhrase]);

  const stopShadowing = useCallback(() => {
    setIsPlaying(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);

  const jumpToPhrase = useCallback(async (phraseIndex: number) => {
    if (phraseIndex < 0 || phraseIndex >= phrases.length) return;
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    
    if (isPlaying) {
      await playPhrase(phraseIndex);
    } else {
      setCurrentPhraseIndex(phraseIndex);
    }
  }, [phrases, isPlaying, playPhrase]);

  useEffect(() => {
    if (autoPlay && phrases.length > 0) {
      startShadowing();
    }
  }, [autoPlay, phrases, startShadowing]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      audioUrls.forEach(url => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, [audioUrls]);

  if (phrases.length === 0) {
    return (
      <div className={`bg-gray-50 rounded-lg p-4 text-center ${className}`}>
        <p className="text-gray-600">No text available for shadowing practice</p>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <audio ref={audioRef} preload="none" />
      
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-semibold text-gray-900">Shadowing Practice</h4>
          <div className="flex items-center gap-2">
            <button
              onClick={isPlaying ? stopShadowing : startShadowing}
              disabled={isGeneratingAudio}
              className={`
                px-4 py-2 rounded-lg font-medium transition-colors
                ${isPlaying
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
                }
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              {isGeneratingAudio ? (
                <span className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Loading...
                </span>
              ) : isPlaying ? 'Stop' : 'Start'}
            </button>
          </div>
        </div>

        <div className="space-y-3 max-h-80 overflow-y-auto">
          {phrases.map((phrase, index) => (
            <div
              key={index}
              className={`
                p-3 rounded-lg cursor-pointer transition-colors
                ${currentPhraseIndex === index
                  ? isPlaying
                    ? 'bg-blue-100 border border-blue-300'
                    : 'bg-gray-100 border border-gray-300'
                  : 'bg-gray-50 hover:bg-gray-100 border border-transparent'
                }
              `}
              onClick={() => jumpToPhrase(index)}
            >
              <div className="flex items-start gap-3">
                <span className={`
                  flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold
                  ${currentPhraseIndex === index
                    ? isPlaying
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-400 text-white'
                    : 'bg-gray-300 text-gray-600'
                  }
                `}>
                  {index + 1}
                </span>
                <p className="text-sm text-gray-700 flex-1">{phrase}</p>
                {currentPhraseIndex === index && isPlaying && (
                  <div className="flex-shrink-0">
                    <div className="w-4 h-4 bg-blue-500 rounded-full animate-pulse"></div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-700">
            <strong>How it works:</strong> Listen to each phrase, then repeat it during the pause. 
            Click any phrase to jump to it directly.
            {pauseLength > 0 && (
              <span> Pause length: {pauseLength / 1000} seconds.</span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}