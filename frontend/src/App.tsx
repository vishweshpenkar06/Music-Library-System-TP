import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Cast,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Heart,
  Home,
  Library,
  ListMusic,
  Menu,
  Music2,
  Play,
  Plus,
  Search,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import { MusicPlayer, type Track } from '@/components/ui/music-player-widget';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ types */

interface Song {
  id: number;
  title: string;
  artist: string;
  album: string;
  durationSeconds: number;
  audioUrl: string | null;
  youtubeId: string | null;
  coverUrl: string | null;
  favorite: boolean;
}

interface Playlist {
  id: number;
  name: string;
  songs: Song[] | null;
  totalDurationSeconds: number;
}

type View =
  | { kind: 'home' }
  | { kind: 'explore' }
  | { kind: 'library' }
  | { kind: 'liked' }
  | { kind: 'playlist'; id: number };

const MOODS: { id: string; label: string; artists?: string[] }[] = [
  { id: 'all', label: 'All' },
  { id: 'liked', label: '♥ Liked' },
  { id: 'rock', label: 'Rock legends', artists: ['Queen', 'Eagles'] },
  { id: 'pop', label: 'Pop icons', artists: ['Michael Jackson', 'The Weeknd', 'Taylor Swift', 'Ed Sheeran'] },
  { id: 'electro', label: 'Electronic', artists: ['Daft Punk', 'The Weeknd'] },
];

const FALLBACK_AUDIO = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

/* --------------------------------------------------------------- helpers */

function fmt(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function thumb(song: Song | null | undefined): string {
  if (song?.coverUrl) return song.coverUrl;
  return song?.youtubeId ? `https://img.youtube.com/vi/${song.youtubeId}/mqdefault.jpg` : '';
}

/** Stream through the same-origin Spring proxy so the widget's Web Audio
 *  analyser is allowed to read the frequency data (no CORS taint). */
function proxiedSrc(song: Song): string {
  const url = song.audioUrl || FALLBACK_AUDIO;
  return `/api/audio?url=${encodeURIComponent(url)}`;
}

function extractYoutubeId(input: string): string {
  const m = input.trim().match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? m[1] : input.trim();
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) throw new Error(`${init?.method ?? 'GET'} ${path} -> ${res.status}`);
  return (await res.json()) as T;
}

/* ------------------------------------------------------------------ App */

