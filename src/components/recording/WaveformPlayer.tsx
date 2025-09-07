'use client';

import { useState, useRef, useEffect } from 'react';

interface Word {
  word: string;
  start: number;
  end: number;
  confidence?: number;
}

interface WaveformPlayerProps {
  audioBlob: Blob;
  words?: Word[];
  transcript?: string;
  onWordClick?: (word: Word, index: number) => void;
  className?: string;
}

export default function WaveformPlayer({ 
  audioBlob, 
  words = [], 
  transcript = '',
  onWordClick,
  className = '' 
}: WaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [activeWordIndex, setActiveWordIndex] = useState<number>(-1);

  useEffect(() => {
    const url = URL.createObjectURL(audioBlob);
    setAudioUrl(url);
    
    const loadAudioBuffer = async () => {
      try {
        const arrayBuffer = await audioBlob.arrayBuffer();
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const buffer = await audioContext.decodeAudioData(arrayBuffer);
        setAudioBuffer(buffer);
      } catch (error) {
        console.error('Failed to decode audio:', error);
      }
    };
    
    loadAudioBuffer();
    
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [audioBlob]);

  useEffect(() => {
    if (audioBuffer) {
      drawWaveform();
    }
  }, [audioBuffer, currentTime, duration]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const handleTimeUpdate = () => {
      const time = audio.currentTime;
      setCurrentTime(time);
      
      const wordIndex = words.findIndex(
        word => time >= word.start && time <= word.end
      );
      setActiveWordIndex(wordIndex);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      setActiveWordIndex(-1);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [audioUrl, words]);

  const drawWaveform = () => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !audioBuffer || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = 80 * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = '80px';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, 80);

    const channelData = audioBuffer.getChannelData(0);
    const samples = channelData.length;
    const barWidth = rect.width / 200;
    const barCount = Math.floor(rect.width / barWidth);
    const samplesPerBar = Math.floor(samples / barCount);

    for (let i = 0; i < barCount; i++) {
      let sum = 0;
      for (let j = 0; j < samplesPerBar; j++) {
        const sampleIndex = i * samplesPerBar + j;
        if (sampleIndex < samples) {
          sum += Math.abs(channelData[sampleIndex]);
        }
      }
      const average = sum / samplesPerBar;
      const barHeight = Math.max(1, average * 60);

      const x = i * barWidth;
      const progress = duration > 0 ? currentTime / duration : 0;
      const isPlayed = (x / rect.width) < progress;

      ctx.fillStyle = isPlayed ? '#3b82f6' : '#d1d5db';
      ctx.fillRect(x, (80 - barHeight) / 2, barWidth - 1, barHeight);
    }
  };

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(console.error);
    }
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const audio = audioRef.current;
    if (!canvas || !audio || duration === 0) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const seekTime = (x / rect.width) * duration;
    audio.currentTime = seekTime;
  };

  const handleWordClick = (word: Word, index: number) => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.currentTime = word.start;
    onWordClick?.(word, index);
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

  return (
    <div className={`space-y-4 ${className}`}>
      <audio ref={audioRef} src={audioUrl} preload="metadata" />
      
      <div className="bg-gray-50 rounded-lg p-4 space-y-4">
        <div className="flex items-center gap-4">
          <button
            onClick={togglePlayPause}
            className="w-12 h-12 rounded-full bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center transition-colors"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-6 h-6 ml-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h1m4 0h1M7 7h10a2 2 0 012 2v6a2 2 0 01-2 2H7a2 2 0 01-2-2V9a2 2 0 012-2z" />
              </svg>
            )}
          </button>

          <div className="flex-1">
            <div ref={containerRef} className="w-full">
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                className="w-full cursor-pointer rounded"
              />
            </div>
            <div className="flex justify-between text-xs text-gray-600 mt-2">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="flex items-center gap-1">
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
      </div>

      {words.length > 0 && (
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <h4 className="font-semibold text-gray-900 mb-3">Interactive Transcript</h4>
          <div className="text-sm leading-relaxed">
            {words.map((word, index) => (
              <button
                key={index}
                onClick={() => handleWordClick(word, index)}
                className={`
                  inline-block mr-1 mb-1 px-1 py-0.5 rounded transition-colors
                  ${activeWordIndex === index
                    ? 'bg-blue-500 text-white'
                    : 'hover:bg-blue-100 text-gray-700'
                  }
                  ${word.confidence && word.confidence < 0.8 
                    ? 'border-b-2 border-yellow-400' 
                    : ''
                  }
                `}
                title={word.confidence ? `Confidence: ${(word.confidence * 100).toFixed(0)}%` : undefined}
              >
                {word.word}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-3">
            💡 Click any word to jump to that part of the recording. 
            Words with yellow underlines may need attention.
          </p>
        </div>
      )}
    </div>
  );
}