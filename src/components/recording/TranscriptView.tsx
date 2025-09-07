'use client';

import { useState, useRef, useEffect } from 'react';

interface Word {
  word: string;
  start: number;
  end: number;
  confidence?: number;
}

interface TranscriptViewProps {
  transcript: string;
  words: Word[];
  audioUrl: string;
}

export default function TranscriptView({ transcript, words, audioUrl }: TranscriptViewProps) {
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const animationFrameRef = useRef<number>();

  // Remove debug logging for cleaner console

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateWordHighlight = () => {
      const currentTime = audio.currentTime;
      
      if (words.length > 0) {
        const wordIndex = words.findIndex((word, index) => {
          const nextWord = words[index + 1];
          return currentTime >= word.start && (!nextWord || currentTime < nextWord.start);
        });
        
        if (wordIndex !== currentWordIndex) {
          setCurrentWordIndex(wordIndex);
        }
      }
      
      if (!audio.paused) {
        animationFrameRef.current = requestAnimationFrame(updateWordHighlight);
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      updateWordHighlight();
    };

    const handlePause = () => {
      setIsPlaying(false);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentWordIndex(-1);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [words, currentWordIndex]);

  const handleWordClick = async (wordIndex: number) => {
    const audio = audioRef.current;
    if (!audio || !words[wordIndex]) {
      console.error('Audio element or word not found:', { audio, wordIndex, wordsLength: words.length });
      return;
    }

    const word = words[wordIndex];
    console.log('Clicking word:', word);
    
    try {
      // Wait for audio to be ready
      if (audio.readyState < 2) {
        await new Promise((resolve) => {
          const onCanPlay = () => {
            audio.removeEventListener('canplay', onCanPlay);
            resolve(null);
          };
          audio.addEventListener('canplay', onCanPlay);
          audio.load();
        });
      }
      
      // Set the time first
      audio.currentTime = word.start;
      setCurrentWordIndex(wordIndex);
      
      // Then play if needed
      if (audio.paused) {
        await audio.play();
        console.log('Audio started playing from:', word.start);
      }
    } catch (error) {
      console.error('Error playing audio:', error);
      // Enhanced fallback with better error handling
      try {
        await new Promise((resolve, reject) => {
          const onLoadedData = () => {
            audio.removeEventListener('loadeddata', onLoadedData);
            audio.removeEventListener('error', onError);
            resolve(null);
          };
          const onError = (e: Event) => {
            audio.removeEventListener('loadeddata', onLoadedData);
            audio.removeEventListener('error', onError);
            reject(e);
          };
          audio.addEventListener('loadeddata', onLoadedData);
          audio.addEventListener('error', onError);
          audio.load();
        });
        
        audio.currentTime = word.start;
        setCurrentWordIndex(wordIndex);
        await audio.play();
      } catch (fallbackError) {
        console.error('Fallback audio play failed:', fallbackError);
        alert('Audio playback is not supported or the audio file is corrupted. Please try refreshing the page.');
      }
    }
  };

  const getConfidenceColor = (confidence?: number) => {
    if (!confidence) return 'text-gray-700 bg-gray-50';
    if (confidence >= 0.9) return 'text-green-700 bg-green-50';
    if (confidence >= 0.7) return 'text-yellow-700 bg-yellow-50';
    return 'text-red-700 bg-red-50';
  };

  const renderWordWithTimestamp = (word: Word, index: number) => {
    const isHighlighted = index === currentWordIndex;
    const confidence = word.confidence || 1;
    
    return (
      <span
        key={index}
        onClick={() => handleWordClick(index)}
        className={`
          inline-block px-2 py-1 mx-0.5 rounded cursor-pointer transition-all duration-200 font-medium
          ${isHighlighted 
            ? 'bg-blue-600 text-white shadow-lg transform scale-105 ring-2 ring-blue-300' 
            : `hover:bg-blue-50 hover:shadow-sm ${getConfidenceColor(confidence)} border border-transparent hover:border-blue-200`
          }
        `}
        title={`${word.start.toFixed(1)}s - ${word.end.toFixed(1)}s (${Math.round(confidence * 100)}% confidence)`}
      >
        {word.word}
      </span>
    );
  };

  return (
    <div>
      <audio key={audioUrl} ref={audioRef} src={audioUrl} preload="auto" playsInline />
      
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-gray-900">Interactive Transcript</h3>
          <div className="text-xs text-gray-500">
            Click words to jump to that moment
          </div>
        </div>
        
        <div className="text-sm text-gray-600 mb-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-green-500 rounded"></div>
              <span>High confidence (90%+)</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-yellow-500 rounded"></div>
              <span>Medium confidence (70-89%)</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-red-500 rounded"></div>
              <span>Low confidence (&lt;70%)</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4 leading-relaxed">
        {words.length > 0 ? (
          <div className="text-base text-gray-800">
            {words.map((word, index) => renderWordWithTimestamp(word, index))}
          </div>
        ) : (
          <p className="text-gray-700">{transcript || 'Loading transcript...'}</p>
        )}
      </div>

      {isPlaying && currentWordIndex >= 0 && words[currentWordIndex] && (
        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-blue-800">
              Now playing: &ldquo;<strong>{words[currentWordIndex].word}</strong>&rdquo; 
              at {words[currentWordIndex].start.toFixed(1)}s
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
