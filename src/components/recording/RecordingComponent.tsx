'use client';

import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useMediaRecorder } from '@/hooks/useMediaRecorder';
import RecordingButton from './RecordingButton';
import WaveformPlayer from './WaveformPlayer';
import TranscriptView from './TranscriptView';

interface RecordingComponentProps {
  topic: string;
  onComplete: () => void;
}

type RecordingStep = 'ready' | 'recording' | 'recorded' | 'transcribing' | 'analyzing' | 'complete';

export default function RecordingComponent({ topic, onComplete }: RecordingComponentProps) {
  const { user } = useAuth();
  const [step, setStep] = useState<RecordingStep>('ready');
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [transcript, setTranscript] = useState<string>('');
  const [words, setWords] = useState<any[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    isRecording,
    isPaused,
    duration,
    isSupported,
    hasPermission,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    requestPermission,
    formatDuration,
    error: recordingError,
  } = useMediaRecorder({
    onRecordingComplete: handleRecordingComplete,
    onError: (err) => setError(err.message),
  });

  async function handleRecordingComplete(id: string, recordingDuration: number) {
    setRecordingId(id);
    setStep('recorded');
    
    try {
      const { audioStorage } = await import('@/lib/audioStorage');
      const assembledBlob = await audioStorage.assembleRecording(id);
      setAudioBlob(assembledBlob);
    } catch (err: any) {
      setError(`Failed to assemble recording: ${err.message}`);
    }
  }

  const handleStartRecording = useCallback(async () => {
    setError(null);
    const id = await startRecording();
    if (id) {
      setStep('recording');
    }
  }, [startRecording]);

  const handleStopRecording = useCallback(() => {
    stopRecording();
  }, [stopRecording]);

  const handleTranscribeAudio = useCallback(async () => {
    if (!audioBlob || !user) return;
    
    setStep('transcribing');
    setError(null);

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Transcription failed: ${response.statusText}`);
      }

      const result = await response.json();
      setTranscript(result.transcript);
      setWords(result.words || []);
      setStep('analyzing');
      
      await handleAnalyzeTranscript(result.transcript);
    } catch (err: any) {
      setError(`Transcription failed: ${err.message}`);
      setStep('recorded');
    }
  }, [audioBlob, user]);

  const handleAnalyzeTranscript = useCallback(async (transcriptText: string) => {
    if (!user || !transcriptText.trim()) return;

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transcript: transcriptText,
          userId: user.uid,
        }),
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      const result = await response.json();
      setAnalysis(result.analysis);
      setStep('complete');
    } catch (err: any) {
      setError(`Analysis failed: ${err.message}`);
      setStep('complete');
    }
  }, [user]);

  const handleRetakeRecording = useCallback(() => {
    setStep('ready');
    setRecordingId(null);
    setAudioBlob(null);
    setTranscript('');
    setWords([]);
    setAnalysis(null);
    setError(null);
  }, []);

  const handleMarkAsFinal = useCallback(() => {
    onComplete();
  }, [onComplete]);

  if (!isSupported) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h3 className="font-semibold text-red-900 mb-2">Audio Recording Not Supported</h3>
        <p className="text-red-700 text-sm">
          Your browser doesn't support audio recording. Please use a modern browser like Chrome, Firefox, or Safari.
        </p>
      </div>
    );
  }

  if (hasPermission === false) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 text-center">
        <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        </div>
        <h3 className="font-semibold text-yellow-900 mb-2">Microphone Permission Required</h3>
        <p className="text-yellow-700 text-sm mb-4">
          We need access to your microphone to record your speaking practice.
        </p>
        <button
          onClick={requestPermission}
          className="bg-yellow-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-yellow-700 transition-colors"
        >
          Grant Permission
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex gap-3">
            <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {step === 'ready' && (
          <div className="p-6 text-center">
            <p className="text-gray-600 mb-6">Tap the record button when you're ready to practice speaking</p>
            <RecordingButton
              isRecording={isRecording}
              onStart={handleStartRecording}
              onStop={handleStopRecording}
              duration={duration}
              formatDuration={formatDuration}
            />
          </div>
        )}

        {step === 'recording' && (
          <div className="p-6 text-center space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Recording in Progress</h3>
              <p className="text-sm text-gray-600">Speak clearly and naturally</p>
            </div>
            
            <RecordingButton
              isRecording={isRecording}
              isPaused={isPaused}
              onStart={handleStartRecording}
              onStop={handleStopRecording}
              onPause={pauseRecording}
              onResume={resumeRecording}
              duration={duration}
              formatDuration={formatDuration}
            />
            
            <div className="text-2xl font-bold text-blue-600">
              {formatDuration(duration)}
            </div>
            
            <div className="max-w-xs mx-auto">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-500 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${Math.min((duration / (3 * 60 * 1000)) * 100, 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-2">Maximum: 3 minutes</p>
            </div>
          </div>
        )}

        {step === 'recorded' && audioBlob && (
          <div className="p-6 space-y-4">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Recording Complete</h3>
              <p className="text-sm text-gray-600">Listen to your recording and get AI feedback</p>
            </div>
            
            <WaveformPlayer audioBlob={audioBlob} />
            
            <div className="flex gap-3">
              <button
                onClick={handleRetakeRecording}
                className="flex-1 py-3 px-4 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Record Again
              </button>
              <button
                onClick={handleTranscribeAudio}
                className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                Get Feedback
              </button>
            </div>
          </div>
        )}

        {(step === 'transcribing' || step === 'analyzing') && (
          <div className="p-6 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {step === 'transcribing' ? 'Transcribing...' : 'Analyzing...'}
            </h3>
            <p className="text-sm text-gray-600">
              {step === 'transcribing' 
                ? 'Converting your speech to text'
                : 'Getting AI feedback on your speaking'
              }
            </p>
          </div>
        )}

        {step === 'complete' && (
          <div className="p-6 space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Analysis Complete</h3>
              <p className="text-sm text-gray-600">Review your transcript and feedback</p>
            </div>
            
            {audioBlob && <WaveformPlayer audioBlob={audioBlob} words={words} transcript={transcript} />}
            
            <TranscriptView 
              transcript={transcript}
              analysis={analysis}
            />
            
            <div className="flex gap-3">
              <button
                onClick={handleRetakeRecording}
                className="flex-1 py-3 px-4 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Try Again
              </button>
              <button
                onClick={handleMarkAsFinal}
                className="flex-1 py-3 px-4 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
              >
                Mark as Final
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}