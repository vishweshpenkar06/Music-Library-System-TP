package com.musiclibrary.controller;

import com.musiclibrary.model.Playlist;
import com.musiclibrary.model.Song;
import com.musiclibrary.service.LibraryService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class LibraryController {

    private final LibraryService libraryService;

    public LibraryController(LibraryService libraryService) {
        this.libraryService = libraryService;
    }

    @GetMapping("/songs")
    public List<Song> getSongs(@RequestParam(required = false) String search) {
        return libraryService.searchSongs(search);
    }

    @PostMapping("/songs")
    public ResponseEntity<Void> addSong(@RequestBody Song song) {
        libraryService.addSong(song);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/songs/{id}")
    public ResponseEntity<Void> deleteSong(@PathVariable int id) {
        libraryService.deleteSong(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/songs/{id}/favorite")
    public ResponseEntity<Void> toggleFavorite(@PathVariable int id) {
        libraryService.toggleFavorite(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/songs/favorites")
    public List<Song> getFavorites() {
        return libraryService.getFavorites();
    }

    @GetMapping("/artists")
    public List<String> getArtists() {
        return libraryService.getArtists();
    }

    @GetMapping("/artists/{artist}/songs")
    public List<Song> getSongsByArtist(@PathVariable String artist) {
        return libraryService.getSongsByArtist(artist);
    }

    @PutMapping("/artists/rename")
    public ResponseEntity<Void> renameArtist(@RequestBody Map<String, String> payload) {
        libraryService.renameArtist(payload.get("oldName"), payload.get("newName"));
        return ResponseEntity.ok().build();
    }

    @GetMapping("/albums")
    public List<String> getAlbums() {
        return libraryService.getAlbums();
    }

    @GetMapping("/albums/{album}/songs")
    public List<Song> getSongsByAlbum(@PathVariable String album) {
        return libraryService.getSongsByAlbum(album);
    }

    @PutMapping("/albums/rename")
    public ResponseEntity<Void> renameAlbum(@RequestBody Map<String, String> payload) {
        libraryService.renameAlbum(payload.get("oldName"), payload.get("newAlbum"));
        return ResponseEntity.ok().build();
    }

    @GetMapping("/playlists")
    public List<Playlist> getPlaylists() {
        return libraryService.getAllPlaylists();
    }

    @PostMapping("/playlists")
    public ResponseEntity<Void> createPlaylist(@RequestBody Map<String, String> payload) {
        libraryService.createPlaylist(payload.get("name"));
        return ResponseEntity.ok().build();
    }

    @GetMapping("/playlists/{id}")
    public ResponseEntity<Playlist> getPlaylist(@PathVariable int id) {
        Playlist playlist = libraryService.getPlaylist(id);
        if (playlist == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(playlist);
    }

    @DeleteMapping("/playlists/{id}")
    public ResponseEntity<Void> deletePlaylist(@PathVariable int id) {
        libraryService.deletePlaylist(id);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/playlists/{playlistId}/songs/{songId}")
    public ResponseEntity<Void> addSongToPlaylist(@PathVariable int playlistId, @PathVariable int songId) {
        libraryService.addSongToPlaylist(playlistId, songId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/playlists/{playlistId}/songs/{songId}")
    public ResponseEntity<Void> removeSongFromPlaylist(@PathVariable int playlistId, @PathVariable int songId) {
        libraryService.removeSongFromPlaylist(playlistId, songId);
        return ResponseEntity.ok().build();
    }
}
