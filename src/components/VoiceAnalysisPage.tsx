'use client';

import { useState, useEffect } from 'react';
import AudioRecorder from './recording/AudioRecorder';
import AudioPlayer from './recording/AudioPlayer';
import TranscriptView from './recording/TranscriptView';
import AnalysisView from './analysis/AnalysisView';
import ImprovementView from './improvement/ImprovementView';
import ApiKeySetup from './ApiKeySetup';

type AnalysisStep = 'record' | 'transcribe' | 'analyze' | 'improve';

interface TranscriptData {
  transcript: string;
  words: Array<{
    word: string;
    start: number;
    end: number;
    confidence?: number;
  }>;
  duration: number;
  confidence: number;
}

interface AnalysisData {
  originalTranscript: string;
  snapshot: string;
  highImpactFixes: string[];
  rubricScores: Array<{
    rubric: string;
    score: number;
    whatINoticed: string;
    liftTo10: string;
  }>;
  microEdits: Array<{
    original: string;
    microEdit: string;
    why: string;
  }>;
  refinedVersion: string;
  rehearsalScript: {
    opening: string;
    reasonsOrActivities: string[];
    close: string;
  };
  celpipAssessment: {
    overall: number;
    content: { score: number; whatINoticed: string; howToImprove: string };
    vocabulary: { score: number; whatINoticed: string; howToImprove: string };
    listenability: { score: number; whatINoticed: string; howToImprove: string };
    taskFulfillment: { score: number; whatINoticed: string; howToImprove: string };
  };
}

interface AudioSource {
  url: string;
  type: string;
}

interface ImprovementData {
  improvedText: string;
  ttsWords: Array<{
    word: string;
    start: number;
    end: number;
  }>;
  audioUrl: string;
}

