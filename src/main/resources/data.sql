DELETE FROM playlist_songs;
DELETE FROM playlists;
DELETE FROM songs;

INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Bohemian Rhapsody', 'Queen', 'A Night at the Opera', 354, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', 'fJ9rUzIMcZQ');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Another One Bites the Dust', 'Queen', 'The Game', 215, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', '2ZBR_Oy6lwc');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Don''t Stop Me Now', 'Queen', 'Jazz', 209, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', 'HgzGwKwLmgM');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Billie Jean', 'Michael Jackson', 'Thriller', 294, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', 'Zi_XLOBDo_Y');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Beat It', 'Michael Jackson', 'Thriller', 258, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3', 'oRdxUFDoQe0');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Smooth Criminal', 'Michael Jackson', 'Bad', 257, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3', 'h_D3VFfhvs4');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Hotel California', 'Eagles', 'Hotel California', 391, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3', '09839DpTctU');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Take It Easy', 'Eagles', 'Eagles', 211, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', '5igDtWadYms');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Blinding Lights', 'The Weeknd', 'After Hours', 200, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3', '4NRXx6U8ABQ');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Starboy', 'The Weeknd', 'Starboy', 250, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3', '34Na4j8AVgA');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Save Your Tears', 'The Weeknd', 'After Hours', 215, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3', 'XXYlFuWEuKI');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Get Lucky', 'Daft Punk', 'Random Access Memories', 248, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3', '5NV6Rdv1a3I');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Instant Crush', 'Daft Punk', 'Random Access Memories', 337, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3', 'a5uQMwRMHcs');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Anti-Hero', 'Taylor Swift', 'Midnights', 200, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3', 'b1kbLwvqugk');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Cruel Summer', 'Taylor Swift', 'Lover', 178, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3', 'ic8j13piAhQ');
INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id) VALUES ('Shape of You', 'Ed Sheeran', 'Divide', 233, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3', 'JGwWNGJdvx8');

INSERT INTO playlists (name) VALUES ('Classic Rock Anthems');
INSERT INTO playlists (name) VALUES ('Pop & Synth Wave');
INSERT INTO playlists (name) VALUES ('Masterpieces');

INSERT INTO playlist_songs (playlist_id, song_id) VALUES (1, 1);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (1, 3);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (1, 7);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (1, 8);

INSERT INTO playlist_songs (playlist_id, song_id) VALUES (2, 4);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (2, 9);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (2, 11);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (2, 15);

INSERT INTO playlist_songs (playlist_id, song_id) VALUES (3, 1);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (3, 4);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (3, 7);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (3, 9);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (3, 12);

UPDATE songs SET is_favorite = TRUE WHERE id IN (1, 4, 9, 16);
