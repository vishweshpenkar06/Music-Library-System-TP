DELETE FROM playlist_songs;
DELETE FROM playlists;
DELETE FROM songs;

INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Bohemian Rhapsody', 'Queen', 'A Night at the Opera', 354);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Another One Bites the Dust', 'Queen', 'The Game', 215);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Don''t Stop Me Now', 'Queen', 'Jazz', 209);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Billie Jean', 'Michael Jackson', 'Thriller', 294);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Beat It', 'Michael Jackson', 'Thriller', 258);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Smooth Criminal', 'Michael Jackson', 'Bad', 257);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Hotel California', 'Eagles', 'Hotel California', 391);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Take It Easy', 'Eagles', 'Eagles', 211);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Blinding Lights', 'The Weeknd', 'After Hours', 200);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Starboy', 'The Weeknd', 'Starboy', 250);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Save Your Tears', 'The Weeknd', 'After Hours', 215);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Get Lucky', 'Daft Punk', 'Random Access Memories', 248);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Instant Crush', 'Daft Punk', 'Random Access Memories', 337);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Anti-Hero', 'Taylor Swift', 'Midnights', 200);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Cruel Summer', 'Taylor Swift', 'Lover', 178);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Shape of You', 'Ed Sheeran', 'Divide', 233);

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
