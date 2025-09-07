import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  // Add a small delay to simulate API call
  await new Promise(resolve => setTimeout(resolve, 1500));

  console.log('Mock transcription called');
  
  return NextResponse.json({
    success: true,
    transcript: "Hello, this is a test transcription with word-level timestamps. First of all, it's important to build a stable sleeping routine.",
    words: [
      { word: "Hello", start: 0.0, end: 0.5, confidence: 0.95 },
      { word: "this", start: 0.6, end: 0.8, confidence: 0.92 },
      { word: "is", start: 0.9, end: 1.1, confidence: 0.98 },
      { word: "a", start: 1.2, end: 1.3, confidence: 0.85 },
      { word: "test", start: 1.4, end: 1.8, confidence: 0.93 },
      { word: "transcription", start: 1.9, end: 2.8, confidence: 0.88 },
      { word: "with", start: 2.9, end: 3.2, confidence: 0.94 },
      { word: "word-level", start: 3.3, end: 4.0, confidence: 0.86 },
      { word: "timestamps", start: 4.1, end: 4.9, confidence: 0.89 },
      { word: "First", start: 5.5, end: 5.9, confidence: 0.92 },
      { word: "of", start: 6.0, end: 6.2, confidence: 0.65 },
      { word: "all", start: 6.3, end: 6.6, confidence: 0.78 },
      { word: "it's", start: 6.8, end: 7.1, confidence: 0.91 },
      { word: "important", start: 7.2, end: 7.9, confidence: 0.95 },
      { word: "to", start: 8.0, end: 8.2, confidence: 0.97 },
      { word: "build", start: 8.3, end: 8.7, confidence: 0.89 },
      { word: "a", start: 8.8, end: 8.9, confidence: 0.82 },
      { word: "stable", start: 9.0, end: 9.5, confidence: 0.73 },
      { word: "sleeping", start: 9.6, end: 10.2, confidence: 0.88 },
      { word: "routine", start: 10.3, end: 10.9, confidence: 0.91 }
    ],
    duration: 11.0,
    confidence: 0.89,
  });
}

export const runtime = 'nodejs';
export const maxDuration = 30;