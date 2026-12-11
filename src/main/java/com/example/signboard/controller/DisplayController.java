package com.example.signboard.controller;

import com.example.signboard.model.DisplayInfo;
import com.example.signboard.model.ScreenPage;
import com.example.signboard.service.BuildService;
import com.example.signboard.service.DisplaySettings;
import com.example.signboard.service.LayoutService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class DisplayController {

    @Autowired private LayoutService layoutService;
    @Autowired private BuildService buildService;

    // DTO прямо здесь — Spring сам распарсит JSON в него
    public static class LayoutPayload {
        private List<ScreenPage> screens;
        private DisplaySettings settings;

        public List<ScreenPage> getScreens() { return screens; }
        public void setScreens(List<ScreenPage> screens) { this.screens = screens; }

        public DisplaySettings getSettings() { return settings; }
        public void setSettings(DisplaySettings settings) { this.settings = settings; }
    }

    private String normalize(String ip) {
        if (ip == null) return "127.0.0.1";
        if (ip.equals("0:0:0:0:0:0:0:1") || ip.equals("::1")) return "127.0.0.1";
        if (ip.contains("%")) ip = ip.substring(0, ip.indexOf('%'));
        return ip;
    }

    @PostMapping("/displays/register")
    public String register(@RequestBody Map<String, Integer> p, HttpServletRequest r) {
        String ip = normalize(r.getRemoteAddr());
        layoutService.registerOrPing(ip,
                p.getOrDefault("width", 1920), p.getOrDefault("height", 1080));
        return ip;
    }

    @PostMapping("/displays/ping")
    public void ping(HttpServletRequest r) {
        layoutService.registerOrPing(normalize(r.getRemoteAddr()), 0, 0);
    }

    @GetMapping("/displays")
    public Collection<DisplayInfo> getDisplays() {
        return layoutService.getAllDisplays();
    }

    @GetMapping("/layout/{ip}")
    public ResponseEntity<Map<String, Object>> getLayout(@PathVariable String ip) {
        String ipNorm = normalize(ip);
        List<ScreenPage> screens = layoutService.getScreensForDisplay(ipNorm, buildService);
        DisplaySettings settings = layoutService.getSettingsForDisplay(ipNorm, buildService);

        Map<String, Object> result = new HashMap<>();
        result.put("screens", screens);
        result.put("settings", settings);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/layout/{ip}")
    public ResponseEntity<String> publishLayout(@PathVariable String ip,
                                                @RequestBody LayoutPayload payload) {
        try {
            String ipNorm = normalize(ip);

            if (payload.getScreens() != null) {
                layoutService.saveLayout(ipNorm, payload.getScreens());
            }

            if (payload.getSettings() != null) {
                layoutService.saveSettings(ipNorm, payload.getSettings());
            }

            return ResponseEntity.ok("ok");
        } catch (Exception e) {
            return ResponseEntity.status(500).body(e.getMessage());
        }
    }

    @PostMapping("/publish/{buildId}")
    public ResponseEntity<String> publishBuild(@PathVariable String buildId) {
        layoutService.setActiveBuild(buildId);
        return ResponseEntity.ok("Опубликовано");
    }
}