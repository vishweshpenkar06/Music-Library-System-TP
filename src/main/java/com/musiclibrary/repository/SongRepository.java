package com.musiclibrary.repository;

import com.musiclibrary.model.Song;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class SongRepository {

    private final JdbcTemplate jdbcTemplate;

    public SongRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Song> findAll() {
        return jdbcTemplate.query("SELECT id, title, artist, album, duration_seconds, audio_url, youtube_id, cover_url, is_favorite as favorite FROM songs", new BeanPropertyRowMapper<>(Song.class));
    }

    public List<Song> searchByTitleOrArtist(String query) {
        String pattern = "%" + query.toLowerCase() + "%";
        return jdbcTemplate.query(
            "SELECT id, title, artist, album, duration_seconds, audio_url, youtube_id, cover_url, is_favorite as favorite FROM songs WHERE LOWER(title) LIKE ? OR LOWER(artist) LIKE ? ORDER BY title",
            new BeanPropertyRowMapper<>(Song.class), pattern, pattern
        );
    }

    public List<String> findDistinctArtists() {
        return jdbcTemplate.queryForList("SELECT DISTINCT artist FROM songs ORDER BY artist", String.class);
    }

    public List<String> findDistinctAlbums() {
        return jdbcTemplate.queryForList("SELECT DISTINCT album FROM songs ORDER BY album", String.class);
    }

    public List<Song> findByArtist(String artist) {
        return jdbcTemplate.query(
            "SELECT id, title, artist, album, duration_seconds, audio_url, youtube_id, cover_url, is_favorite as favorite FROM songs WHERE artist = ?",
            new BeanPropertyRowMapper<>(Song.class), artist
        );
    }

    public List<Song> findByAlbum(String album) {
        return jdbcTemplate.query(
            "SELECT id, title, artist, album, duration_seconds, audio_url, youtube_id, cover_url, is_favorite as favorite FROM songs WHERE album = ?",
            new BeanPropertyRowMapper<>(Song.class), album
        );
    }

    public void renameArtist(String oldArtist, String newArtist) {
        jdbcTemplate.update("UPDATE songs SET artist = ? WHERE artist = ?", newArtist, oldArtist);
    }

    public void renameAlbum(String oldAlbum, String newAlbum) {
        jdbcTemplate.update("UPDATE songs SET album = ? WHERE album = ?", newAlbum, oldAlbum);
    }

    public void toggleFavorite(int id) {
        jdbcTemplate.update("UPDATE songs SET is_favorite = NOT is_favorite WHERE id = ?", id);
    }

    public List<Song> findFavorites() {
        return jdbcTemplate.query(
            "SELECT id, title, artist, album, duration_seconds, audio_url, youtube_id, cover_url, is_favorite as favorite FROM songs WHERE is_favorite = TRUE ORDER BY title",
            new BeanPropertyRowMapper<>(Song.class)
        );
    }

    public void save(Song song) {
        String url = song.getAudioUrl() != null && !song.getAudioUrl().isBlank() 
                     ? song.getAudioUrl() 
                     : "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";
        String ytid = song.getYoutubeId() != null && !song.getYoutubeId().isBlank()
                     ? song.getYoutubeId()
                     : "fJ9rUzIMcZQ";
        jdbcTemplate.update(
            "INSERT INTO songs (title, artist, album, duration_seconds, audio_url, youtube_id, cover_url, is_favorite) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            song.getTitle(), song.getArtist(), song.getAlbum(), song.getDurationSeconds(), url, ytid, song.getCoverUrl(), false
        );
    }

    public void deleteById(int id) {
        jdbcTemplate.update("DELETE FROM songs WHERE id = ?", id);
    }
}
