package com.example.signboard.controller;

import com.example.signboard.model.Build;
import com.example.signboard.model.DisplayScreens;
import com.example.signboard.service.BuildService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/api/builds")
public class BuildController {

    @Autowired
    private BuildService buildService;

    @PostMapping
    public ResponseEntity<Build> createBuild(@RequestParam String name) {
        try { return ResponseEntity.ok(buildService.createBuild(name)); }
        catch (IOException e) { return ResponseEntity.status(500).build(); }
    }

    @GetMapping
    public ResponseEntity<List<Build>> getAllBuilds() {
        return ResponseEntity.ok(buildService.getAllBuilds());
    }

    @GetMapping("/{buildId}")
    public ResponseEntity<Build> getBuild(@PathVariable String buildId) {
        try { return ResponseEntity.ok(buildService.getBuild(buildId)); }
        catch (IOException e) { return ResponseEntity.notFound().build(); }
    }

    @DeleteMapping("/{buildId}")
    public ResponseEntity<Void> deleteBuild(@PathVariable String buildId) {
        try { buildService.deleteBuild(buildId); return ResponseEntity.ok().build(); }
        catch (IOException e) { return ResponseEntity.status(500).build(); }
    }

    @PostMapping("/{buildId}/screens/{ip}")
    public ResponseEntity<Void> saveScreenLayout(@PathVariable String buildId,
                                                 @PathVariable String ip, @RequestBody DisplayScreens ds) {
        try {
            ds.setIp(ip);
            buildService.saveDisplayScreens(buildId, ds);
            return ResponseEntity.ok().build();
        } catch (IOException e) { return ResponseEntity.status(500).build(); }
    }

    @GetMapping("/{buildId}/screens/{ip}")
    public ResponseEntity<DisplayScreens> getScreenLayout(@PathVariable String buildId,
                                                          @PathVariable String ip) {
        try {
            DisplayScreens ds = buildService.loadDisplayScreens(buildId, ip);
            return ds == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(ds);
        } catch (IOException e) { return ResponseEntity.status(500).build(); }
    }

    @GetMapping("/{buildId}/screens")
    public ResponseEntity<List<DisplayScreens>> getAllScreenLayouts(@PathVariable String buildId) {
        try { return ResponseEntity.ok(buildService.getAllDisplayScreens(buildId)); }
        catch (IOException e) { return ResponseEntity.status(500).build(); }
    }

    @PostMapping("/{buildId}/assets")
    public ResponseEntity<String> uploadAsset(@PathVariable String buildId,
                                              @RequestParam("file") MultipartFile file) {
        try {
            String filename = buildService.saveAsset(buildId, file.getBytes(), file.getOriginalFilename());
            return ResponseEntity.ok("/api/builds/" + buildId + "/assets/" + filename);
        } catch (IOException e) { return ResponseEntity.status(500).body("Ошибка: " + e.getMessage()); }
    }

    @GetMapping("/{buildId}/assets/{filename}")
    public ResponseEntity<Resource> getAsset(@PathVariable String buildId, @PathVariable String filename) {
        try {
            Path filePath = buildService.getAssetPath(buildId, filename);
            if (!Files.exists(filePath)) return ResponseEntity.notFound().build();
            Resource resource = new FileSystemResource(filePath);
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(guessContentType(filename)))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                    .body(resource);
        } catch (Exception e) { return ResponseEntity.status(500).build(); }
    }

    private String guessContentType(String f) {
        String l = f.toLowerCase();
        if (l.endsWith(".pdf")) return "application/pdf";
        if (l.endsWith(".jpg") || l.endsWith(".jpeg")) return "image/jpeg";
        if (l.endsWith(".png")) return "image/png";
        if (l.endsWith(".mp4")) return "video/mp4";
        return "application/octet-stream";
    }
}