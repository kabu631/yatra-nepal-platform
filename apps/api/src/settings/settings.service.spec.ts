import { BadRequestException } from '@nestjs/common';
import { parseGoogleEmbed, SettingsService } from './settings.service';

describe('parseGoogleEmbed', () => {
  it('accepts the iframe snippet Google gives you', () => {
    const code = '<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12&amp;x=1" width="600" height="450"></iframe>';
    expect(parseGoogleEmbed(code)).toBe('https://www.google.com/maps/embed?pb=!1m18!1m12&x=1');
  });

  it('accepts a bare embed URL and treats blank as none', () => {
    expect(parseGoogleEmbed('https://www.google.com/maps/embed?pb=abc')).toBe('https://www.google.com/maps/embed?pb=abc');
    expect(parseGoogleEmbed('  ')).toBeNull();
  });

  it('refuses anything that is not a Google Maps embed', () => {
    expect(() => parseGoogleEmbed('https://evil.example/maps/embed')).toThrow(BadRequestException);
    expect(() => parseGoogleEmbed('https://www.google.com/search?q=x')).toThrow(BadRequestException);
    expect(() => parseGoogleEmbed('http://www.google.com/maps/embed?pb=1')).toThrow(BadRequestException);
    expect(() => parseGoogleEmbed('javascript:alert(1)')).toThrow(BadRequestException);
  });
});

describe('SettingsService.saveContactMap', () => {
  const upsert = jest.fn();
  const invalidateSettings = jest.fn();
  const service = new SettingsService({ siteSetting: { upsert } } as never, { invalidateSettings } as never);

  it('saves the map and refreshes the contact page', async () => {
    const saved = await service.saveContactMap({ enabled: true, location: 'Thamel, Kathmandu' });
    expect(saved).toEqual({ enabled: true, location: 'Thamel, Kathmandu', embedUrl: null, zoom: 15 });
    expect(upsert).toHaveBeenCalled();
    expect(invalidateSettings).toHaveBeenCalledWith(['/contact']);
  });

  it('needs a location or an embed link to show a map', async () => {
    await expect(service.saveContactMap({ enabled: true, location: '' })).rejects.toThrow(BadRequestException);
  });
});
