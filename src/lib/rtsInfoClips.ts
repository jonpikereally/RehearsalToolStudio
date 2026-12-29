import type { AlsProject } from './alsParser.ts';
import type { ChordClip } from './chordTrack.ts';
import { onSetBars, songBars } from './infoTrack.ts';
import { rtsInfoText } from './rtsInfo.ts';
import { songFacts } from './songSheet.ts';
import { songInfoFor } from './updatePrepared.ts';

/**
 * The clips of an `RTS SONG INFO` track: one per song, the song's length,
 * named with the facts its line in setlistinfo.csv would have.
 *
 * They go through the same entry a prepare would write, so the clip and the
 * sheet cannot put a fact two ways. `running` is the running order by title,
 * where the set has one apart from its arrangement; a song it leaves out is
 * off the setlist.
 */
export function rtsInfoClipsFor(project: AlsProject, titles: string[], alsPath: string, running?: string[] | null): ChordClip[] {
  const wanted = new Set(titles);
  const inShow = running ? new Set(running) : null;
  const seen = new Set<string>();
  const clips: ChordClip[] = [];
  for (const song of project.songs) {
    if (!wanted.has(song.title) || seen.has(song.title)) continue;
    seen.add(song.title);
    const entry = songInfoFor(song, project, alsPath, { folder: song.title, firstBarOffsetSec: 0 });
    clips.push({
      bar: song.startBar,
      text: rtsInfoText(songFacts(inShow && !inShow.has(song.title) ? { ...entry, offSetlist: true } : entry)),
      bars: onSetBars(song, 1, Math.max(1, Math.ceil(songBars(song) - 1e-6)), project),
    });
  }
  return clips;
}
