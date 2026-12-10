INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Bohemian Rhapsody', 'Queen', 'A Night at the Opera', 354);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Another One Bites the Dust', 'Queen', 'The Game', 215);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Billie Jean', 'Michael Jackson', 'Thriller', 294);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Beat It', 'Michael Jackson', 'Thriller', 258);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Hotel California', 'Eagles', 'Hotel California', 391);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Take It Easy', 'Eagles', 'Eagles', 211);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Blinding Lights', 'The Weeknd', 'After Hours', 200);
INSERT INTO songs (title, artist, album, duration_seconds) VALUES ('Starboy', 'The Weeknd', 'Starboy', 250);

INSERT INTO playlists (name) VALUES ('Classic Rock Favorites');
INSERT INTO playlists (name) VALUES ('Pop & Synth Vibe');

INSERT INTO playlist_songs (playlist_id, song_id) VALUES (1, 1);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (1, 5);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (1, 6);

INSERT INTO playlist_songs (playlist_id, song_id) VALUES (2, 3);
INSERT INTO playlist_songs (playlist_id, song_id) VALUES (2, 7);
