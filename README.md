# Music Library System

A clean, beginner-friendly Java web application built with **Spring Boot (Spring Web + Spring JDBC)** and an interactive Vanilla HTML/JS frontend.

## Tech Stack & Architecture
- **Language & Framework:** Java 17+, Spring Boot
- **Database:** H2 In-Memory Database (with MySQL compatibility) preloaded with sample data via `schema.sql` and `data.sql`.
- **Frontend:** Vanilla HTML, CSS, JavaScript (`index.html`) communicating with REST APIs via `fetch()`.
- **Packages (`com.musiclibrary`):**
  1. `model/`: `Song.java`, `Playlist.java`
  2. `repository/`: `SongRepository.java`, `PlaylistRepository.java`
  3. `service/`: `LibraryService.java`
  4. `controller/`: `LibraryController.java`

---

## Getting Started & Running the Application

### Prerequisites
- Java 17+ installed (`java -version`)
- Maven installed (`mvn -version`)

### Run Commands
Open a terminal in the project root directory and execute:
```bash
mvn spring-boot:run
```
Once started, open your browser and navigate to:
**http://localhost:8080**

(You can also view the H2 Database console at **http://localhost:8080/h2-console** using JDBC URL `jdbc:h2:mem:musicdb`, username `sa`, and blank password).

---

## 5 Required Features Covered
1. **Add / Remove Songs:** Add songs with title, artist, album, and duration; delete songs directly from the library table.
2. **Search Songs:** Real-time live search filtering by song title or artist (`LOWER(title) LIKE ? OR LOWER(artist) LIKE ?`).
3. **Create & Delete Playlists:** Create new playlists by name and delete existing ones.
4. **Manage Albums / Artists:** View distinct lists of artists and albums, filter songs by clicking any artist/album, and rename an artist or album across all songs in one click.
5. **Display Playlist:** Select any playlist to view its songs, see formatted total duration (`mm:ss`), add songs from the library, and remove songs from it.

---

## Viva / Demo Oral Exam Explanation Guide

If asked to explain this project in a code review or oral exam, follow this step-by-step breakdown:

1. **Architecture Overview:**
   - "Our project follows a classic 3-tier architecture (Controller -> Service -> Repository) organized into 4 packages under `com.musiclibrary`."
   - "We avoid complex abstractions like Lombok or Spring Security to ensure every getter, setter, and SQL query is 100% transparent and easy to explain line by line."

2. **Database & Persistence (`repository/`):**
   - "We use `JdbcTemplate` for explicit SQL operations. The database schema consists of 3 tables: `songs`, `playlists`, and `playlist_songs` (a Many-to-Many join table with foreign key constraints and `ON DELETE CASCADE`)."

3. **Business Logic & REST APIs (`service/` & `controller/`):**
   - "The `LibraryService` validates user inputs (rejecting blank strings or negative durations) and computes dynamic playlist total durations in seconds."
   - "The `LibraryController` exposes REST endpoints (`/api/songs`, `/api/artists`, `/api/albums`, `/api/playlists`) returning JSON."

4. **Frontend Integration (`index.html`):**
   - "The frontend is a single-page Vanilla HTML/JS application using `fetch()` to call REST endpoints and dynamically update the DOM with tabs for Songs, Artists/Albums, and Playlists."