export default function VoiceAnalysisPage() {
  const [currentStep, setCurrentStep] = useState<AnalysisStep>('record');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string | null>(null);
  const [audioSources, setAudioSources] = useState<AudioSource[]>([]);
  const [transcriptData, setTranscriptData] = useState<TranscriptData | null>(null);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [improvementData, setImprovementData] = useState<ImprovementData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState<{ elevenLabs: string; openRouter: string } | null>(null);
  const [isLoadingKeys, setIsLoadingKeys] = useState(true);

  useEffect(() => {
    // Check if keys are already stored on component mount
    const storedElevenLabs = localStorage.getItem('elevenlabs_api_key');
    const storedOpenRouter = localStorage.getItem('openrouter_api_key');
    
    if (storedElevenLabs && storedOpenRouter) {
      setApiKeys({ elevenLabs: storedElevenLabs, openRouter: storedOpenRouter });
    }
    setIsLoadingKeys(false);
  }, []);

  // Cleanup blob URLs when component unmounts
  useEffect(() => {
    return () => {
      if (audioUrl && audioUrl.startsWith('blob:')) {
        URL.revokeObjectURL(audioUrl);
      }
      if (improvementData?.audioUrl && improvementData.audioUrl.startsWith('blob:')) {
        URL.revokeObjectURL(improvementData.audioUrl);
      }
    };
  }, [audioUrl, improvementData?.audioUrl]);

  const handleAudioReady = async (file: File, url: string, sources?: AudioSource[]) => {
    setAudioUrl(url);
    setAudioMimeType(file.type || null);
    setAudioSources(sources || []);
    setCurrentStep('transcribe');
    
    await transcribeAudio(file);
  };

  const transcribeAudio = async (file: File) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const formData = new FormData();
      formData.append('audio', file);
      
      // Use mock for testing
      const useMock = !apiKeys?.elevenLabs || apiKeys.elevenLabs.startsWith('test');
      const endpoint = useMock ? '/api/transcribe-mock' : '/api/transcribe';
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'X-ElevenLabs-Key': apiKeys?.elevenLabs || '',
        },
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Transcription failed');
      }
      
      const data = await response.json();
      setTranscriptData(data);
      setCurrentStep('analyze');
      
      await analyzeTranscript(data.transcript);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transcription failed');
    } finally {
      setIsLoading(false);
    }
  };

  const analyzeTranscript = async (transcript: string) => {
    setIsLoading(true);
    
    try {
      // Use mock for testing
      const useMock = !apiKeys?.openRouter || apiKeys.openRouter.startsWith('test');
      const endpoint = useMock ? '/api/analyze-mock' : '/api/analyze';
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-OpenRouter-Key': apiKeys?.openRouter || '',
        },
        body: JSON.stringify({ text: transcript }),
      });
      
      if (!response.ok) {
        throw new Error('Analysis failed');
      }
      
      const data = await response.json();
      setAnalysisData(data);
      setCurrentStep('improve');
      
      await generateImprovement(data.refinedVersion || transcript);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setIsLoading(false);
    }
  };

  const generateImprovement = async (originalText: string) => {
    setIsLoading(true);
    
    try {
      // Use mock for testing (checking both keys for consistency)
      const useMock = (!apiKeys?.openRouter || apiKeys.openRouter.startsWith('test')) || 
                     (!apiKeys?.elevenLabs || apiKeys.elevenLabs.startsWith('test'));
      const endpoint = useMock ? '/api/improve-mock' : '/api/improve';
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-OpenRouter-Key': apiKeys?.openRouter || '',
          'X-ElevenLabs-Key': apiKeys?.elevenLabs || '',
        },
        body: JSON.stringify({ text: originalText }),
      });
      
      if (!response.ok) {
        throw new Error('Improvement generation failed');
      }
      
      const data = await response.json();
      setImprovementData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Improvement generation failed');
    } finally {
      setIsLoading(false);
    }
  };

  const resetSession = () => {
    // Clean up blob URL to prevent memory leaks
    if (audioUrl && audioUrl.startsWith('blob:')) {
      URL.revokeObjectURL(audioUrl);
    }
    
    setCurrentStep('record');
    setAudioUrl(null);
    setAudioMimeType(null);
    setTranscriptData(null);
    setAnalysisData(null);
    setImprovementData(null);
    setError(null);
  };

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (audioUrl && audioUrl.startsWith('blob:')) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">BitbyBit</h1>
                <p className="text-xs text-gray-500">Daily English speaking practice made simple</p>
              </div>
            </div>
            
            {currentStep !== 'record' && (
              <button 
                onClick={resetSession}
                className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              >
                New Session
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 p-4">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-red-800 font-medium">Error</p>
            </div>
            <p className="text-red-700 mt-1">{error}</p>
          </div>
        )}

        {isLoading && (
          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />
              <p className="text-blue-800">
                {currentStep === 'transcribe' && 'Transcribing your audio...'}
                {currentStep === 'analyze' && 'Analyzing your speech...'}
                {currentStep === 'improve' && 'Generating improvements...'}
              </p>
            </div>
          </div>
        )}

        <div className="max-w-4xl mx-auto space-y-6">
          {/* Debug info */}
          <div className="bg-yellow-100 p-4 rounded text-sm">
            <p>Debug: isLoadingKeys={isLoadingKeys.toString()}, hasApiKeys={!!apiKeys}</p>
          </div>
          
          {!isLoadingKeys && !apiKeys && <ApiKeySetup onKeysConfigured={setApiKeys} />}
          
          {apiKeys && currentStep === 'record' && (
            <AudioRecorder onAudioReady={handleAudioReady} />
          )}

          {audioUrl && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold mb-4">Your Recording</h2>
              <AudioPlayer 
                audioUrl={audioUrl} 
                mimeType={audioMimeType || undefined} 
                audioSources={audioSources}
                words={transcriptData?.words} 
              />
            </div>
          )}

          {transcriptData && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold mb-4">Transcript</h2>
              <TranscriptView 
                transcript={transcriptData.transcript}
                words={transcriptData.words}
                audioUrl={audioUrl!}
              />
            </div>
          )}

          {analysisData ? (
            <AnalysisView data={analysisData} />
          ) : transcriptData && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-semibold mb-4">Analysis Results</h2>
              <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-gray-600">Analyzing your speech...</p>
              </div>
            </div>
          )}

          {improvementData && (
            <ImprovementView data={improvementData} />
          )}
        </div>
      </div>
    </div>
  );
}