export default function App() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [view, setView] = useState<View>({ kind: 'home' });
  const [query, setQuery] = useState(() => localStorage.getItem('aura_search') ?? '');
  const [mood, setMood] = useState<string>('all');
  const [favOnly, setFavOnly] = useState(false);
  const [sortBy, setSortBy] = useState('default');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newPlOpen, setNewPlOpen] = useState(false);
  const [newPlName, setNewPlName] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [recentIds, setRecentIds] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem('aura_recent') ?? '[]') as number[]; } catch { return []; }
  });
  const [lyrics, setLyrics] = useState<string | null>(null);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [nowSong, setNowSong] = useState<Song | null>(null);

  const playerWrapRef = useRef<HTMLDivElement>(null);
  const [playerTracks, setPlayerTracks] = useState<Track[]>([]);
  const [queueKey, setQueueKey] = useState(0);
  const autoplayRef = useRef(false);

  const toastTimer = useRef<number | undefined>(undefined);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  /* ---------------- data loading ---------------- */

  const loadAll = useCallback(async () => {
    try {
      const [songList, playlistList] = await Promise.all([
        api<Song[]>('/api/songs'),
        api<Playlist[]>('/api/playlists'),
      ]);
      setSongs(songList);
      // The list endpoint returns names only; fetch details so cards can
      // render 2x2 artwork collages from each playlist's first songs.
      const detailed = await Promise.all(
        playlistList.map(async (p) => {
          try { return await api<Playlist>(`/api/playlists/${p.id}`); }
          catch { return p; }
        }),
      );
      setPlaylists(detailed);
    } catch {
      showToast('Could not load library — is the server running?');
    }
  }, [showToast]);

  useEffect(() => { void loadAll(); }, [loadAll]);

  /* ---------------- track mapping (stable objects) ---------------- */

  const trackBySongId = useMemo(() => {
    const m = new Map<number, Track>();
    songs.forEach((s) => m.set(s.id, {
      title: s.title,
      artist: s.artist,
      cover: thumb(s),
      src: proxiedSrc(s),
    }));
    return m;
  }, [songs]);

  const initialTracks = useMemo(
    () => songs.slice(0, 12).map((s) => trackBySongId.get(s.id)!).filter(Boolean),
    [songs, trackBySongId],
  );

  useEffect(() => {
    if (playerTracks.length === 0 && initialTracks.length > 0) {
      setPlayerTracks(initialTracks);
    }
  }, [initialTracks, playerTracks.length]);

  /** Play a list starting at idx: rotate so the clicked song is first
   *  (the widget always starts from tracks[0]), remount, then autoplay. */
  const playFrom = useCallback((list: Song[], idx: number) => {
    if (!list.length) { showToast('Nothing to play here.'); return; }
    const rotated = [...list.slice(idx), ...list.slice(0, idx)];
    const tracks = rotated.map((s) => trackBySongId.get(s.id)).filter((t): t is Track => Boolean(t));
    if (!tracks.length) return;
    autoplayRef.current = true;
    setPlayerTracks(tracks);
    setQueueKey((k) => k + 1);
    setLyrics(null);
    setLyricsOpen(false);
    if (window.innerWidth < 1280) {
      requestAnimationFrame(() =>
        document.getElementById('player-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      );
    }
  }, [trackBySongId, showToast]);

  useEffect(() => {
    if (!autoplayRef.current) return;
    autoplayRef.current = false;
    const t = window.setTimeout(() => {
      const audio = playerWrapRef.current?.querySelector<HTMLAudioElement>('audio');
      audio?.play().catch(() => { /* browser may require a fresh gesture */ });
    }, 120);
    return () => window.clearTimeout(t);
  }, [playerTracks, queueKey]);

  /* Poll the widget's <audio> so the shell knows what's actually playing
     (like button / lyrics / recent), even after widget-internal next/prev. */
  useEffect(() => {
    const iv = window.setInterval(() => {
      const audio = playerWrapRef.current?.querySelector<HTMLAudioElement>('audio');
      if (!audio?.currentSrc) return;
      const match = songs.find((s) => audio.currentSrc.includes(encodeURIComponent(s.audioUrl || '')) && s.audioUrl);
      if (match && match.id !== nowSong?.id) {
        setNowSong(match);
        setRecentIds((prev) => {
          const next = [match.id, ...prev.filter((x) => x !== match.id)].slice(0, 8);
          localStorage.setItem('aura_recent', JSON.stringify(next));
          return next;
        });
      }
    }, 900);
    return () => window.clearInterval(iv);
  }, [songs, nowSong?.id]);

  /* ---------------- filtering ---------------- */

  const visibleSongs = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = songs.slice();
    if (q) list = list.filter((s) => `${s.title} ${s.artist} ${s.album}`.toLowerCase().includes(q));
    if (favOnly) list = list.filter((s) => s.favorite);
    const m = MOODS.find((x) => x.id === mood);
    if (m && m.id !== 'all') {
      list = m.id === 'liked'
        ? list.filter((s) => s.favorite)
        : list.filter((s) => m.artists?.includes(s.artist));
    }
    switch (sortBy) {
      case 'title': list.sort((a, b) => a.title.localeCompare(b.title)); break;
      case 'artist': list.sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title)); break;
      case 'album': list.sort((a, b) => a.album.localeCompare(b.album) || a.title.localeCompare(b.title)); break;
      case 'shortest': list.sort((a, b) => a.durationSeconds - b.durationSeconds); break;
      case 'longest': list.sort((a, b) => b.durationSeconds - a.durationSeconds); break;
    }
    return list;
  }, [songs, query, favOnly, mood, sortBy]);

  const likedSongs = useMemo(() => songs.filter((s) => s.favorite), [songs]);
  const recentSongs = useMemo(
    () => recentIds.map((id) => songs.find((s) => s.id === id)).filter((s): s is Song => Boolean(s)),
    [recentIds, songs],
  );

  /* ---------------- actions ---------------- */

  const toggleFavorite = useCallback(async (song: Song) => {
    setSongs((prev) => prev.map((s) => (s.id === song.id ? { ...s, favorite: !s.favorite } : s)));
    try {
      await api(`/api/songs/${song.id}/favorite`, { method: 'PUT' });
    } catch {
      setSongs((prev) => prev.map((s) => (s.id === song.id ? { ...s, favorite: song.favorite } : s)));
      showToast('Could not update favorite.');
    }
  }, [showToast]);

  const deleteSong = useCallback(async (song: Song) => {
    if (!confirm(`Delete "${song.title}" from the library?`)) return;
    await api(`/api/songs/${song.id}`, { method: 'DELETE' }).catch(() => null);
    await loadAll();
    showToast('Track deleted.');
  }, [loadAll, showToast]);

  const createPlaylist = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    const name = newPlName.trim();
    if (!name) { showToast('Please enter a playlist name.'); return; }
    await api('/api/playlists', { method: 'POST', body: JSON.stringify({ name }) }).catch(() => null);
    setNewPlName('');
    setNewPlOpen(false);
    await loadAll();
    showToast(`Playlist "${name}" created!`);
  }, [newPlName, loadAll, showToast]);

  const deletePlaylist = useCallback(async (id: number) => {
    if (!confirm('Delete this playlist? Songs stay in the library.')) return;
    await api(`/api/playlists/${id}`, { method: 'DELETE' }).catch(() => null);
    setView({ kind: 'home' });
    await loadAll();
    showToast('Playlist deleted.');
  }, [loadAll, showToast]);

  const go = (v: View) => { setView(v); setSidebarOpen(false); window.scrollTo({ top: 0 }); };

  const toggleLyrics = useCallback(async () => {
    if (lyricsOpen) { setLyricsOpen(false); return; }
    setLyricsOpen(true);
    const song = nowSong;
    if (!song) { setLyrics('Play a track first — lyrics will load here.'); return; }
    setLyrics('Loading lyrics…');
    try {
      const r = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(song.artist)}/${encodeURIComponent(song.title)}`);
      if (!r.ok) throw new Error('nf');
      const data = (await r.json()) as { lyrics?: string };
      setLyrics((data.lyrics || '').trim() || 'No lyrics found for this track.');
    } catch {
      setLyrics(song.youtubeId
        ? `Lyrics not available for this track yet.\nhttps://www.youtube.com/watch?v=${song.youtubeId}`
        : 'Lyrics not available for this track yet.');
    }
  }, [lyricsOpen, nowSong]);

  /* ---------------- shared bits ---------------- */

  const navItem = (active: boolean, onClick: () => void, icon: React.ReactNode, label: string) => (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-5 rounded-[10px] px-3 py-2.5 text-[0.95rem] text-left transition-colors hover:bg-white/10',
        active && 'bg-neutral-800 font-semibold',
      )}
    >
      {icon}
      {label}
    </button>
  );

  const collage = (list: Song[]) => (
    <div className="grid h-full w-full grid-cols-2 grid-rows-2">
      {[0, 1, 2, 3].map((i) => {
        const s = list[i];
        return s && thumb(s) ? (
          <img key={i} src={thumb(s)} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div key={i} className="flex items-center justify-center bg-neutral-800 text-3xl text-white/30">🎵</div>
        );
      })}
    </div>
  );

  const songRow = (song: Song, list: Song[], idx: number) => (
    <div
      key={song.id}
      onClick={() => playFrom(list, idx)}
      className={cn(
        'group flex cursor-pointer items-center gap-3.5 rounded-[10px] px-2.5 py-2 transition-colors hover:bg-white/10',
        nowSong?.id === song.id && 'bg-gradient-to-r from-red-500/20 to-transparent',
      )}
      title={`Play ${song.title}`}
    >
      <div className="relative flex-none">
        {thumb(song) && <img src={thumb(song)} alt="" loading="lazy" className="h-[52px] w-[52px] rounded-lg object-cover" />}
        <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="h-5 w-5 fill-white" />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.95rem] font-medium">{song.title}</p>
        <p className="mt-0.5 truncate text-[0.82rem] text-neutral-400">
          {song.artist} • {song.album} • {fmt(song.durationSeconds)}
        </p>
      </div>
      <button
        className={cn('rounded-full p-2 text-neutral-400 transition hover:bg-white/15 hover:text-white', song.favorite && 'text-amber-400 opacity-100')}
        onClick={(e) => { e.stopPropagation(); void toggleFavorite(song); }}
        title={song.favorite ? 'Unlike' : 'Like'}
        aria-label={`Like ${song.title}`}
      >
        <Heart className={cn('h-5 w-5', song.favorite && 'fill-amber-400')} />
      </button>
    </div>
  );

  const currentPlaylist = view.kind === 'playlist' ? playlists.find((p) => p.id === view.id) : undefined;

  /* ---------------- render ---------------- */

  return (
    <div className="flex min-h-screen bg-[#030303] text-neutral-100">
      {/* ---------- Sidebar ---------- */}
      <aside className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-60 flex-col gap-1 overflow-y-auto border-r border-neutral-800 bg-[#030303] px-3 pb-6 pt-4 transition-transform xl:static xl:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
      )}>
        <button onClick={() => go({ kind: 'home' })} className="flex items-center gap-2.5 px-2.5 pb-5" title="Aura Music home">
          <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-gradient-to-br from-[#ff2e4d] to-[#c8002e] shadow-[0_2px_10px_rgba(255,0,51,.45)]">
            <Play className="ml-0.5 h-3.5 w-3.5 fill-white text-white" />
          </span>
          <span className="text-xl font-bold tracking-tight">Aura <span className="font-normal">Music</span></span>
        </button>

        {navItem(view.kind === 'home', () => go({ kind: 'home' }), <Home className="h-[22px] w-[22px]" />, 'Home')}
        {navItem(view.kind === 'explore', () => go({ kind: 'explore' }), <Compass className="h-[22px] w-[22px]" />, 'Explore')}
        {navItem(view.kind === 'library', () => go({ kind: 'library' }), <Library className="h-[22px] w-[22px]" />, 'Library')}

        <hr className="mx-0.5 my-3 border-neutral-800" />
        {newPlOpen ? (
          <form onSubmit={createPlaylist} className="flex gap-2 px-1 pb-2">
            <input
              autoFocus value={newPlName} onChange={(e) => setNewPlName(e.target.value)}
              placeholder="Playlist name" aria-label="New playlist name"
              className="min-w-0 flex-1 rounded-full border border-neutral-700 bg-neutral-800 px-3.5 py-2 text-sm outline-none focus:border-red-500"
            />
            <button type="submit" className="rounded-full bg-neutral-100 px-4 py-2 text-sm font-semibold text-black hover:bg-white">Create</button>
          </form>
        ) : (
          <button onClick={() => setNewPlOpen(true)} className="mb-2 flex w-full items-center justify-center gap-2 rounded-full border border-neutral-700 bg-neutral-800 py-2.5 text-sm font-medium transition hover:bg-neutral-700">
            <Plus className="h-4 w-4" /> New playlist
          </button>
        )}

        <button onClick={() => go({ kind: 'liked' })} className={cn('rounded-lg px-3 py-2 text-left transition hover:bg-white/10', view.kind === 'liked' && 'bg-neutral-800')}>
          <span className="flex items-center gap-2 text-[0.92rem] font-medium"><Heart className="h-4 w-4 fill-rose-500 text-rose-500" /> Liked Music</span>
          <span className="mt-0.5 block text-xs text-neutral-400">Auto playlist · {likedSongs.length} songs</span>
        </button>
        {playlists.map((p) => (
          <button
            key={p.id}
            onClick={() => go({ kind: 'playlist', id: p.id })}
            className={cn('rounded-lg px-3 py-2 text-left transition hover:bg-white/10', view.kind === 'playlist' && view.id === p.id && 'bg-neutral-800')}
          >
            <span className="block truncate text-[0.92rem] font-medium">{p.name}</span>
            <span className="mt-0.5 block text-xs text-neutral-400">Playlist · Aura Music</span>
          </button>
        ))}

        <div className="mt-auto px-3 pt-6">
          <p className="text-xs leading-relaxed text-neutral-500">
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[0.68rem]">Space</kbd> play ·{' '}
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[0.68rem]">←</kbd>
            <kbd className="ml-0.5 rounded bg-white/10 px-1.5 py-0.5 text-[0.68rem]">→</kbd> skip ·{' '}
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[0.68rem]">S</kbd> shuffle ·{' '}
            <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-[0.68rem]">L</kbd> loop
          </p>
        </div>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/60 xl:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* ---------- Main column + player ---------- */}
      <div className="flex min-w-0 flex-1 flex-col xl:flex-row">
        <div className="min-w-0 flex-1">
          {/* Topbar */}
          <div className="sticky top-0 z-30 flex items-center gap-3 bg-[#030303]/95 px-4 py-3.5 backdrop-blur-md sm:px-7">
            <button className="rounded-full p-2 hover:bg-white/10 xl:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex h-[46px] max-w-[640px] flex-1 items-center gap-2.5 rounded-full border border-neutral-700 bg-neutral-800 px-[18px] transition focus-within:border-[#3ea6ff] focus-within:shadow-[inset_0_0_0_1px_#3ea6ff]">
              <Search className="h-[19px] w-[19px] flex-none text-neutral-400" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); localStorage.setItem('aura_search', e.target.value); }}
                onKeyDown={(e) => { if (e.key === 'Enter') go({ kind: 'library' }); }}
                placeholder="Search songs, albums, artists"
                aria-label="Search songs, albums, artists"
                className="min-w-0 flex-1 bg-transparent text-[0.98rem] outline-none placeholder:text-neutral-500"
              />
              {query && (
                <button onClick={() => { setQuery(''); localStorage.removeItem('aura_search'); }} aria-label="Clear search" className="text-neutral-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <button className="rounded-full p-2.5 hover:bg-white/10" title="Cast (demo)" aria-label="Cast" onClick={() => showToast('Casting is decorative in this demo.')}>
                <Cast className="h-5 w-5" />
              </button>
              <button className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-fuchsia-600 font-bold" title="Account" onClick={() => showToast('Signed in as Guest — favorites and playlists are stored locally.')}>A</button>
            </div>
          </div>

          <main className="mx-auto w-full max-w-[1100px] px-4 pb-16 sm:px-7">
            {/* ===== HOME ===== */}
            {view.kind === 'home' && (
              <>
                <div className="flex gap-2 overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {MOODS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMood(m.id)}
                      className={cn(
                        'flex-none rounded-[10px] bg-neutral-800 px-4 py-2 text-sm font-medium transition hover:bg-neutral-700',
                        mood === m.id && 'bg-neutral-100 text-black hover:bg-white',
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="mb-4 mt-6 flex items-center gap-3">
                  <h2 className="flex-1 text-[1.65rem] font-bold tracking-tight">Song mixes</h2>
                  <button onClick={() => playFrom(visibleSongs, 0)} className="flex items-center gap-2 rounded-full border border-neutral-700 px-5 py-2 text-sm font-medium hover:bg-white/10">
                    <Play className="h-4 w-4 fill-white" /> Play all
                  </button>
                </div>
                {visibleSongs.length ? (
                  <div className="grid gap-x-8 gap-y-1 md:grid-cols-2 2xl:grid-cols-3">
                    {visibleSongs.slice(0, 12).map((s, i) => songRow(s, visibleSongs, i))}
                  </div>
                ) : (
                  <p className="py-10 text-center text-neutral-400">No songs match your search / filter.<br />Try a different search or pick “All”.</p>
                )}

                <div className="mb-4 mt-10 flex items-center gap-3">
                  <h2 className="flex-1 text-[1.65rem] font-bold tracking-tight">From your library</h2>
                  <button onClick={() => go({ kind: 'library' })} className="rounded-full border border-neutral-700 px-5 py-2 text-sm font-medium hover:bg-white/10">More</button>
                  <button className="rounded-full border border-neutral-700 p-2 hover:bg-white/10" aria-label="Scroll left" onClick={() => document.getElementById('lib-cards')?.scrollBy({ left: -460, behavior: 'smooth' })}><ChevronLeft className="h-5 w-5" /></button>
                  <button className="rounded-full border border-neutral-700 p-2 hover:bg-white/10" aria-label="Scroll right" onClick={() => document.getElementById('lib-cards')?.scrollBy({ left: 460, behavior: 'smooth' })}><ChevronRight className="h-5 w-5" /></button>
                </div>
                <div id="lib-cards" className="flex gap-[18px] overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <div className="group w-[196px] flex-none cursor-pointer" onClick={() => go({ kind: 'liked' })} title="Liked songs">
                    <div className="relative h-[196px] w-[196px] overflow-hidden rounded-xl bg-gradient-to-br from-[#4a00e0] to-[#8e2de2] transition-transform group-hover:scale-[1.02]">
                      <span className="flex h-full w-full items-center justify-center text-7xl">♥</span>
                      <button className="absolute bottom-3 right-3 flex h-[46px] w-[46px] items-center justify-center rounded-full bg-neutral-100 text-black opacity-0 shadow-lg transition group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); if (likedSongs.length) playFrom(likedSongs, 0); }} aria-label="Play liked songs">
                        <Play className="ml-0.5 h-5 w-5 fill-black" />
                      </button>
                    </div>
                    <p className="mt-2.5 truncate font-semibold">Liked songs</p>
                    <p className="text-[0.82rem] text-neutral-400">{likedSongs.length} songs</p>
                  </div>
                  {playlists.map((p) => (
                    <div key={p.id} className="lib-card group w-[196px] flex-none cursor-pointer" onClick={() => go({ kind: 'playlist', id: p.id })} title={p.name}>
                      <div className="relative h-[196px] w-[196px] overflow-hidden rounded-xl bg-neutral-800 transition-transform group-hover:scale-[1.02]">
                        {collage(p.songs ?? [])}
                        <button className="absolute bottom-3 right-3 flex h-[46px] w-[46px] items-center justify-center rounded-full bg-neutral-100 text-black opacity-0 shadow-lg transition group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); if (p.songs?.length) playFrom(p.songs, 0); else showToast('This playlist is empty.'); }} aria-label={`Play ${p.name}`}>
                          <Play className="ml-0.5 h-5 w-5 fill-black" />
                        </button>
                      </div>
                      <p className="mt-2.5 truncate font-semibold">{p.name}</p>
                      <p className="text-[0.82rem] text-neutral-400">Playlist · {(p.songs ?? []).length} songs</p>
                    </div>
                  ))}
                </div>

                <h2 className="mb-4 mt-10 text-[1.65rem] font-bold tracking-tight">Recently played</h2>
                {recentSongs.length ? (
                  <div className="flex gap-[18px] overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {recentSongs.map((s) => (
                      <div key={s.id} className="group w-[196px] flex-none cursor-pointer" onClick={() => playFrom(recentSongs, recentSongs.findIndex((x) => x.id === s.id))} title={`Play ${s.title}`}>
                        <div className="relative h-[140px] w-[196px] overflow-hidden rounded-xl bg-neutral-800 transition-transform group-hover:scale-[1.02]">
                          {thumb(s) ? <img src={thumb(s)} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-4xl">🎵</span>}
                          <span className="absolute bottom-3 right-3 flex h-[42px] w-[42px] items-center justify-center rounded-full bg-neutral-100 text-black opacity-0 transition group-hover:opacity-100"><Play className="ml-0.5 h-4.5 w-4.5 fill-black" /></span>
                        </div>
                        <p className="mt-2.5 truncate font-semibold">{s.title}</p>
                        <p className="text-[0.82rem] text-neutral-400">{s.artist}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="pb-4 text-neutral-400">Songs you play will show up here.</p>
                )}
              </>
            )}

            {/* ===== EXPLORE ===== */}
            {view.kind === 'explore' && (
              <ExploreView
                songs={songs}
                onPlay={(list, idx) => playFrom(list, idx)}
                onToggleFavorite={(s) => void toggleFavorite(s)}
                onRefresh={loadAll}
                showToast={showToast}
                collage={collage}
              />
            )}

            {/* ===== LIBRARY ===== */}
            {view.kind === 'library' && (
              <>
                <div className="mb-2 mt-4 flex flex-wrap items-center gap-3">
                  <h2 className="flex-1 text-[1.65rem] font-bold tracking-tight">Your library</h2>
                  <button
                    onClick={() => setFavOnly((f) => !f)}
                    className={cn('rounded-full border border-neutral-700 px-5 py-2 text-sm font-medium hover:bg-white/10', favOnly && 'bg-neutral-100 text-black')}
                  >
                    ⭐ Favorites only
                  </button>
                  <button onClick={() => { if (visibleSongs.length) playFrom(visibleSongs, Math.floor(Math.random() * visibleSongs.length)); }} className="flex items-center gap-2 rounded-full border border-neutral-700 px-5 py-2 text-sm font-medium hover:bg-white/10">
                    <Shuffle className="h-4 w-4" /> Shuffle play
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort songs" className="rounded-full border border-neutral-700 bg-neutral-800 px-4 py-2 text-sm outline-none">
                    <option value="default">Sort: Default</option>
                    <option value="title">Title A–Z</option>
                    <option value="artist">Artist A–Z</option>
                    <option value="album">Album A–Z</option>
                    <option value="shortest">Shortest first</option>
                    <option value="longest">Longest first</option>
                  </select>
                  <span className="text-sm text-neutral-400">Showing {visibleSongs.length} of {songs.length} tracks</span>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-800 text-left text-[0.76rem] font-semibold uppercase tracking-wide text-neutral-400">
                        <th className="px-3 py-3" /><th className="px-3 py-3" /><th className="px-3 py-3">Title</th><th className="px-3 py-3">Artist</th><th className="px-3 py-3">Album</th><th className="px-3 py-3">Duration</th><th className="px-3 py-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {visibleSongs.map((s, i) => (
                        <tr key={s.id} className={cn('border-b border-neutral-900 transition hover:bg-white/5', nowSong?.id === s.id && 'bg-gradient-to-r from-red-500/15 to-transparent')}>
                          <td className="px-3 py-3">
                            <button onClick={() => void toggleFavorite(s)} title={s.favorite ? 'Unlike' : 'Like'} aria-label={`Like ${s.title}`} className={cn('text-neutral-400 transition hover:scale-125', s.favorite && 'text-amber-400')}>
                              <Heart className={cn('h-5 w-5', s.favorite && 'fill-amber-400')} />
                            </button>
                          </td>
                          <td className="px-3 py-3">
                            <button onClick={() => playFrom(visibleSongs, i)} className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-neutral-100 px-4 py-1.5 text-[0.82rem] font-semibold text-black hover:bg-white">
                              <Play className="h-3.5 w-3.5 fill-black" /> Play
                            </button>
                          </td>
                          <td className="px-3 py-3 font-semibold">
                            {thumb(s) && <img src={thumb(s)} alt="" loading="lazy" className="mr-2.5 inline h-[34px] w-[52px] rounded object-cover align-middle" />}
                            {s.title}
                          </td>
                          <td className="px-3 py-3"><span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">{s.artist}</span></td>
                          <td className="px-3 py-3 text-neutral-400">{s.album}</td>
                          <td className="px-3 py-3 tabular-nums text-neutral-400">{fmt(s.durationSeconds)}</td>
                          <td className="px-3 py-3 text-right">
                            <button onClick={() => void deleteSong(s)} className="rounded-full border border-rose-500/40 px-3 py-1.5 text-[0.8rem] text-rose-400 transition hover:bg-rose-500 hover:text-white">Delete</button>
                          </td>
                        </tr>
                      ))}
                      {!visibleSongs.length && (
                        <tr><td colSpan={7} className="px-3 py-12 text-center text-neutral-400">🎵 No tracks found. Try a different search, or add a new track below.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <AddSongForm onDone={async () => { await loadAll(); showToast('Track added to library!'); }} showToast={showToast} />
              </>
            )}

            {/* ===== LIKED ===== */}
            {view.kind === 'liked' && (
              <>
                <div className="flex flex-wrap items-end gap-6 pb-2 pt-4">
                  <div className="flex h-[210px] w-[210px] flex-none items-center justify-center rounded-xl bg-gradient-to-br from-[#4a00e0] to-[#8e2de2] text-[5rem] shadow-2xl">♥</div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Playlist</p>
                    <h1 className="mb-2.5 mt-2 text-5xl font-extrabold tracking-tight">Liked songs</h1>
                    <p className="text-sm text-neutral-400">{likedSongs.length} songs · Aura Music</p>
                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                      <button onClick={() => likedSongs.length && playFrom(likedSongs, 0)} className="flex items-center gap-2 rounded-full bg-neutral-100 px-6 py-3 text-sm font-semibold text-black hover:bg-white"><Play className="h-4 w-4 fill-black" /> Play</button>
                      <button onClick={() => likedSongs.length && playFrom(likedSongs, Math.floor(Math.random() * likedSongs.length))} className="flex items-center gap-2 rounded-full border border-neutral-700 bg-neutral-800 px-5 py-3 text-sm font-medium hover:bg-neutral-700"><Shuffle className="h-4 w-4" /> Shuffle</button>
                    </div>
                  </div>
                </div>
                {likedSongs.length ? (
                  <div className="mt-4">
                    {likedSongs.map((s, i) => (
                      <div key={s.id} onClick={() => playFrom(likedSongs, i)} className={cn('group flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2.5 hover:bg-white/10', nowSong?.id === s.id && 'bg-gradient-to-r from-red-500/20 to-transparent')}>
                        <span className="w-7 text-center text-sm text-neutral-400">{nowSong?.id === s.id ? '♪' : i + 1}</span>
                        <span className="flex min-w-0 flex-1 items-center gap-3 font-medium">
                          {thumb(s) && <img src={thumb(s)} alt="" loading="lazy" className="h-[42px] w-[42px] flex-none rounded-md object-cover" />}
                          <span className="truncate">{s.title}</span>
                        </span>
                        <span className="hidden w-48 truncate text-sm text-neutral-400 md:block">{s.album}</span>
                        <span className="w-16 text-sm tabular-nums text-neutral-400">{fmt(s.durationSeconds)}</span>
                        <button className="rounded-full p-2 text-amber-400 hover:bg-white/15" onClick={(e) => { e.stopPropagation(); void toggleFavorite(s); }} title="Unlike" aria-label={`Unlike ${s.title}`}>
                          <Heart className="h-5 w-5 fill-amber-400" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-14 text-center text-neutral-400">No liked songs yet.<br />Tap the ♡ on any track and it will live here.</p>
                )}
              </>
            )}

            {/* ===== PLAYLIST DETAIL ===== */}
            {view.kind === 'playlist' && currentPlaylist && (
              <PlaylistView
                playlist={currentPlaylist}
                allSongs={songs}
                onPlay={(list, idx) => playFrom(list, idx)}
                onToggleFavorite={(s) => void toggleFavorite(s)}
                onRefresh={loadAll}
                onDelete={() => void deletePlaylist(currentPlaylist.id)}
                showToast={showToast}
                collage={collage}
              />
            )}
            {view.kind === 'playlist' && !currentPlaylist && (
              <p className="py-16 text-center text-neutral-400">Playlist not found. <button className="underline" onClick={() => go({ kind: 'home' })}>Go home</button></p>
            )}
          </main>
        </div>

        {/* ---------- Player panel (the widget IS the player) ---------- */}
        <aside id="player-panel" className="w-full flex-none border-t border-neutral-800 bg-[#0a0a0a] px-4 py-5 xl:sticky xl:top-0 xl:h-screen xl:w-[400px] xl:overflow-y-auto xl:border-l xl:border-t-0 xl:px-5 xl:py-6">
          <div className="mx-auto w-full max-w-[420px]">
            <div className="mb-3 flex items-center gap-2 px-1">
              <ListMusic className="h-5 w-5 text-neutral-300" />
              <h2 className="flex-1 text-base font-semibold">Now playing</h2>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-neutral-300">{playerTracks.length} tracks</span>
            </div>

            <div ref={playerWrapRef}>
              {playerTracks.length ? (
                <MusicPlayer key={queueKey} tracks={playerTracks} />
              ) : (
                <div className="flex flex-col items-center gap-3 rounded-3xl border border-neutral-800 bg-neutral-900 px-6 py-14 text-center">
                  <Music2 className="h-10 w-10 text-neutral-500" />
                  <p className="text-neutral-400">Loading your library…</p>
                </div>
              )}
            </div>

            {nowSong && (
              <div className="px-1 pt-4">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => void toggleFavorite(nowSong)}
                    className="flex items-center gap-2 rounded-full border border-neutral-700 px-4 py-2 text-sm font-medium transition hover:bg-white/10"
                    title={nowSong.favorite ? 'Unlike' : 'Like'}
                  >
                    <Heart className={cn('h-4 w-4', nowSong.favorite && 'fill-amber-400 text-amber-400')} />
                    {nowSong.favorite ? 'Liked' : 'Like'}
                  </button>
                  <button onClick={() => void toggleLyrics()} className="rounded-full border border-neutral-700 px-4 py-2 text-sm font-medium transition hover:bg-white/10">
                    🎤 Lyrics
                  </button>
                </div>
                {lyricsOpen && (
                  <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-neutral-800 bg-white/[0.03] p-4 font-sans text-sm leading-relaxed text-neutral-200">
                    {lyrics ?? 'Loading lyrics…'}
                  </pre>
                )}
                <p className="mt-4 px-1 text-xs leading-relaxed text-neutral-500">
                  Controls: <kbd className="rounded bg-white/10 px-1.5 py-0.5">Space</kbd> play/pause ·{' '}
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5">←</kbd>/<kbd className="rounded bg-white/10 px-1.5 py-0.5">→</kbd> seek (Shift = skip) ·{' '}
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5">S</kbd> shuffle ·{' '}
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5">L</kbd> loop · click the disc to zoom
                </p>
              </div>
            )}
            {!nowSong && playerTracks.length > 0 && (
              <p className="px-1 pt-4 text-center text-sm text-neutral-500">Press ▶ on the player, or click any song to start listening.</p>
            )}
          </div>
        </aside>
      </div>

      {/* Toast */}
      <div
        className={cn(
          'fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-[10px] bg-neutral-100 px-6 py-3.5 font-medium text-black shadow-2xl transition-transform duration-300',
          toast ? 'translate-y-0' : 'translate-y-[180%]',
        )}
        role="status"
      >
        {toast}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- ExploreView */

function ExploreView({
  songs,
  onPlay,
  onToggleFavorite,
  onRefresh,
  showToast,
  collage,
}: {
  songs: Song[];
  onPlay: (list: Song[], idx: number) => void;
  onToggleFavorite: (s: Song) => void;
  onRefresh: () => Promise<void>;
  showToast: (m: string) => void;
  collage: (list: Song[]) => React.ReactNode;
}) {
  const [selected, setSelected] = useState<{ title: string; list: Song[] } | null>(null);
  const [oldArtist, setOldArtist] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [oldAlbum, setOldAlbum] = useState('');
  const [newAlbum, setNewAlbum] = useState('');

  const byArtist = useMemo(() => {
    const m = new Map<string, number>();
    songs.forEach((s) => m.set(s.artist, (m.get(s.artist) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [songs]);
  const byAlbum = useMemo(() => {
    const m = new Map<string, number>();
    songs.forEach((s) => m.set(s.album, (m.get(s.album) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [songs]);

  const rename = async (kind: 'artist' | 'album') => {
    const oldName = kind === 'artist' ? oldArtist.trim() : oldAlbum.trim();
    const newName = kind === 'artist' ? newArtist.trim() : newAlbum.trim();
    if (!oldName || !newName) { showToast(`Select a ${kind} and enter a new name.`); return; }
    const body = kind === 'artist' ? { oldName, newName } : { oldName, newAlbum: newName };
    await api(`/api/${kind}s/rename`, { method: 'PUT', body: JSON.stringify(body) }).catch(() => null);
    await onRefresh();
    showToast(`${kind === 'artist' ? 'Artist' : 'Album'} renamed to "${newName}" across all songs!`);
  };

  const inputCls = 'min-w-0 flex-1 rounded-full border border-neutral-700 bg-neutral-800 px-4 py-2.5 text-sm outline-none focus:border-[#3ea6ff]';

  return (
    <>
      <h2 className="mb-4 mt-4 text-[1.65rem] font-bold tracking-tight">Artists</h2>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
        {byArtist.map(([name, n]) => {
          const first = songs.find((s) => s.artist === name);
          return (
            <button key={name} className="group text-center" onClick={() => setSelected({ title: `🎤 ${name}`, list: songs.filter((s) => s.artist === name) })}>
              <span className="block aspect-square overflow-hidden rounded-full bg-neutral-800">
                {first && thumb(first) ? <img src={thumb(first)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" /> : <span className="flex h-full items-center justify-center text-5xl">🎤</span>}
              </span>
              <span className="mt-2.5 block truncate font-semibold">{name}</span>
              <span className="text-[0.8rem] text-neutral-400">Artist · {n} songs</span>
            </button>
          );
        })}
      </div>
      {!byArtist.length && <p className="py-6 text-neutral-400">No artists yet.</p>}

      <h2 className="mb-4 mt-10 text-[1.65rem] font-bold tracking-tight">Albums</h2>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
        {byAlbum.map(([name, n]) => (
          <button key={name} className="group text-left" onClick={() => setSelected({ title: `💿 ${name}`, list: songs.filter((s) => s.album === name) })}>
            <span className="block aspect-square overflow-hidden rounded-xl bg-neutral-800 transition-transform group-hover:scale-[1.02]">{collage(songs.filter((s) => s.album === name))}</span>
            <span className="mt-2.5 block truncate font-semibold">{name}</span>
            <span className="block text-[0.8rem] text-neutral-400">Album · {n} songs</span>
          </button>
        ))}
      </div>
      {!byAlbum.length && <p className="py-6 text-neutral-400">No albums yet.</p>}

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5">
          <h3 className="mb-3 font-semibold">🎤 Rename artist across all songs</h3>
          <div className="flex flex-wrap gap-2.5">
            <input value={oldArtist} readOnly placeholder="Select an artist…" className={cn(inputCls, 'opacity-70')} />
            <input value={newArtist} onChange={(e) => setNewArtist(e.target.value)} placeholder="New artist name" className={inputCls} />
            <button onClick={() => void rename('artist')} className="rounded-full bg-neutral-100 px-5 py-2.5 text-sm font-semibold text-black hover:bg-white">Rename</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {byArtist.map(([name]) => (
              <button key={name} onClick={() => { setOldArtist(name); setNewArtist(name); }} className={cn('rounded-full border border-neutral-700 px-3 py-1 text-xs hover:bg-white/10', oldArtist === name && 'bg-neutral-100 text-black')}>{name}</button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5">
          <h3 className="mb-3 font-semibold">💿 Rename album across all songs</h3>
          <div className="flex flex-wrap gap-2.5">
            <input value={oldAlbum} readOnly placeholder="Select an album…" className={cn(inputCls, 'opacity-70')} />
            <input value={newAlbum} onChange={(e) => setNewAlbum(e.target.value)} placeholder="New album name" className={inputCls} />
            <button onClick={() => void rename('album')} className="rounded-full bg-neutral-100 px-5 py-2.5 text-sm font-semibold text-black hover:bg-white">Rename</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {byAlbum.map(([name]) => (
              <button key={name} onClick={() => { setOldAlbum(name); setNewAlbum(name); }} className={cn('rounded-full border border-neutral-700 px-3 py-1 text-xs hover:bg-white/10', oldAlbum === name && 'bg-neutral-100 text-black')}>{name}</button>
            ))}
          </div>
        </div>
      </div>

      {selected && (
        <div className="mt-10">
          <div className="mb-4 flex items-center gap-3">
            <h2 className="flex-1 text-2xl font-bold">{selected.title}</h2>
            <button onClick={() => onPlay(selected.list, 0)} className="flex items-center gap-2 rounded-full border border-neutral-700 px-5 py-2 text-sm font-medium hover:bg-white/10"><Play className="h-4 w-4 fill-white" /> Play all</button>
            <button onClick={() => setSelected(null)} className="rounded-full border border-neutral-700 p-2 hover:bg-white/10" aria-label="Close"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-x-8 gap-y-1 md:grid-cols-2">
            {selected.list.map((s, i) => (
              <div key={s.id} onClick={() => onPlay(selected.list, i)} className="group flex cursor-pointer items-center gap-3.5 rounded-[10px] px-2.5 py-2 hover:bg-white/10" title={`Play ${s.title}`}>
                {thumb(s) && <img src={thumb(s)} alt="" loading="lazy" className="h-[52px] w-[52px] flex-none rounded-lg object-cover" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.95rem] font-medium">{s.title}</span>
                  <span className="mt-0.5 block truncate text-[0.82rem] text-neutral-400">{s.artist} • {s.album} • {fmt(s.durationSeconds)}</span>
                </span>
                <button className={cn('rounded-full p-2 text-neutral-400 hover:bg-white/15 hover:text-white', s.favorite && 'text-amber-400')} onClick={(e) => { e.stopPropagation(); onToggleFavorite(s); setTimeout(() => setSelected((prev) => prev ? { ...prev, list: prev.list.map((x) => x.id === s.id ? { ...x, favorite: !x.favorite } : x) } : prev), 50); }} aria-label={`Like ${s.title}`}>
                  <Heart className={cn('h-5 w-5', s.favorite && 'fill-amber-400')} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/* ----------------------------------------------------------- PlaylistView */

function PlaylistView({
  playlist,
  allSongs,
  onPlay,
  onToggleFavorite,
  onRefresh,
  onDelete,
  showToast,
  collage,
}: {
  playlist: Playlist;
  allSongs: Song[];
  onPlay: (list: Song[], idx: number) => void;
  onToggleFavorite: (s: Song) => void;
  onRefresh: () => Promise<void>;
  onDelete: () => void;
  showToast: (m: string) => void;
  collage: (list: Song[]) => React.ReactNode;
}) {
  const [addId, setAddId] = useState('');
  const songs = playlist.songs ?? [];
  const available = allSongs.filter((s) => !songs.some((ps) => ps.id === s.id));

  const addSong = async () => {
    if (!addId) return;
    await api(`/api/playlists/${playlist.id}/songs/${addId}`, { method: 'POST' }).catch(() => null);
    await onRefresh();
    showToast('Track added to playlist!');
  };
  const removeSong = async (songId: number) => {
    await api(`/api/playlists/${playlist.id}/songs/${songId}`, { method: 'DELETE' }).catch(() => null);
    await onRefresh();
    showToast('Track removed from playlist.');
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(playlist, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${playlist.name.toLowerCase().replace(/\s+/g, '_')}_playlist.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Playlist exported as JSON!');
  };

  return (
    <>
      <div className="flex flex-wrap items-end gap-6 pb-2 pt-4">
        <div className="h-[210px] w-[210px] flex-none overflow-hidden rounded-xl bg-neutral-800 shadow-2xl">{collage(songs)}</div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">Playlist</p>
          <h1 className="mb-2.5 mt-2 text-5xl font-extrabold tracking-tight">{playlist.name}</h1>
          <p className="text-sm text-neutral-400">{songs.length} songs · {fmt(playlist.totalDurationSeconds)} · Aura Music</p>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button onClick={() => songs.length && onPlay(songs, 0)} className="flex items-center gap-2 rounded-full bg-neutral-100 px-6 py-3 text-sm font-semibold text-black hover:bg-white"><Play className="h-4 w-4 fill-black" /> Play</button>
            <button onClick={() => songs.length && onPlay(songs, Math.floor(Math.random() * songs.length))} className="flex items-center gap-2 rounded-full border border-neutral-700 bg-neutral-800 px-5 py-3 text-sm font-medium hover:bg-neutral-700"><Shuffle className="h-4 w-4" /> Shuffle</button>
            <button onClick={exportJson} className="flex items-center gap-2 rounded-full border border-neutral-700 bg-neutral-800 px-5 py-3 text-sm font-medium hover:bg-neutral-700"><Download className="h-4 w-4" /> Export JSON</button>
            <button onClick={onDelete} className="flex items-center gap-2 rounded-full border border-rose-500/40 px-5 py-3 text-sm font-medium text-rose-400 hover:bg-rose-500 hover:text-white"><Trash2 className="h-4 w-4" /> Delete playlist</button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2.5 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-4">
        <select value={addId} onChange={(e) => setAddId(e.target.value)} aria-label="Song to add" className="min-w-[220px] flex-1 rounded-[10px] border border-neutral-700 bg-neutral-800 px-3.5 py-3 text-sm outline-none">
          <option value="">Select a song to add…</option>
          {available.map((s) => <option key={s.id} value={s.id}>{s.title} — {s.artist}</option>)}
        </select>
        <button onClick={() => void addSong()} className="rounded-full bg-neutral-100 px-6 py-3 text-sm font-semibold text-black hover:bg-white">Add song</button>
      </div>

      <div className="mt-5 grid grid-cols-[28px_1fr_64px_44px] items-center gap-3 border-b border-neutral-800 px-3 pb-2 text-[0.76rem] font-semibold uppercase tracking-wide text-neutral-400 md:grid-cols-[28px_1fr_1fr_64px_44px]">
        <span className="text-center">#</span><span>Title</span><span className="hidden md:block">Album</span><span>Duration</span><span />
      </div>
      {songs.length ? songs.map((s, i) => (
        <div key={s.id} onClick={() => onPlay(songs, i)} className="group grid cursor-pointer grid-cols-[28px_1fr_64px_44px] items-center gap-3 rounded-[10px] px-3 py-2.5 hover:bg-white/10 md:grid-cols-[28px_1fr_1fr_64px_44px]">
          <span className="text-center text-sm text-neutral-400">{i + 1}</span>
          <span className="flex min-w-0 items-center gap-3 font-medium">
            {thumb(s) && <img src={thumb(s)} alt="" loading="lazy" className="h-[42px] w-[42px] flex-none rounded-md object-cover" />}
            <span className="truncate">{s.title}</span>
          </span>
          <span className="hidden truncate text-sm text-neutral-400 md:block">{s.album}</span>
          <span className="text-sm tabular-nums text-neutral-400">{fmt(s.durationSeconds)}</span>
          <span className="flex justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
            <button className={cn('rounded-full p-2 text-neutral-400 hover:bg-white/15 hover:text-white', s.favorite && 'text-amber-400')} onClick={() => onToggleFavorite(s)} title="Like" aria-label={`Like ${s.title}`}><Heart className={cn('h-4.5 w-4.5', s.favorite && 'fill-amber-400')} /></button>
            <button className="rounded-full p-2 text-rose-400 hover:bg-white/15" onClick={() => void removeSong(s.id)} title="Remove from playlist" aria-label={`Remove ${s.title}`}><X className="h-4.5 w-4.5" /></button>
          </span>
        </div>
      )) : (
        <p className="py-14 text-center text-neutral-400">This playlist is empty.<br />Add songs using the box above.</p>
      )}
    </>
  );
}

/* ------------------------------------------------------------ AddSongForm */

function AddSongForm({ onDone, showToast }: { onDone: () => Promise<void>; showToast: (m: string) => void }) {
  const [form, setForm] = useState({ title: '', artist: '', album: '', duration: '', youtube: '', audioUrl: '' });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const durationSeconds = parseInt(form.duration, 10);
    if (!form.title.trim() || !form.artist.trim() || !form.album.trim() || !(durationSeconds > 0)) {
      showToast('Please fill title, artist, album and a valid duration.');
      return;
    }
    const res = await fetch('/api/songs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title.trim(),
        artist: form.artist.trim(),
        album: form.album.trim(),
        durationSeconds,
        youtubeId: extractYoutubeId(form.youtube),
        audioUrl: form.audioUrl.trim(),
      }),
    }).catch(() => null);
    if (!res?.ok) { showToast('Server rejected this track. Check the fields and try again.'); return; }
    setForm({ title: '', artist: '', album: '', duration: '', youtube: '', audioUrl: '' });
    await onDone();
  };

  const inputCls = 'w-full rounded-[10px] border border-neutral-700 bg-neutral-800 px-3.5 py-3 text-[0.94rem] outline-none focus:border-[#3ea6ff]';

  return (
    <form onSubmit={submit} className="mt-8 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5">
      <h3 className="mb-4 font-semibold">✨ Add a new track</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input value={form.title} onChange={set('title')} placeholder="Song Title *" required className={inputCls} />
        <input value={form.artist} onChange={set('artist')} placeholder="Artist Name *" required className={inputCls} />
        <input value={form.album} onChange={set('album')} placeholder="Album Name *" required className={inputCls} />
        <input value={form.duration} onChange={set('duration')} type="number" min="1" placeholder="Duration (seconds) *" required className={inputCls} />
      </div>
      <input value={form.youtube} onChange={set('youtube')} placeholder="YouTube link or Video ID (e.g. https://www.youtube.com/watch?v=fJ9rUzIMcZQ)" className={cn(inputCls, 'mt-3')} />
      <p className="mb-3 mt-1.5 text-xs text-neutral-400">Paste any YouTube link — the ID is extracted automatically and the real original track will play.</p>
      <input value={form.audioUrl} onChange={set('audioUrl')} type="url" placeholder="Direct audio URL (optional .mp3)" className={inputCls} />
      <button type="submit" className="mt-4 rounded-full bg-neutral-100 px-6 py-3 text-sm font-semibold text-black hover:bg-white">Add to library</button>
    </form>
  );
}
