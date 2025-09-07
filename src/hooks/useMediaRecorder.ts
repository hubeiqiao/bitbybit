'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { audioStorage } from '@/lib/audioStorage';

interface UseMediaRecorderProps {
  onDataAvailable?: (chunk: Blob, sequence: number) => void;
  onRecordingComplete?: (recordingId: string, duration: number) => void;
  onError?: (error: Error) => void;
  chunkInterval?: number;
}

interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  error: string | null;
  isSupported: boolean;
  hasPermission: boolean | null;
}

export function useMediaRecorder({
  onDataAvailable,
  onRecordingComplete,
  onError,
  chunkInterval = 2000
}: UseMediaRecorderProps = {}) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingIdRef = useRef<string | null>(null);
  const chunkSequenceRef = useRef(0);
  const startTimeRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const [state, setState] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    duration: 0,
    error: null,
    isSupported: typeof navigator !== 'undefined' && 'mediaDevices' in navigator && 'MediaRecorder' in window,
    hasPermission: null,
  });

  const getSupportedMimeType = useCallback((): string => {
    const mimeTypes = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4',
      'audio/wav',
    ];

    for (const mimeType of mimeTypes) {
      if (MediaRecorder.isTypeSupported(mimeType)) {
        return mimeType;
      }
    }

    return '';
  }, []);

  const requestWakeLock = useCallback(async () => {
    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        console.log('Wake lock acquired');
      } catch (error) {
        console.warn('Wake lock request failed:', error);
      }
    }
  }, []);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release();
      wakeLockRef.current = null;
      console.log('Wake lock released');
    }
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
        } 
      });
      
      stream.getTracks().forEach(track => track.stop());
      setState(prev => ({ ...prev, hasPermission: true, error: null }));
      return true;
    } catch (error: any) {
      const errorMessage = error.name === 'NotAllowedError' 
        ? 'Microphone permission denied. Please allow microphone access and try again.'
        : error.name === 'NotFoundError'
        ? 'No microphone found. Please connect a microphone and try again.'
        : `Microphone access failed: ${error.message}`;
      
      setState(prev => ({ 
        ...prev, 
        hasPermission: false, 
        error: errorMessage 
      }));
      onError?.(new Error(errorMessage));
      return false;
    }
  }, [onError]);

  const startRecording = useCallback(async (): Promise<string | null> => {
    if (!state.isSupported) {
      const error = new Error('MediaRecorder is not supported in this browser');
      setState(prev => ({ ...prev, error: error.message }));
      onError?.(error);
      return null;
    }

    if (state.hasPermission === null) {
      const hasPermission = await requestPermission();
      if (!hasPermission) return null;
    }

    try {
      await audioStorage.init();
      await audioStorage.requestPersistentStorage();

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
        } 
      });

      const mimeType = getSupportedMimeType();
      const recorder = new MediaRecorder(stream, {
        mimeType: mimeType || undefined,
        audioBitsPerSecond: 128000,
      });

      recordingIdRef.current = `recording_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      chunkSequenceRef.current = 0;
      chunksRef.current = [];
      startTimeRef.current = Date.now();

      recorder.ondataavailable = async (event) => {
        if (event.data.size > 0 && recordingIdRef.current) {
          const sequence = chunkSequenceRef.current++;
          chunksRef.current.push(event.data);
          
          try {
            await audioStorage.saveChunk(recordingIdRef.current, event.data, sequence);
            onDataAvailable?.(event.data, sequence);
          } catch (error) {
            console.error('Failed to save audio chunk:', error);
          }
        }
      };

      recorder.onstop = async () => {
        const duration = startTimeRef.current ? Date.now() - startTimeRef.current : 0;
        
        if (recordingIdRef.current) {
          try {
            await audioStorage.saveRecording(recordingIdRef.current, 'current-user', {
              duration,
              mimeType,
              chunks: chunksRef.current.length,
            });
            onRecordingComplete?.(recordingIdRef.current, duration);
          } catch (error) {
            console.error('Failed to save recording metadata:', error);
            onError?.(new Error('Failed to save recording'));
          }
        }

        stream.getTracks().forEach(track => track.stop());
        streamRef.current = null;
        releaseWakeLock();

        setState(prev => ({
          ...prev,
          isRecording: false,
          isPaused: false,
          duration: 0,
        }));
      };

      recorder.onerror = (event: any) => {
        const error = new Error(`Recording error: ${event.error || 'Unknown error'}`);
        setState(prev => ({ ...prev, error: error.message, isRecording: false }));
        onError?.(error);
        releaseWakeLock();
      };

      recorder.start(chunkInterval);
      mediaRecorderRef.current = recorder;
      streamRef.current = stream;

      await requestWakeLock();

      setState(prev => ({
        ...prev,
        isRecording: true,
        isPaused: false,
        error: null,
      }));

      return recordingIdRef.current;
    } catch (error: any) {
      const errorMessage = `Failed to start recording: ${error.message}`;
      setState(prev => ({ ...prev, error: errorMessage }));
      onError?.(new Error(errorMessage));
      return null;
    }
  }, [state.isSupported, state.hasPermission, requestPermission, getSupportedMimeType, onDataAvailable, onRecordingComplete, onError, chunkInterval, requestWakeLock, releaseWakeLock]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && state.isRecording) {
      mediaRecorderRef.current.stop();
    }
  }, [state.isRecording]);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && state.isRecording && !state.isPaused) {
      mediaRecorderRef.current.pause();
      setState(prev => ({ ...prev, isPaused: true }));
    }
  }, [state.isRecording, state.isPaused]);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && state.isRecording && state.isPaused) {
      mediaRecorderRef.current.resume();
      setState(prev => ({ ...prev, isPaused: false }));
    }
  }, [state.isRecording, state.isPaused]);

  useEffect(() => {
    const updateDuration = () => {
      if (state.isRecording && !state.isPaused && startTimeRef.current) {
        const elapsed = Date.now() - startTimeRef.current;
        setState(prev => ({ ...prev, duration: elapsed }));
      }
    };

    const interval = setInterval(updateDuration, 100);
    return () => clearInterval(interval);
  }, [state.isRecording, state.isPaused]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      releaseWakeLock();
    };
  }, [releaseWakeLock]);

  const formatDuration = useCallback((ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }, []);

  return {
    ...state,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    requestPermission,
    formatDuration,
    currentRecordingId: recordingIdRef.current,
  };
}