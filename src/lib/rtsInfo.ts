import { LINK_SERVICES, serviceOf, type SongLinks } from './links.ts';
import type { SongFacts } from './songSheet.ts';

/**
 * The `RTS SONG INFO` track: everything about a song, where everybody looks.
 *
 * A MIDI track of that name, one clip per song, the clip's name saying what
 * the song's line in setlistinfo.csv says, but for its number in the running
 * order, which moves from show to show while the clip stays put:
 *
 *     Mean / Ours: Eb · 82 BPM · 4/4 time · 3:58 / In setlist /
 *     Original: E · 164 BPM / Notes: banjo starts / Spotify: https://…
 *
 * Half of that the set knows already: the title, what the band plays, the
 * length, the changes. It is there to be read and is never read
 * back, or a clip nobody rewrote would argue with the set it sits in. The
 * other half the set cannot know, and the clip is where it is kept: the
 * record's key and tempo, notes to the band, and where to hear the record.
 *
 * Longhand is read too — `Original key: G / Original BPM: 104`, a bare link —
 * since that is how a person types it.
 */
export const RTS_INFO_TRACK = 'RTS SONG INFO';

/** Whether a track is that one, with or without the ADD THIS a copy gives it. */
export function isRtsInfoTrack(name: string | undefined): boolean {
  return /^(?:ADD THIS\s+)?RTS\s+SONG\s+INFO\b/i.test((name ?? '').trim());
}

export interface RtsInfo {
  /** The record's key, as `F#m`. */
  recordKey?: string;
  /** The record's tempo. */
  recordBpm?: number;
  links?: SongLinks;
  /** Everything else the clip says, a line each. */
  notes: string[];
}

/**
 * One part of a clip's name that is about the record and nothing else. All of
 * it has to fit: "Original ending, not the radio edit" is a note.
 */
const RECORD = new RegExp(
  '^(?:original|og)\\b[\\s:=]*'
    + '(?:key\\b[\\s:=]*)?'
    + '(?:([A-G])([#b♯♭]?)\\s*(minor|min|m|major|maj)?(?![A-Za-z#♯♭]))?'
    + '[\\s·,;|&+-]*(?:(?:original|og)\\s+)?(?:(?:bpm|tempo)\\b[\\s:=]*)?'
    + '(\\d{2,3}(?:\\.\\d+)?)?\\s*(?:bpm)?$',
  'i',
);

/*
 * The parts only the set decides, in the words `rtsInfoText` puts them in.
 * Again all of it has to fit: "Changes: Jay to acoustic" is a note.
 */
const OURS = /^Ours: (?:.+ · )?[\d.]+ BPM · \d+\/\d+ time(?: · [\d:]+)?$/;
const CHANGE = String.raw`(?:[\d.]+ BPM from bar [\d.]+|\d+\/\d+ (?:from|in) bars? [\d.,–\s]+(?:on)?)`;
const CHANGES = new RegExp(`^Changes: ${CHANGE}(?:; ${CHANGE})*$`);
const IN_SETLIST = /^(?:Not in|In) setlist$/;
/** A place to type a link that nobody has typed over yet. */
const NO_LINK = /^(?:Spotify|Apple Music):\s*(?:link)?$/i;

/** A slash with room around it parts the lines; "6/8" and "w/ capo" are words. */
const partsOf = (text: string) => text.split(/\s+\/(?=\s)|[\r\n]+/).map((p) => p.trim()).filter(Boolean);

/** Notes as the separate things a clip can say. */
export function noteParts(notes: string): string[] {
  return partsOf(notes).map((p) => p.replace(/^notes?\s*:\s*/i, '')).filter(Boolean);
}

/** What one clip on the track says. `title` is the song's, which a clip may open with. */
export function rtsInfoIn(text: string, title = ''): RtsInfo {
  const out: RtsInfo = { notes: [] };
  const parts = partsOf(text);
  // The title, which sits ahead of "Ours:" or opens a clip typed by hand. A
  // clip outlives its song's being renamed, so what sits there is a title
  // whatever it says. A number typed in front of it is no matter.
  const heading = partsOf(title.toLowerCase());
  const ours = parts.findIndex((p) => OURS.test(p));
  const at = ours < 0 ? 0 : ours - heading.length;
  const named = heading.length > 0 && heading.every((h, i) => {
    const part = parts[at + i]?.toLowerCase();
    return part === h || (i === 0 && part?.replace(/^\d+\.\s+/, '') === h);
  });
  if (named) parts.splice(at, heading.length);
  else if (ours > 0) parts.splice(ours - 1, 1);
  for (const part of parts) {
    if (OURS.test(part) || CHANGES.test(part) || IN_SETLIST.test(part) || NO_LINK.test(part)) continue;
    const address = part.replace(/^(?:Spotify|Apple Music)\s*:\s*/i, '');
    const service = serviceOf(address);
    if (service) {
      out.links = { [service]: address, ...out.links };
      continue;
    }
    const m = RECORD.exec(part);
    if (!m) {
      for (const note of noteParts(part)) if (!out.notes.includes(note)) out.notes.push(note);
      continue;
    }
    if (m[1]) {
      const accidental = m[2] === '♯' ? '#' : m[2] === '♭' ? 'b' : m[2].toLowerCase();
      out.recordKey ??= `${m[1].toUpperCase()}${accidental}${/^m(?:in(?:or)?)?$/i.test(m[3] ?? '') ? 'm' : ''}`;
    }
    if (m[4]) out.recordBpm ??= Number(m[4]);
  }
  return out;
}

/** What a song's clips say together: the first to name a fact has it, and every note is kept. */
export function rtsInfoFrom(texts: string[], title = ''): RtsInfo {
  const out: RtsInfo = { notes: [] };
  for (const text of texts) {
    const said = rtsInfoIn(text, title);
    out.recordKey ??= said.recordKey;
    out.recordBpm ??= said.recordBpm;
    if (said.links) out.links = { ...said.links, ...out.links };
    for (const note of said.notes) if (!out.notes.includes(note)) out.notes.push(note);
  }
  return out;
}

/**
 * The clip's name for a song: its line of the sheet without the number, the
 * long links last.
 *
 * What the band plays is "Ours", not "Key": a Studio from before this track
 * takes `key: Eb` on any MIDI track for a key change. A fact nobody has given yet
 * leaves a blank to type over, which reads back as nothing.
 */
export function rtsInfoText(facts: Partial<SongFacts>): string {
  const ours = [facts.key, facts.tempo && `${facts.tempo} BPM`, facts.meter, facts.length].filter(Boolean);
  const record = [facts.recordKey, facts.recordBpm && `${facts.recordBpm} BPM`].filter(Boolean);
  const notes = noteParts(facts.notes ?? '');
  return [
    facts.title,
    ours.length && `Ours: ${ours.join(' · ')}`,
    facts.changes && `Changes: ${facts.changes}`,
    facts.inSetlist === undefined ? '' : facts.inSetlist ? 'In setlist' : 'Not in setlist',
    `Original: ${record.length ? record.join(' · ') : 'key · BPM'}`,
    notes.length && `Notes: ${notes.join(' / ')}`,
    ...LINK_SERVICES.map(({ key, name }) => `${name}: ${facts.links?.[key] ?? 'link'}`),
  ].filter(Boolean).join(' / ');
}
