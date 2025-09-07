import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get('audio') as File;
    
    if (!audioFile) {
      return NextResponse.json(
        { error: 'No audio file provided' },
        { status: 400 }
      );
    }

    if (audioFile.size > 50 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Audio file too large (max 50MB)' },
        { status: 400 }
      );
    }

    const elevenLabsKey = request.headers.get('X-ElevenLabs-Key') || process.env.ELEVENLABS_API_KEY;
    if (!elevenLabsKey) {
      return NextResponse.json(
        { error: 'ElevenLabs API key not provided' },
        { status: 400 }
      );
    }

    const transcriptionFormData = new FormData();
    transcriptionFormData.append('file', audioFile);
    transcriptionFormData.append('model_id', 'scribe_v1');
    transcriptionFormData.append('language_code', 'en');
    transcriptionFormData.append('timestamps_granularity', 'word');
    transcriptionFormData.append('diarize', 'false');
    transcriptionFormData.append('num_speakers', '1');

    const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: {
        'xi-api-key': elevenLabsKey,
      },
      body: transcriptionFormData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('ElevenLabs API error:', response.status, errorText);
      return NextResponse.json(
        { error: 'Transcription service unavailable' },
        { status: 503 }
      );
    }

    const result = await response.json();
    console.log('ElevenLabs transcription result:', result);

    // Transform ElevenLabs response format to match our interface
    const words = (result.words || []).map((word: { text?: string; word?: string; start?: number; end?: number; logprob?: number }) => ({
      word: word.text || word.word || '',
      start: word.start || 0,
      end: word.end || 0,
      confidence: word.logprob ? Math.exp(word.logprob) : 0.8 // Convert log probability to confidence
    }));

    return NextResponse.json({
      success: true,
      transcript: result.text || '',
      words,
      duration: words.length > 0 ? words[words.length - 1].end : 0,
      confidence: result.language_probability || 0.8,
    });

  } catch (error) {
    console.error('Transcription error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export const runtime = 'nodejs';
export const maxDuration = 300;