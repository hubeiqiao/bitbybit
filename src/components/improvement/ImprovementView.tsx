'use client';

import { useState, useRef, useEffect } from 'react';

interface Word {
  word: string;
  start: number;
  end: number;
}

interface ImprovementViewProps {
  data: {
    improvedText: string;
    ttsWords: Word[];
    audioUrl: string;
  };
}

export default function ImprovementView({ data }: ImprovementViewProps) {
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateWordHighlight = () => {
      const currentTime = audio.currentTime;
      
      if (data.ttsWords.length > 0) {
        // Find the word that should be highlighted based on current time
        let newWordIndex = -1;
        for (let i = 0; i < data.ttsWords.length; i++) {
          const word = data.ttsWords[i];
          const nextWord = data.ttsWords[i + 1];
          
          if (currentTime >= word.start && (!nextWord || currentTime < nextWord.start)) {
            newWordIndex = i;
            break;
          }
        }
        
        // Only update if the word index actually changed
        if (newWordIndex !== currentWordIndex && newWordIndex !== -1) {
          console.log(`Highlighting word ${newWordIndex}: "${data.ttsWords[newWordIndex]?.word}" at ${currentTime.toFixed(1)}s`);
          setCurrentWordIndex(newWordIndex);
        }
      }
      
      // Continue animation frame loop if playing
      if (!audio.paused) {
        animationFrameRef.current = requestAnimationFrame(updateWordHighlight);
      }
    };

    const handlePlay = () => {
      console.log('Audio started playing, beginning word highlighting');
      setIsPlaying(true);
      // Start the animation frame loop
      updateWordHighlight();
    };

    const handlePause = () => {
      console.log('Audio paused, stopping word highlighting');
      setIsPlaying(false);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };

    const handleEnded = () => {
      console.log('Audio ended, resetting word highlighting');
      setIsPlaying(false);
      setCurrentWordIndex(-1);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };

    // Also handle time updates for more reliable highlighting
    const handleTimeUpdate = () => {
      if (!isPlaying) return;
      
      const currentTime = audio.currentTime;
      if (data.ttsWords.length > 0) {
        let newWordIndex = -1;
        for (let i = 0; i < data.ttsWords.length; i++) {
          const word = data.ttsWords[i];
          const nextWord = data.ttsWords[i + 1];
          
          if (currentTime >= word.start && (!nextWord || currentTime < nextWord.start)) {
            newWordIndex = i;
            break;
          }
        }
        
        if (newWordIndex !== currentWordIndex && newWordIndex !== -1) {
          setCurrentWordIndex(newWordIndex);
        }
      }
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('timeupdate', handleTimeUpdate);

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [data.ttsWords, currentWordIndex, isPlaying]);

  const handleWordClick = async (wordIndex: number) => {
    const audio = audioRef.current;
    if (!audio || !data.ttsWords[wordIndex]) {
      console.error('Audio element or TTS word not found:', { audio, wordIndex, ttsWordsLength: data.ttsWords.length });
      return;
    }

    const word = data.ttsWords[wordIndex];
    console.log('Clicking TTS word:', word);
    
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
      
      // Pause first to stop any animation frame updates
      const wasPlaying = !audio.paused;
      if (wasPlaying) {
        audio.pause();
      }
      
      // Set the time and word index
      audio.currentTime = word.start;
      setCurrentWordIndex(wordIndex);
      
      console.log(`Setting audio time to ${word.start}s for word: "${word.word}"`);
      
      // Start playing if it was playing before, or if it was paused
      if (wasPlaying || audio.paused) {
        await audio.play();
        console.log('TTS Audio started playing from:', word.start);
      }
    } catch (error) {
      console.error('Error playing TTS audio:', error);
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
        console.error('Fallback TTS audio play failed:', fallbackError);
        alert('Audio playback is not supported or the audio file is corrupted. Please try refreshing the page.');
      }
    }
  };

  const togglePlayPause = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (isPlaying) {
        audio.pause();
      } else {
        // If no word is currently selected, start from the beginning
        if (currentWordIndex === -1 && data.ttsWords.length > 0) {
          audio.currentTime = 0;
          setCurrentWordIndex(0);
          console.log('Starting playback from beginning');
        }
        
        await audio.play();
        console.log(`Resuming playback from ${audio.currentTime.toFixed(1)}s`);
      }
    } catch (error) {
      console.error('Error toggling play/pause:', error);
    }
  };

  const renderWordWithTimestamp = (word: Word, index: number) => {
    const isHighlighted = index === currentWordIndex;
    
    return (
      <span
        key={index}
        onClick={() => handleWordClick(index)}
        className={`
          inline-block px-1 py-0.5 mx-0.5 rounded cursor-pointer transition-all duration-200
          ${isHighlighted 
            ? 'bg-green-500 text-white shadow-md transform scale-105' 
            : 'hover:bg-green-100 text-gray-700'
          }
        `}
        title={`${word.start.toFixed(1)}s - ${word.end.toFixed(1)}s`}
      >
        {word.word}
      </span>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-6">Improved Version</h2>

      <div className="space-y-6">
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-start gap-2 mb-3">
            <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-green-800 mb-1">AI-Enhanced Version</p>
              <p className="text-xs text-green-700">
                This version preserves your meaning while improving fluency, grammar, and clarity.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-6">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={togglePlayPause}
              className="w-12 h-12 rounded-full bg-green-500 hover:bg-green-600 text-white flex items-center justify-center transition-colors"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6" />
                </svg>
              ) : (
                <svg className="w-6 h-6 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h1m4 0h1" />
                </svg>
              )}
            </button>
            
            <div>
              <h3 className="font-medium text-gray-900">Listen to the Improved Version</h3>
              <p className="text-sm text-gray-600">Click words to jump to that moment</p>
            </div>
          </div>

          <audio ref={audioRef} src={data.audioUrl} />
          
          <div className="text-base leading-relaxed">
            {data.ttsWords.length > 0 ? (
              data.ttsWords.map((word, index) => renderWordWithTimestamp(word, index))
            ) : (
              <p className="text-gray-700">{data.improvedText}</p>
            )}
          </div>

          {isPlaying && currentWordIndex >= 0 && data.ttsWords[currentWordIndex] && (
            <div className="mt-4 p-3 bg-green-100 border border-green-300 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-green-800">
                  Now playing: &ldquo;<strong>{data.ttsWords[currentWordIndex].word}</strong>&rdquo; 
                  at {data.ttsWords[currentWordIndex].start.toFixed(1)}s
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">💡 Practice Tips:</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Listen to the improved version multiple times</li>
            <li>• Practice reading it aloud to match the natural flow</li>
            <li>• Notice the differences in grammar and word choice</li>
            <li>• Try recording yourself saying the improved version</li>
          </ul>
        </div>
      </div>
    </div>
  );
}