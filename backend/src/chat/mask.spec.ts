import { maskSensitive } from './mask.js';

describe('maskSensitive', () => {
  it.each(['رقم ديالي AB123456 شنو ندير', 'ma CIN est a 12345', 'CIN: BK-987654.'])('masque la CIN dans « %s »', (input) => {
    const result = maskSensitive(input);
    expect(result.masked).toBe(true);
    expect(result.text).not.toMatch(/\d{5}/);
  });

  it('masque un numéro de téléphone', () => {
    expect(maskSensitive('appelez-moi au 06 12 34 56 78').text).toContain('[numéro masqué]');
  });

  it('ne touche pas une question ordinaire', () => {
    const input = 'Comment renouveler ma carte en 2026 ?';
    expect(maskSensitive(input)).toEqual({ text: input, masked: false });
  });
});
