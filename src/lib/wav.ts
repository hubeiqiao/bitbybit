// Simple WAV encoder for AudioBuffer -> 16-bit PCM WAV Blob
export function audioBufferToWavBlob(buffer: AudioBuffer, options?: { sampleRate?: number; float?: boolean }) {
  const numChannels = Math.min(buffer.numberOfChannels, 2); // Limit to stereo max
  const targetSampleRate = options?.sampleRate || Math.min(44100, buffer.sampleRate);
  const frames = buffer.length;
  
  // For now, we'll use the original buffer directly
  // TODO: Implement proper resampling if needed
  if (buffer.sampleRate !== targetSampleRate) {
    console.log(`Note: Input sample rate ${buffer.sampleRate}Hz differs from target ${targetSampleRate}Hz - using original rate`);
  }
  
  const resultBuffer = new Float32Array(frames * numChannels);

  // Properly interleave channels: L0, R0, L1, R1, ...
  for (let i = 0; i < frames; i++) {
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      resultBuffer[i * numChannels + channel] = channelData[i];
    }
  }

  // Convert float to 16-bit PCM
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataLength = resultBuffer.length * bytesPerSample;
  const bufferLength = 44 + dataLength;
  const arrayBuffer = new ArrayBuffer(bufferLength);
  const view = new DataView(arrayBuffer);

  console.log('Creating WAV file:', {
    targetSampleRate,
    numChannels,
    frames,
    dataLength,
    totalLength: bufferLength
  });

  // Helper to write strings
  function writeString(view: DataView, offset: number, str: string) {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  }

  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, bufferLength - 8, true); // File size minus RIFF header
  writeString(view, 8, 'WAVE');

  // fmt chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // format = 1 (PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, targetSampleRate, true);
  view.setUint32(28, targetSampleRate * blockAlign, true); // byte rate
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 8 * bytesPerSample, true); // bits per sample

  // data chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataLength, true);

  // Write PCM samples
  let idx = 44;
  for (let i = 0; i < resultBuffer.length; i++, idx += 2) {
    const s = Math.max(-1, Math.min(1, resultBuffer[i]));
    view.setInt16(idx, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([view], { type: 'audio/wav' });
}
