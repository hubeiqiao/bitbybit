interface AudioSource {
  url: string;
  type: string;
}

export async function ensurePlayableAudioFile(file: File): Promise<{ file: File; url: string; converted: boolean; sources: AudioSource[] }> {
  console.log('Processing audio file:', {
    name: file.name,
    type: file.type,
    size: file.size
  });

  const typeLower = (file.type || '').toLowerCase();
  const nameLower = (file.name || '').toLowerCase();

  const sources: AudioSource[] = [];
  const originalUrl = URL.createObjectURL(file);
  
  // Always add the original file as the primary source
  sources.push({
    url: originalUrl,
    type: file.type || 'audio/webm'
  });

  // If it's already WAV, we're good to go with just the original
  const isAlreadyWav = typeLower.includes('audio/wav') || nameLower.endsWith('.wav') || typeLower.includes('audio/x-wav');
  if (isAlreadyWav) {
    console.log('File is already WAV, using original file only');
    return { file, url: originalUrl, converted: false, sources };
  }

  // Check if we should attempt WAV conversion for this file type
  const shouldAttemptConversion = !typeLower.includes('mp3') && !typeLower.includes('audio/mpeg');
  
  if (shouldAttemptConversion) {
    // Try to create a WAV fallback source for better compatibility
    console.log('Creating WAV fallback source for better browser compatibility');
    try {
      const arrayBuffer = await file.arrayBuffer();
      console.log('File loaded as ArrayBuffer, size:', arrayBuffer.byteLength);

      const AudioContextCtor: typeof AudioContext = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext || (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).webkitAudioContext!;
      const audioCtx = new AudioContextCtor();
      console.log('Audio context created, sample rate:', audioCtx.sampleRate);

      console.log('Attempting to decode audio data...');
      
      // For m4a files and other problematic formats, the decodeAudioData might fail
      // due to codec limitations in different browsers
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
      console.log('Audio decoded successfully:', {
        duration: audioBuffer.duration,
        sampleRate: audioBuffer.sampleRate,
        numberOfChannels: audioBuffer.numberOfChannels,
        length: audioBuffer.length
      });

      // Encode to WAV at 44.1kHz, 16-bit PCM as fallback
      const { audioBufferToWavBlob } = await import('./wav');
      const wavBlob = audioBufferToWavBlob(audioBuffer, { sampleRate: 44100 });
      
      // Validate the generated WAV blob
      if (wavBlob.size < 100) {
        throw new Error('Generated WAV blob is too small, likely corrupted');
      }
      
      const wavUrl = URL.createObjectURL(wavBlob);
      
      // Add WAV as a fallback source
      sources.push({
        url: wavUrl,
        type: 'audio/wav'
      });

      console.log('WAV fallback source created successfully:', {
        originalSize: file.size,
        originalType: file.type,
        wavSize: wavBlob.size,
        wavUrl: wavUrl.substring(0, 50) + '...',
        totalSources: sources.length
      });

      return { file, url: originalUrl, converted: true, sources };
    } catch (err) {
      // Enhanced error logging for codec issues
      const error = err as Error;
      console.warn('WAV fallback creation failed:', {
        error: error.message,
        fileType: file.type,
        fileName: file.name,
        fileSize: file.size
      });
      
      // For m4a and other problematic formats, this is expected
      if (typeLower.includes('m4a') || typeLower.includes('audio/x-m4a') || typeLower.includes('audio/mp4')) {
        console.log('M4A format detected - codec limitations in Web Audio API are common, relying on browser native playback');
      }
      
      return { file, url: originalUrl, converted: false, sources };
    }
  } else {
    console.log('Skipping WAV conversion for MP3/MPEG files - using original file only');
    return { file, url: originalUrl, converted: false, sources };
  }
}
