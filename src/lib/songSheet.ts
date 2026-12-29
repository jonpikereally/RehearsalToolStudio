import { formatTime } from './bars.ts';
import type { PreparedManifest, PreparedSongInfo } from './preparedSet.ts';

/**
 * A prepared set as a list a person can open.
 *
 * Everything the band asks about a song — what key, how fast, anything to
 * watch for — is in set.json, which nobody in the band is going to read. So
 * the same facts are laid out as one line per song in a CSV beside it, which
 * any spreadsheet opens.
 *
 * It is written from the manifest and never read back: the set in Live is
 * where a key or a note is changed, and the next publish writes the sheet
 * again to match.
 */

export const SONG_SHEET_NAME = 'setlistinfo.csv';

const HEADER = ['Order', 'Song', 'Key', 'Tempo (BPM)', 'Time Signature', 'Length', 'Changes', 'In Setlist', 'Notes'];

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
 * A meter is written "4/4 time" because a bare 4/4 is a date to a
 * spreadsheet, and opens as the 4th of April. The mark at the very front is
 * what tells Excel the file is UTF-8.
 */
export function songSheet(manifest: Pick<PreparedManifest, 'songs'>): string {
  let order = 0;
  const rows = manifest.songs.map((song) => [
    song.offSetlist ? '' : ++order,
    song.title ?? song.folder,
    song.originalKey,
    song.tempo,
    song.timeSignature && `${song.timeSignature} time`,
    song.durationSec === undefined ? '' : formatTime(Math.round(song.durationSec)),
    changesOf(song),
    song.offSetlist ? 'No' : 'Yes',
    song.notes,
  ]);
  return `\uFEFF${[HEADER, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
}
