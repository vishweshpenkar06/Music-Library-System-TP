package com.musiclibrary.service;

import com.musiclibrary.model.Playlist;
import com.musiclibrary.model.Song;
import com.musiclibrary.repository.PlaylistRepository;
import com.musiclibrary.repository.SongRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class LibraryService {

    private final SongRepository songRepository;
    private final PlaylistRepository playlistRepository;

    public LibraryService(SongRepository songRepository, PlaylistRepository playlistRepository) {
        this.songRepository = songRepository;
        this.playlistRepository = playlistRepository;
    }

    public List<Song> getAllSongs() {
        return songRepository.findAll();
    }

    public List<Song> searchSongs(String query) {
        if (query == null || query.trim().isEmpty()) {
            return songRepository.findAll();
        }
        return songRepository.searchByTitleOrArtist(query.trim());
    }

    public void addSong(Song song) {
        if (song.getTitle() == null || song.getTitle().isBlank() ||
            song.getArtist() == null || song.getArtist().isBlank() ||
            song.getAlbum() == null || song.getAlbum().isBlank() ||
            song.getDurationSeconds() <= 0) {
            throw new IllegalArgumentException("Invalid song details provided.");
        }
        songRepository.save(song);
    }

    public void deleteSong(int id) {
        songRepository.deleteById(id);
    }

    public void toggleFavorite(int id) {
        songRepository.toggleFavorite(id);
    }

    public List<Song> getFavorites() {
        return songRepository.findFavorites();
    }

    public List<String> getArtists() {
        return songRepository.findDistinctArtists();
    }

    public List<String> getAlbums() {
        return songRepository.findDistinctAlbums();
    }

    public List<Song> getSongsByArtist(String artist) {
        return songRepository.findByArtist(artist);
    }

    public List<Song> getSongsByAlbum(String album) {
        return songRepository.findByAlbum(album);
    }

    public void renameArtist(String oldArtist, String newArtist) {
        if (oldArtist == null || newArtist == null || newArtist.isBlank()) {
            throw new IllegalArgumentException("Invalid artist name.");
        }
        songRepository.renameArtist(oldArtist.trim(), newArtist.trim());
    }

    public void renameAlbum(String oldAlbum, String newAlbum) {
        if (oldAlbum == null || newAlbum == null || newAlbum.isBlank()) {
            throw new IllegalArgumentException("Invalid album name.");
        }
        songRepository.renameAlbum(oldAlbum.trim(), newAlbum.trim());
    }

    public List<Playlist> getAllPlaylists() {
        return playlistRepository.findAll();
    }

    public Playlist getPlaylist(int id) {
        Playlist playlist = playlistRepository.findByIdWithSongs(id);
        if (playlist != null && playlist.getSongs() != null) {
            int total = playlist.getSongs().stream().mapToInt(Song::getDurationSeconds).sum();
            playlist.setTotalDurationSeconds(total);
        }
        return playlist;
    }

    public void createPlaylist(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Playlist name cannot be blank.");
        }
        playlistRepository.create(name.trim());
    }

    public void deletePlaylist(int id) {
        playlistRepository.deleteById(id);
    }

    public void addSongToPlaylist(int playlistId, int songId) {
        playlistRepository.addSongToPlaylist(playlistId, songId);
    }

    public void removeSongFromPlaylist(int playlistId, int songId) {
        playlistRepository.removeSongFromPlaylist(playlistId, songId);
    }
}
