'use client';

import { useState, useRef, useEffect } from 'react';

interface AudioSource {
  url: string;
  type: string;
}

interface AudioRecorderProps {
  onAudioReady: (file: File, url: string, sources?: AudioSource[]) => void;
}

export default function AudioRecorder({ onAudioReady }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          channelCount: 1,
          sampleRate: 16000
        }
      });
      
      // Try different audio formats for maximum compatibility
      const options: MediaRecorderOptions = {};
      let selectedMimeType = 'audio/webm';
      
      // Priority order: WAV > MP4 > WebM (for better compatibility)
      if (MediaRecorder.isTypeSupported('audio/wav')) {
        options.mimeType = 'audio/wav';
        selectedMimeType = 'audio/wav';
      } else if (MediaRecorder.isTypeSupported('audio/mp4;codecs=mp4a.40.2')) {
        options.mimeType = 'audio/mp4;codecs=mp4a.40.2';
        selectedMimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options.mimeType = 'audio/mp4';
        selectedMimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        options.mimeType = 'audio/webm;codecs=opus';
        selectedMimeType = 'audio/webm';
      } else if (MediaRecorder.isTypeSupported('audio/webm')) {
        options.mimeType = 'audio/webm';
        selectedMimeType = 'audio/webm';
      } else {
        // Fallback - let browser choose
        console.warn('No supported audio MIME types found, using default');
      }
      
      console.log('Using audio format:', options.mimeType || 'default');
      
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const mimeType = mediaRecorder.mimeType || selectedMimeType;
        let extension = '.webm';
        
        if (mimeType.includes('wav')) {
          extension = '.wav';
        } else if (mimeType.includes('mp4')) {
          extension = '.mp4';
        } else if (mimeType.includes('webm')) {
          extension = '.webm';
        }
        
        console.log('Creating file with type:', mimeType, 'extension:', extension);
        
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const file = new File([blob], `recording-${Date.now()}${extension}`, { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        // Log blob details for debugging
        console.log('Created audio blob:', { 
          size: blob.size, 
          type: blob.type,
          url: url.substring(0, 50) + '...'
        });
        
        onAudioReady(file, url);
        stream.getTracks().forEach(track => track.stop());
      };

      // Start recording with timeslice to ensure we capture all data
      mediaRecorder.start(1000); // Capture data every 1 second
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processAudioFile(file);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('audio/')) {
        processAudioFile(file);
      } else {
        alert('Please drop an audio file');
      }
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
  };

  const processAudioFile = async (file: File) => {
    if (file.size > 50 * 1024 * 1024) {
      alert('File too large. Please select a file smaller than 50MB.');
      return;
    }

    try {
      const { ensurePlayableAudioFile } = await import('@/lib/audioUtils');
      const { file: playableFile, url, converted, sources } = await ensurePlayableAudioFile(file);
      if (converted) {
        console.log('Audio processing completed with multiple sources:', sources.length);
      }
      onAudioReady(playableFile, url, sources);
    } catch (err) {
      console.warn('Audio compatibility check failed, using original file:', err);
      const url = URL.createObjectURL(file);
      onAudioReady(file, url);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
      <div className="text-center">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">
          Record or Upload Your Voice
        </h2>
        <p className="text-gray-600 mb-8">
          Start by recording yourself speaking or upload an existing audio file
        </p>

        <div className="space-y-6">
          {!isRecording ? (
            <>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={startRecording}
                  className="inline-flex items-center justify-center px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                  Start Recording
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  Upload File
                </button>
              </div>

              <div className="text-sm text-gray-500">
                or
              </div>

              <div
                className={`border-2 border-dashed rounded-lg p-8 transition-colors ${
                  isDragOver 
                    ? 'border-blue-400 bg-blue-50' 
                    : 'border-gray-300 hover:border-gray-400'
                }`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
              >
                <div className="text-center">
                  <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="text-gray-600 mb-2">
                    Drag and drop an audio file here
                  </p>
                  <p className="text-sm text-gray-500">
                    Supports MP3, WAV, M4A, and other audio formats (max 50MB)
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-center">
                <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center relative">
                  <div className="w-6 h-6 bg-red-600 rounded-full animate-pulse" />
                  <div className="absolute inset-0 border-4 border-red-200 rounded-full animate-ping" />
                </div>
              </div>

              <div>
                <div className="text-3xl font-mono font-bold text-gray-900">
                  {formatTime(recordingTime)}
                </div>
                <div className="text-gray-600 mt-2">Recording...</div>
              </div>

              <button
                onClick={stopRecording}
                className="inline-flex items-center justify-center px-8 py-3 bg-gray-800 hover:bg-gray-900 text-white font-medium rounded-lg transition-colors gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                </svg>
                Stop Recording
              </button>
            </div>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>
    </div>
  );
}
