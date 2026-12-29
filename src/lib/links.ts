/**
 * Where to hear the record: one link per streaming service.
 *
 * They are typed by hand into the set and end up as something a person in the
 * band clicks, so only the services' own addresses count, https only. The
 * band's site holds published links to the same list.
 */
export interface SongLinks {
  spotify?: string;
  appleMusic?: string;
}

export const LINK_SERVICES: { key: keyof SongLinks; name: string; hosts: string[] }[] = [
  { key: 'spotify', name: 'Spotify', hosts: ['open.spotify.com', 'spotify.link'] },
  { key: 'appleMusic', name: 'Apple Music', hosts: ['music.apple.com', 'geo.music.apple.com'] },
];

/** The service a web address belongs to, or null when it is neither's. */
export function serviceOf(address: string): keyof SongLinks | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  return LINK_SERVICES.find((s) => s.hosts.includes(url.hostname.toLowerCase()))?.key ?? null;
}

/** The links worth keeping out of whatever a file says, or undefined when there are none. */
export function songLinksOf(raw: unknown): SongLinks | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: SongLinks = {};
  for (const { key } of LINK_SERVICES) {
    const address = (raw as Record<string, unknown>)[key];
    if (typeof address === 'string' && serviceOf(address) === key) out[key] = address;
  }
  return Object.keys(out).length ? out : undefined;
}
