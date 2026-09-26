import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CacheInvalidationService } from '../common/cache-invalidation.service';
import { ContactMapDto } from './contact-map.dto';

export interface ContactMap {
  enabled: boolean;
  location: string;
  /** Always a https://www.google.com/maps/embed… URL, or null to build one from `location`. */
  embedUrl: string | null;
  zoom: number;
}

const CONTACT_MAP = 'contact-map';

/**
 * Accept only Google Maps embed URLs — pasted on their own or inside the <iframe>
 * snippet Google gives you — so the contact page can never frame another site.
 */
export function parseGoogleEmbed(raw?: string): string | null {
  if (!raw?.trim()) return null;
  const src = raw.match(/src\s*=\s*["']([^"']+)["']/i)?.[1] ?? raw.trim();
  let url: URL;
  try {
    url = new URL(src.replace(/&amp;/g, '&'));
  } catch {
    throw new BadRequestException('That is not a Google Maps embed link.');
  }
  const google = url.protocol === 'https:' && /^(www\.)?google\.[a-z.]+$/.test(url.hostname);
  if (!google || !url.pathname.startsWith('/maps/embed')) {
    throw new BadRequestException(
      'Paste the link from Google Maps → Share → Embed a map (it starts with https://www.google.com/maps/embed).',
    );
  }
  return url.toString();
}

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cacheInvalidation: CacheInvalidationService,
  ) {}

  async contactMap(): Promise<ContactMap | null> {
    const row = await this.prisma.siteSetting.findUnique({ where: { key: CONTACT_MAP } });
    return (row?.value as unknown as ContactMap) ?? null;
  }

  async saveContactMap(dto: ContactMapDto): Promise<ContactMap> {
    const embedUrl = parseGoogleEmbed(dto.embed);
    if (dto.enabled && !dto.location && !embedUrl) {
      throw new BadRequestException('Add a location or an embed link to show the map.');
    }
    const value: ContactMap = { enabled: dto.enabled, location: dto.location, embedUrl, zoom: dto.zoom ?? 15 };
    await this.prisma.siteSetting.upsert({
      where: { key: CONTACT_MAP },
      create: { key: CONTACT_MAP, value: value as unknown as Prisma.InputJsonValue },
      update: { value: value as unknown as Prisma.InputJsonValue },
    });
    await this.cacheInvalidation.invalidateSettings(['/contact']);
    return value;
  }
}
