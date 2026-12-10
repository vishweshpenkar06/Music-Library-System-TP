package com.musiclibrary.model;

import java.util.List;

public class Playlist {
    private int id;
    private String name;
    private List<Song> songs;
    private int totalDurationSeconds;

    public Playlist() {}

    public Playlist(int id, String name, List<Song> songs, int totalDurationSeconds) {
        this.id = id;
        this.name = name;
        this.songs = songs;
        this.totalDurationSeconds = totalDurationSeconds;
    }

    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public List<Song> getSongs() { return songs; }
    public void setSongs(List<Song> songs) { this.songs = songs; }

    public int getTotalDurationSeconds() { return totalDurationSeconds; }
    public void setTotalDurationSeconds(int totalDurationSeconds) { this.totalDurationSeconds = totalDurationSeconds; }
}
