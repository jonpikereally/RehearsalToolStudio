import { formatTime } from './bars.ts';
import { LINK_SERVICES, songLinksOf, type SongLinks } from './links.ts';
import type { PreparedManifest, PreparedSongInfo } from './preparedSet.ts';

/**
 * A prepared set as a list a person can open.
 *
 * Everything the band asks about a song — what key, how fast, anything to
 * watch for — is in set.json, which nobody in the band is going to read. So
 * the same facts are laid out as one line per song in a CSV beside it, which
 * any spreadsheet opens.
 *
 * It is written from the manifest and never read back, by Studio or by the
 * band's site, which offers it as a download and reads set.json for itself.
 * So nothing may be in the sheet that is not in the manifest. The set in Live
 * is where a key or a note is changed, and the next publish writes the sheet
 * again to match.
 */

export const SONG_SHEET_NAME = 'setlistinfo.csv';

const HEADER = ['Order', 'Song', 'Key', 'Original Key', 'Tempo (BPM)', 'Original BPM', 'Time Signature', 'Length', 'Changes', 'In Setlist', 'Notes', ...LINK_SERVICES.map((s) => s.name)];

const round = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;

/** "13" or "33–36": a stretch of bars, `until` being the bar after it. */
function stretch(from: number, until: number | undefined): string {
  if (until === undefined) return `${round(from, 2)} on`;
  const last = round(until - 1, 2);
  return last > from ? `${round(from, 2)}–${last}` : `${round(from, 2)}`;
}

/**
 * What moves inside the song: each new tempo at its bar, and the bars that
 * are not in the song's own meter. The way back to that meter goes unsaid —
 * a song with a bar of 6/4 in every phrase would otherwise be twice as long
 * to read and no clearer.
 */
function changesOf(song: PreparedSongInfo): string {
  const said: string[] = [];
  let bpm = song.tempo;
  for (const point of song.tempoMap ?? []) {
    const next = round(point.bpm, 1);
    if (next !== bpm && point.bar > 1) said.push(`${next} BPM from bar ${round(point.bar, 2)}`);
    bpm = next;
  }
  const byMeter = new Map<string, string[]>();
  const meters = song.signatureMap ?? [];
  for (const [i, point] of meters.entries()) {
    if (point.timeSignature === song.timeSignature) continue;
    const bars = byMeter.get(point.timeSignature) ?? [];
    bars.push(stretch(point.bar, meters[i + 1]?.bar));
    byMeter.set(point.timeSignature, bars);
  }
  for (const [meter, bars] of byMeter) {
    const where = bars.join(', ');
    said.push(where.endsWith(' on') && bars.length === 1 ? `${meter} from bar ${where.slice(0, -3)}` : `${meter} in bar${/[–,]/.test(where) ? 's' : ''} ${where}`);
  }
  return said.join('; ');
}

/** One song's line, before it is laid out: as cells here, as a clip's name in rtsInfo.ts. */
export interface SongFacts {
  /** Its place in the running order; a song off the setlist has none. */
  order?: number;
  title: string;
  /** What the band plays it in, and at. */
  key?: string;
  tempo?: number;
  /** The record's. */
  recordKey?: string;
  recordBpm?: number;
  /**
   * "4/4 time": a bare 4/4 is a date to a spreadsheet, and opens as the 4th
   * of April.
   */
  meter?: string;
  length?: string;
  changes: string;
  inSetlist: boolean;
  notes: string;
  links?: SongLinks;
}

export function songFacts(song: PreparedSongInfo, order?: number): SongFacts {
  return {
    order: song.offSetlist ? undefined : order,
    title: song.title ?? song.folder,
    key: song.originalKey,
    tempo: song.tempo,
    recordKey: song.recordKey,
    recordBpm: song.recordBpm,
    meter: song.timeSignature && `${song.timeSignature} time`,
    length: song.durationSec === undefined ? undefined : formatTime(Math.round(song.durationSec)),
    changes: changesOf(song),
    inSetlist: !song.offSetlist,
    notes: song.notes ?? '',
    links: songLinksOf(song.links),
  };
}

/**
 * One cell. Notes are typed by hand, so line breaks are flattened to keep a
 * song on one line, and one that opens with a dash or an equals sign gets a
 * space in front: a spreadsheet would take it for a formula.
 */
function cell(value: string | number | undefined): string {
  if (typeof value === 'number') return String(value);
  const flat = (value ?? '').trim().replace(/\s*[\r\n]+\s*/g, ' / ');
  const text = /^[=+\-@]/.test(flat) ? ` ${flat}` : flat;
  return /[",]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * The set's songs as CSV, in the order they are played. Songs left off the
 * setlist are listed too, since their folders are there, but carry no number.
 *
 * The mark at the very front is what tells Excel the file is UTF-8.
 */
export function songSheet(manifest: Pick<PreparedManifest, 'songs'>): string {
  let order = 0;
  const rows = manifest.songs.map((song) => {
    const f = songFacts(song, song.offSetlist ? 0 : ++order);
    return [
      f.order, f.title, f.key, f.recordKey, f.tempo, f.recordBpm, f.meter, f.length, f.changes,
      f.inSetlist ? 'Yes' : 'No', f.notes, ...LINK_SERVICES.map((s) => f.links?.[s.key]),
    ];
  });
  return `\uFEFF${[HEADER, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}
