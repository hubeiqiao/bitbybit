import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  // Add a small delay to simulate API call
  await new Promise(resolve => setTimeout(resolve, 2500));

  const { text } = await request.json();

  const improvedText = "Hello, this is a much improved version of your speech. First of all, it's important to establish a consistent sleep routine that works for your lifestyle. I know you enjoy chocolate and coffee, but it's essential to avoid these stimulants at least four hours before bedtime, since they can prevent you from sleeping well. I strongly recommend that you exercise regularly, as physical activity can significantly improve your sleep quality and overall health.";

  // Generate mock TTS words with realistic timing
  const words = improvedText.split(/\s+/).filter(word => word.length > 0);
  const ttsWords = words.map((word, index) => ({
    word: word.replace(/[.,!?;:]$/, ''), // Remove punctuation for alignment
    start: index * 0.6, // 0.6 seconds per word
    end: (index + 1) * 0.6,
  }));

  // For development, use a working test audio file that supports seeking
  // This would be replaced with real TTS audio from ElevenLabs in production
  const totalDuration = Math.max(...ttsWords.map(w => w.end)) + 1;
  
  // Generate a proper silent WAV file with correct duration for seeking
  const generateSeekableAudio = (durationMs: number) => {
    // Create a minimal beep tone that can be seeked through
    const sampleRate = 8000; // Lower sample rate for smaller file
    const samples = Math.floor(durationMs * sampleRate / 1000);
    const buffer = new ArrayBuffer(44 + samples * 2);
    const view = new DataView(buffer);
    
    // WAV header
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, 36 + samples * 2, true); // file size
    view.setUint32(8, 0x57415645, false); // "WAVE"
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true); // PCM header size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true); // byte rate
    view.setUint16(32, 2, true); // block align
    view.setUint16(34, 16, true); // bits per sample
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, samples * 2, true); // data size
    
    // Generate very quiet sine wave for the first second, then silence
    for (let i = 0; i < samples; i++) {
      const time = i / sampleRate;
      let amplitude = 0;
      if (time < 1) { // First second has very quiet tone
        amplitude = Math.sin(2 * Math.PI * 440 * time) * 100; // Quiet 440Hz tone
      }
      view.setInt16(44 + i * 2, amplitude, true);
    }
    
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };
  
  const audioBase64 = generateSeekableAudio(totalDuration * 1000);
  const audioUrl = `data:audio/wav;base64,${audioBase64}`;

  return NextResponse.json({
    success: true,
    improvedText,
    ttsWords,
    audioUrl,
  });
}

export const runtime = 'nodejs';
export const maxDuration = 30;