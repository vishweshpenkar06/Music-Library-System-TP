package com.musiclibrary.repository;

import com.musiclibrary.model.Playlist;
import com.musiclibrary.model.Song;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class PlaylistRepository {

    private final JdbcTemplate jdbcTemplate;

    public PlaylistRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Playlist> findAll() {
        return jdbcTemplate.query("SELECT * FROM playlists", new BeanPropertyRowMapper<>(Playlist.class));
    }

    public Playlist findByIdWithSongs(int id) {
        List<Playlist> playlists = jdbcTemplate.query(
            "SELECT * FROM playlists WHERE id = ?",
            new BeanPropertyRowMapper<>(Playlist.class), id
        );
        if (playlists.isEmpty()) {
            return null;
        }
        Playlist playlist = playlists.get(0);
        String sql = "SELECT s.id, s.title, s.artist, s.album, s.duration_seconds, s.audio_url, s.youtube_id, s.cover_url, s.is_favorite as favorite FROM songs s JOIN playlist_songs ps ON s.id = ps.song_id WHERE ps.playlist_id = ?";
        List<Song> songs = jdbcTemplate.query(sql, new BeanPropertyRowMapper<>(Song.class), id);
        playlist.setSongs(songs);
        return playlist;
    }

    public void create(String name) {
        jdbcTemplate.update("INSERT INTO playlists (name) VALUES (?)", name);
    }

    public void deleteById(int id) {
        jdbcTemplate.update("DELETE FROM playlists WHERE id = ?", id);
    }

    public void addSongToPlaylist(int playlistId, int songId) {
        try {
            jdbcTemplate.update("INSERT INTO playlist_songs (playlist_id, song_id) VALUES (?, ?)", playlistId, songId);
        } catch (Exception ignored) {}
    }

    public void removeSongFromPlaylist(int playlistId, int songId) {
        jdbcTemplate.update("DELETE FROM playlist_songs WHERE playlist_id = ? AND song_id = ?", playlistId, songId);
    }
}
