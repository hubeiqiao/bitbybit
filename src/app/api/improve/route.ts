import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();
    
    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'No text provided' },
        { status: 400 }
      );
    }

    if (text.trim().length === 0) {
      return NextResponse.json(
        { error: 'Empty text' },
        { status: 400 }
      );
    }

    const openRouterKey = request.headers.get('X-OpenRouter-Key') || process.env.OPENROUTER_API_KEY;
    if (!openRouterKey) {
      return NextResponse.json(
        { error: 'OpenRouter API key not provided' },
        { status: 400 }
      );
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openRouterKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://bitbybit.app',
        'X-Title': 'BitbyBit'
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        messages: [
          {
            role: 'system',
            content: `You are an expert English language coach. Your task is to improve the given text while preserving the speaker's original meaning and intent.

Guidelines:
1. Maintain the core message and meaning
2. Keep the natural speaking style appropriate for the context
3. Fix grammar, vocabulary, and clarity issues
4. Improve flow and coherence
5. Make it sound natural and fluent
6. Preserve the speaker's personality and tone

Return only the improved text without any explanations or additional commentary.`
          },
          {
            role: 'user', 
            content: `Please improve this text while preserving its meaning: "${text}"`
          }
        ],
        temperature: 0.3,
        max_tokens: 500
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenRouter API error:', response.status, errorText);
      return NextResponse.json(
        { error: 'Improvement service unavailable' },
        { status: 503 }
      );
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response format from OpenRouter');
    }

    const improvedText = data.choices[0].message.content.trim();

    const elevenLabsKey = request.headers.get('X-ElevenLabs-Key') || process.env.ELEVENLABS_API_KEY;
    if (!elevenLabsKey) {
      return NextResponse.json(
        { error: 'ElevenLabs API key not provided' },
        { status: 400 }
      );
    }

    // Use ElevenLabs TTS V3 with alignment data
    const ttsResponse = await fetch('https://api.elevenlabs.io/v1/text-to-speech/pNInz6obpgDQGcFmaJgB/with-timestamps', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'xi-api-key': elevenLabsKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: improvedText,
        model_id: 'eleven_turbo_v2_5',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.8,
          style: 0.0,
          use_speaker_boost: true
        },
        output_format: 'mp3_44100_128',
        apply_text_normalization: 'auto'
      }),
    });

    if (!ttsResponse.ok) {
      const errorText = await ttsResponse.text();
      console.error('ElevenLabs TTS error:', ttsResponse.status, errorText);
      return NextResponse.json(
        { error: 'TTS service unavailable' },
        { status: 503 }
      );
    }

    const ttsResult = await ttsResponse.json();
    
    // Convert audio buffer to base64 data URL
    const audioBuffer = Buffer.from(ttsResult.audio_base64, 'base64');
    const audioBase64 = audioBuffer.toString('base64');
    const audioUrl = `data:audio/mp3;base64,${audioBase64}`;

    // Use actual alignment data from ElevenLabs TTS V3
    const ttsWords = ttsResult.alignment?.characters ? 
      extractWordsFromAlignment(ttsResult.alignment.characters, improvedText) :
      generateEstimatedAlignment(improvedText);

    return NextResponse.json({
      success: true,
      improvedText,
      ttsWords,
      audioUrl,
    });

  } catch (error) {
    console.error('Improvement error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

function extractWordsFromAlignment(characters: Array<{ start_time_seconds: number; end_time_seconds: number; character: string }>, text: string) {
  const words: { word: string; start: number; end: number }[] = [];
  let currentWord = '';
  let wordStart = 0;
  let charIndex = 0;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    
    if (char === ' ' || i === text.length - 1) {
      if (currentWord.trim()) {
        const wordEnd = characters[charIndex - 1]?.end_time_seconds || 0;
        words.push({
          word: currentWord.trim(),
          start: wordStart,
          end: wordEnd
        });
      }
      currentWord = '';
      if (i < text.length - 1) {
        wordStart = characters[charIndex]?.start_time_seconds || 0;
      }
    } else {
      currentWord += char;
      if (charIndex === 0 && currentWord.length === 1) {
        wordStart = characters[0]?.start_time_seconds || 0;
      }
    }
    
    if (characters[charIndex]) {
      charIndex++;
    }
  }
  
  return words;
}

function generateEstimatedAlignment(text: string) {
  const words = text.split(/\s+/).filter(word => word.length > 0);
  const estimatedDuration = words.length * 0.6; // Rough estimate of 0.6s per word
  
  return words.map((word, index) => ({
    word: word.replace(/[.,!?;:]$/, ''), // Remove punctuation for alignment
    start: (index * estimatedDuration) / words.length,
    end: ((index + 1) * estimatedDuration) / words.length,
  }));
}

export const runtime = 'nodejs';
export const maxDuration = 120;