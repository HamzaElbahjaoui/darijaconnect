import { encodeWav } from './audio';

describe('encodeWav', () => {
  it('produit un en-tête WAV suivi des échantillons 16 bits', () => {
    const wav = encodeWav(new Float32Array([0, 1, -1]));
    expect(String.fromCharCode(...wav.subarray(0, 4))).toBe('RIFF');
    expect(wav.length).toBe(44 + 6);
    expect(new DataView(wav.buffer).getInt16(46, true)).toBe(32767);
  });
});
