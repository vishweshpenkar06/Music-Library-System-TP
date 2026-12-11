package com.musiclibrary.controller;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Same-origin audio proxy with HTTP Range support.
 *
 * The React music-player widget analyses audio with the Web Audio API
 * (createMediaElementSource). Browsers refuse to play/analyse cross-origin
 * audio without CORS headers, and sample hosts like soundhelix.com send
 * none. Streaming through this endpoint makes the audio same-origin, so
 * playback and the frequency visualiser both work.
 *
 * Files are buffered (they are small demo MP3s) and cached, and Range
 * requests are honoured so seeking and duration detection work in the
 * browser. Security: only https URLs on an allow-list of hosts are proxied.
 */
@RestController
@RequestMapping("/api/audio")
@CrossOrigin(origins = "*")
public class AudioProxyController {

    private static final Set<String> ALLOWED_HOSTS = Set.of(
            "www.soundhelix.com",
            "audio-ssl.itunes.apple.com",
            "audio.itunes.apple.com"
    );
    private static final int MAX_CACHE_ENTRIES = 8;

    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    private final Map<String, byte[]> cache = new ConcurrentHashMap<>();

    @GetMapping
    public ResponseEntity<ByteArrayResource> stream(
            @RequestParam String url,
            @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader) {
        URI uri;
        try {
            uri = URI.create(url);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
        if (!"https".equalsIgnoreCase(uri.getScheme())
                || uri.getHost() == null
                || !(ALLOWED_HOSTS.contains(uri.getHost().toLowerCase())
                     || uri.getHost().toLowerCase().endsWith(".itunes.apple.com"))) {
            return ResponseEntity.badRequest().build();
        }
        try {
            byte[] data = cache.computeIfAbsent(url, this::fetchBytes);
            if (data == null) {
                return ResponseEntity.status(HttpStatus.BAD_GATEWAY).build();
            }
            if (cache.size() > MAX_CACHE_ENTRIES) {
                cache.keySet().stream().limit(cache.size() - MAX_CACHE_ENTRIES).forEach(cache::remove);
            }

            long total = data.length;
            long start = 0;
            long end = total - 1;
            boolean partial = false;

            if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
                String spec = rangeHeader.substring(6).trim();
                int dash = spec.indexOf('-');
                if (dash >= 0) {
                    String s = spec.substring(0, dash).trim();
                    String e = spec.substring(dash + 1).trim();
                    if (s.isEmpty()) {
                        long suffix = Long.parseLong(e);
                        start = Math.max(0, total - suffix);
                    } else {
                        start = Long.parseLong(s);
                        if (!e.isEmpty()) {
                            end = Math.min(end, Long.parseLong(e));
                        }
                    }
                    partial = true;
                }
            }
            if (start < 0 || start >= total || end < start) {
                return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                        .header(HttpHeaders.CONTENT_RANGE, "bytes */" + total)
                        .build();
            }

            byte[] slice = (start == 0 && end == total - 1)
                    ? data
                    : Arrays.copyOfRange(data, (int) start, (int) end + 1);

            ResponseEntity.BodyBuilder builder = partial
                    ? ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                    : ResponseEntity.ok();
            return builder
                    .contentType(MediaType.valueOf("audio/mpeg"))
                    .contentLength(slice.length)
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .header(HttpHeaders.CONTENT_RANGE,
                            partial ? "bytes " + start + "-" + end + "/" + total : "bytes 0-" + end + "/" + total)
                    .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                    .body(new ByteArrayResource(slice));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).build();
        }
    }

    private byte[] fetchBytes(String url) {
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(60))
                    .header("User-Agent", "Mozilla/5.0 AuraMusicProxy")
                    .GET()
                    .build();
            HttpResponse<byte[]> upstream = client.send(request, HttpResponse.BodyHandlers.ofByteArray());
            return upstream.statusCode() >= 200 && upstream.statusCode() < 300 ? upstream.body() : null;
        } catch (Exception e) {
            return null;
        }
    }
}
