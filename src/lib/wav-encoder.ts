/**
 * Encodes a Float32Array of mono PCM samples as a raw uncompressed WAV file.
 * Zero-compression: samples are converted 1:1 to 16-bit signed integers.
 */
export function encodeWav(samples: Float32Array, sampleRate: number = 48000): ArrayBuffer {
  const NUM_CHANNELS = 1
  const BITS_PER_SAMPLE = 16
  const byteRate = (sampleRate * NUM_CHANNELS * BITS_PER_SAMPLE) / 8
  const blockAlign = (NUM_CHANNELS * BITS_PER_SAMPLE) / 8
  const dataSize = samples.length * 2 // 16-bit = 2 bytes per sample

  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  writeAscii(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeAscii(view, 8, 'WAVE')

  writeAscii(view, 12, 'fmt ')
  view.setUint32(16, 16, true)              // fmt chunk size
  view.setUint16(20, 1, true)               // PCM = 1
  view.setUint16(22, NUM_CHANNELS, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, byteRate, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, BITS_PER_SAMPLE, true)

  writeAscii(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  let offset = 44
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true)
    offset += 2
  }

  return buffer
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i))
  }
}
