'use client';

import { useState, useRef, useEffect, useMemo } from 'react';

interface Word {
  word: string;
  start: number;
  end: number;
  confidence?: number;
}

interface AudioSource {
  url: string;
  type: string;
}

interface AudioPlayerProps {
  audioUrl: string;
  mimeType?: string;
  audioSources?: AudioSource[]; // Multiple source fallbacks
  words?: Word[];
  className?: string;
  onCurrentWordChange?: (wordIndex: number) => void;
}

export default function AudioPlayer({ 
  audioUrl, 
  mimeType,
  audioSources,
  words = [], 
  className = '', 
  onCurrentWordChange 
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [currentSourceIndex, setCurrentSourceIndex] = useState(0);
  const hasTriedAllSourcesRef = useRef(false);
  const fallbackUrlRef = useRef<string | null>(null);
  
  // Build sources array from props
  const sources = useMemo(() => {
    const primarySources: AudioSource[] = [];
    
    // Add primary source
    primarySources.push({
      url: audioUrl,
      type: mimeType || 'audio/webm' // Default to webm for MediaRecorder output
    });
    
    // Add any additional sources provided
    if (audioSources && audioSources.length > 0) {
      primarySources.push(...audioSources);
    }
    
    return primarySources;
  }, [audioUrl, mimeType, audioSources]);

  // Reset source index when props change
  useEffect(() => {
    setCurrentSourceIndex(0);
    hasTriedAllSourcesRef.current = false;
  }, [audioUrl, mimeType, audioSources]);

  // Cleanup any generated fallback blob URLs
  useEffect(() => {
    return () => {
      if (fallbackUrlRef.current) {
        try { URL.revokeObjectURL(fallbackUrlRef.current); } catch {}
        fallbackUrlRef.current = null;
      }
    };
  }, []);

  const convertToWavFromUrl = async (src: string): Promise<{ url: string; type: string } | null> => {
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
      const arrayBuffer = await response.arrayBuffer();
      const AudioContextCtor: typeof AudioContext = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext || (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).webkitAudioContext!;
      const audioCtx = new AudioContextCtor();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
      const { audioBufferToWavBlob } = await import('@/lib/wav');
      const wavBlob = audioBufferToWavBlob(audioBuffer, { sampleRate: 44100 });
      if (fallbackUrlRef.current) {
        try { URL.revokeObjectURL(fallbackUrlRef.current); } catch {}
      }
      const url = URL.createObjectURL(wavBlob);
      fallbackUrlRef.current = url;
      return { url, type: 'audio/wav' };
    } catch (err) {
      console.warn('On-the-fly WAV conversion failed:', err);
      return null;
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;

    const handleLoadedMetadata = () => {
      setDuration(audio.duration || 0);
      console.log('Audio metadata loaded, duration:', audio.duration);
    };

    const handleTimeUpdate = () => {
      const time = audio.currentTime;
      setCurrentTime(time);
      
      if (words.length > 0) {
        const wordIndex = words.findIndex((word, index) => {
          const nextWord = words[index + 1];
          return time >= word.start && (!nextWord || time < nextWord.start);
        });
        
        if (wordIndex !== currentWordIndex) {
          setCurrentWordIndex(wordIndex);
          onCurrentWordChange?.(wordIndex);
        }
      }
    };

    const handlePlay = () => {
      setIsPlaying(true);
      console.log('Audio started playing');
    };

    const handlePause = () => {
      setIsPlaying(false);
      console.log('Audio paused');
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      console.log('Audio ended');
    };

    const handleError = async (e: Event) => {
      const target = e.target as HTMLAudioElement;
      const mediaError = target.error;
      const errorCode = mediaError?.code;
      const errorMap: Record<number, string> = {
        1: 'MEDIA_ERR_ABORTED: fetching process aborted by user',
        2: 'MEDIA_ERR_NETWORK: error occurred when downloading',
        3: 'MEDIA_ERR_DECODE: error in decoding',
        4: 'MEDIA_ERR_SRC_NOT_SUPPORTED: audio/video not supported'
      };
      const friendly = errorCode ? errorMap[errorCode] : 'Unknown error';
      const safeUrl = typeof audioUrl === 'string' ? (audioUrl.substring(0, 50) + '...') : 'n/a';
      console.error('Audio error event:', {
        code: errorCode,
        friendly,
        audioUrl: safeUrl,
        currentSrc: target.currentSrc?.substring(0, 50) + '...',
        networkState: target.networkState,
        readyState: target.readyState,
        mediaErrorMessage: mediaError?.message
      });

      // When browser reports unsupported source, try next source in list
      if (errorCode === 4 && currentSourceIndex < sources.length - 1) {
        console.log(`Source ${currentSourceIndex} failed, trying next source...`);
        setCurrentSourceIndex(prev => prev + 1);
        return; // Let the useEffect handle the source change
      }
      
      // If all sources failed, try WAV conversion as last resort
      if (errorCode === 4 && !hasTriedAllSourcesRef.current && currentSourceIndex >= sources.length - 1) {
        console.log('All sources failed, attempting WAV conversion as last resort...');
        hasTriedAllSourcesRef.current = true;
        setIsLoading(true);
        
        const converted = await convertToWavFromUrl(audioUrl); // Use original URL
        if (converted) {
          console.log('WAV conversion successful, adding as fallback source');
          // Create a temporary fallback source
          if (fallbackUrlRef.current) {
            try { URL.revokeObjectURL(fallbackUrlRef.current); } catch {}
          }
          fallbackUrlRef.current = converted.url;
          
          // Update the audio element directly
          const audio = audioRef.current;
          if (audio) {
            audio.src = converted.url;
            audio.load();
          }
          setIsLoading(false);
          return;
        } else {
          console.warn('WAV conversion failed - no more fallback options');
        }
      }
      
      // Stop loading state for any error
      setIsPlaying(false);
      setIsLoading(false);
    };

    const handleCanPlay = () => {
      console.log('Audio can play, readyState:', audio.readyState);
    };

    const handleLoadStart = () => {
      const currentSource = sources[currentSourceIndex];
      const srcUrl = currentSource?.url || 'unknown';
      console.log('Audio load started for:', srcUrl.substring(0, 50) + '...');
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('loadstart', handleLoadStart);

    // Load current <source> elements
    try {
      audio.load();
    } catch (loadError) {
      console.warn('Audio load threw, retrying:', loadError);
      // Try once more
      audio.load();
    }

  return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('loadstart', handleLoadStart);
    };
  }, [audioUrl, sources, currentSourceIndex, words, currentWordIndex, onCurrentWordChange]);

  const togglePlayPause = async () => {
    const audio = audioRef.current;
    if (!audio || isLoading) return;

    try {
      if (isPlaying) {
        audio.pause();
      } else {
        setIsLoading(true);
        
        // Validate the audio URL first
        const currentSource = sources[currentSourceIndex];
        if (!currentSource?.url) {
          throw new Error('No audio URL provided');
        }
        
        // For blob URLs, check if the blob is still accessible
        if (currentSource.url.startsWith('blob:')) {
          try {
            const response = await fetch(currentSource.url);
            if (!response.ok) {
              throw new Error('Audio file is no longer accessible. Please re-upload the file.');
            }
            console.log('Blob URL validation successful');
          } catch (blobError) {
            console.error('Blob URL validation failed:', blobError);
            throw new Error('Audio file is no longer accessible. Please re-upload the file.');
          }
        }

        // Ensure current sources are loaded
        audio.load();

        // Wait for audio to be ready
        if (audio.readyState < 2) {
          console.log('Waiting for audio to load...');
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(new Error('Audio loading timeout - file may be too large or corrupted'));
            }, 15000); // Increased timeout for better reliability

            const onCanPlay = () => {
              console.log('Audio ready to play');
              clearTimeout(timeout);
              audio.removeEventListener('canplay', onCanPlay);
              audio.removeEventListener('error', onError);
              audio.removeEventListener('loadeddata', onLoadedData);
              resolve(null);
            };

            const onLoadedData = () => {
              console.log('Audio data loaded');
              if (audio.readyState >= 2) {
                onCanPlay();
              }
            };

            const onError = (e: Event) => {
              clearTimeout(timeout);
              audio.removeEventListener('canplay', onCanPlay);
              audio.removeEventListener('error', onError);
              audio.removeEventListener('loadeddata', onLoadedData);
              const target = e.target as HTMLAudioElement;
              const error = target.error;
              reject(new Error(`Audio loading failed: ${error?.message || 'Unknown error'} (code: ${error?.code})`));
            };

            audio.addEventListener('canplay', onCanPlay);
            audio.addEventListener('loadeddata', onLoadedData);
            audio.addEventListener('error', onError);
            
            if (audio.readyState >= 2) {
              onCanPlay();
            }
          });
        }

        // Now attempt to play
        console.log('Attempting to play audio...');
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          await playPromise;
        }
        console.log('Audio playback started successfully');
      }
    } catch (error) {
      const err = error as Error & { name?: string; code?: number };
      console.error('Audio play failed:', {
        name: err?.name,
        message: err?.message,
        code: err?.code,
        audioReadyState: audio?.readyState,
        audioNetworkState: audio?.networkState,
        audioSrc: audio?.src?.substring(0, 50) + '...',
      });

      // Don't attempt fallback for AbortError
      if (err?.name === 'AbortError') {
        console.log('Play request was aborted, likely due to rapid clicking');
        return;
      }

      // Try next source if available
      if (currentSourceIndex < sources.length - 1) {
        console.log('Play failed, trying next source...');
        setCurrentSourceIndex(prev => prev + 1);
        setIsLoading(false);
        return;
      }

      // Show user-friendly error message
      const errorMessage = err?.message || 'Unknown error occurred';
      alert(`Unable to play audio: ${errorMessage}\n\nPlease try:\n• Re-uploading the audio file\n• Using a different audio format (MP3, WAV, M4A)\n• Checking that the file isn't corrupted`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;

    const seekTime = (parseFloat(event.target.value) / 100) * duration;
    audio.currentTime = seekTime;
  };

  const changePlaybackRate = (rate: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.playbackRate = rate;
    setPlaybackRate(rate);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={`bg-gray-50 rounded-lg p-4 ${className}`}>
      <audio 
        key={`${sources[currentSourceIndex]?.url || 'none'}`} 
        ref={audioRef} 
        preload="auto" 
        playsInline 
        {...(!sources[currentSourceIndex]?.url.startsWith('blob:') ? { crossOrigin: 'anonymous' } : {})}
      >
        {sources.map((source, index) => (
          <source 
            key={`${source.url}-${index}`}
            src={source.url} 
            type={source.type}
          />
        ))}
        {fallbackUrlRef.current && (
          <source src={fallbackUrlRef.current} type="audio/wav" />
        )}
        Your browser does not support audio playback.
      </audio>
      
      <div className="flex items-center gap-4">
        <button
          onClick={togglePlayPause}
          disabled={isLoading}
          className={`w-10 h-10 rounded-full text-white flex items-center justify-center transition-colors ${
            isLoading 
              ? 'bg-gray-400 cursor-not-allowed' 
              : 'bg-blue-500 hover:bg-blue-600'
          }`}
          aria-label={isLoading ? "Loading..." : isPlaying ? "Pause" : "Play"}
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : isPlaying ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h1m4 0h1M7 7h10a2 2 0 012 2v6a2 2 0 01-2 2H7a2 2 0 01-2-2V9a2 2 0 012-2z" />
            </svg>
          )}
        </button>

        <div className="flex-1">
          <div className="relative">
            <input
              type="range"
              min="0"
              max="100"
              value={progressPercentage}
              onChange={handleSeek}
              className="w-full h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer slider"
            />
            <div 
              className="absolute top-0 left-0 h-2 bg-blue-500 rounded-lg pointer-events-none"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-600 mt-1">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Speed:</span>
          {[0.5, 0.75, 1, 1.25, 1.5].map((rate) => (
            <button
              key={rate}
              onClick={() => changePlaybackRate(rate)}
              className={`
                px-2 py-1 text-xs rounded transition-colors
                ${playbackRate === rate
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }
              `}
            >
              {rate}x
            </button>
          ))}
        </div>
      </div>

      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }

        .slider::-moz-range-thumb {
          height: 16px;
          width: 16px;
          border-radius: 50%;
          background: #3b82f6;
          cursor: pointer;
          border: none;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }
      `}</style>
    </div>
  );
}
