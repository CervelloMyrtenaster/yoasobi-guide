import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {songSchema,releaseSchema,historySchema} from '../src/schemas/content';
import {parseLyricsDocument,songIdForLyrics} from '../src/lib/lyrics';
const json=(p:string)=>JSON.parse(readFileSync(p,'utf8'));
test('Sakihokore connects its release, first airing, MV, learning and recording evidence',()=>{
 const raw=readFileSync('src/content/songs/sakihokore.md','utf8');
 const song=songSchema.parse(JSON.parse(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)![1]));
 const release=releaseSchema.parse(json('src/content/releases/sakihokore.json'));
 const history=json('src/content/history/verified.json').map((r:unknown)=>historySchema.parse(r));
 assert.equal(song.releaseDate,'2026-10-14');
 assert.equal(history.find((r:ReturnType<typeof historySchema.parse>)=>r.id==='history-0077')!.date,'2026-09-28');
 assert.equal(release.date,song.releaseDate);
 assert.deepEqual(release.tracks,[{songId:'sakihokore',position:1}]);
 assert.equal(song.videos[0].publishedOn,song.releaseDate);
 const learning=parseLyricsDocument(readFileSync('lyrics/039_咲き誇れ.txt','utf8'));
 assert.equal(songIdForLyrics(learning.catalogKey),'sakihokore');
 assert.ok(learning.lines.length>0);
 assert.ok(song.sources.some(s=>s.url.endsWith('/news/586978')));
 for(const id of ['history-0312'])assert.equal(history.find((r:ReturnType<typeof historySchema.parse>)=>r.id===id)!.status,'scheduled');
 assert.equal(history.find((r:ReturnType<typeof historySchema.parse>)=>r.id==='history-0078')!.date,'2026');
});

test('Tokyo Dome live release keeps the 27-track order separate from the 2024 show', () => {
  const release = releaseSchema.parse(json('src/content/releases/chogenjitsu-tokyo-dome-live.json'));
  assert.equal(release.kind, 'live-album');
  if (release.kind !== 'live-album') throw new Error('Expected a live album');
  assert.equal(release.date, '2026-11-04');
  assert.equal(release.tracklistComplete, true);
  const concert = json(`src/content/concerts/${release.concertId}.json`);
  assert.equal(concert.date, '2024-11-10');
  assert.deepEqual(release.tracks.filter(t => !t.songId).map(t => [t.position, t.title]), [[1, 'Opening'], [14, 'Band Session']]);
  assert.deepEqual(release.tracks.flatMap(t => t.songId ? [t.songId] : []), concert.setlist.map((t: {songId: string}) => t.songId));
  assert.equal(new Set(release.tracks.map(t => t.spotifyUrl)).size, 27);
  const record = json('src/content/history/verified.json').find((item: {id: string}) => item.id === release.historyId);
  assert.equal(record.status, 'released');
  assert.equal(record.date, release.date);
});
