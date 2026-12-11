package com.example.signboard.service;

import com.example.signboard.model.CanvasItem;
import com.example.signboard.model.DisplayInfo;
import com.example.signboard.model.DisplayScreens;
import com.example.signboard.model.ScreenPage;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class LayoutService {

    private final String DIRECT_DIR = "data/direct";
    private final Map<String, DisplayInfo> displays = new ConcurrentHashMap<>();
    private final Map<String, String> directLayouts = new ConcurrentHashMap<>();
    private volatile String activeBuildId = null;
    private final JsonMapper objectMapper = JsonMapper.builder().build();

    public LayoutService() { new File(DIRECT_DIR).mkdirs(); }

    public void registerOrPing(String ip, int width, int height) {
        if (displays.containsKey(ip)) {
            DisplayInfo info = displays.get(ip);
            info.setLastPing(System.currentTimeMillis());
            if (width > 0 && height > 0 && (info.getWidth() != width || info.getHeight() != height)) {
                info.setWidth(width);
                info.setHeight(height);
            }
        } else {
            displays.put(ip, new DisplayInfo(ip, width, height));
        }
    }

    public Collection<DisplayInfo> getAllDisplays() {
        long now = System.currentTimeMillis();
        displays.values().forEach(d -> { if (now - d.getLastPing() > 15000) d.setLastPing(0); });
        return displays.values();
    }

    public void saveLayout(String ip, String layoutJson) throws IOException {
        String safeIp = sanitize(ip);
        Files.writeString(new File(DIRECT_DIR + "/layout_" + safeIp + ".json").toPath(), layoutJson);
        directLayouts.put(ip, layoutJson);
    }

    /** ✅ Новая перегрузка — принимает уже распарсенный список экранов и сама сериализует в JSON */
    public void saveLayout(String ip, List<ScreenPage> screens) {
        try {
            String json = objectMapper.writeValueAsString(screens);
            saveLayout(ip, json);   // вызываем старый метод, который пишет в файл и кэш
        } catch (Exception e) {
            throw new RuntimeException("Ошибка сериализации экранов для IP " + ip, e);
        }
    }

    public String loadLayout(String ip) {
        if (directLayouts.containsKey(ip)) return directLayouts.get(ip);
        File f = new File(DIRECT_DIR + "/layout_" + sanitize(ip) + ".json");
        if (!f.exists()) return null;
        try {
            String j = Files.readString(f.toPath());
            directLayouts.put(ip, j);
            return j;
        } catch (IOException e) { return null; }
    }

    public void setActiveBuild(String buildId) { this.activeBuildId = buildId; }
    public String getActiveBuildId() { return activeBuildId; }


    public List<ScreenPage> getScreensForDisplay(String ip, BuildService buildService) {
        if (activeBuildId != null) {
            try {
                DisplayScreens ds = buildService.loadDisplayScreens(activeBuildId, ip);
                if (ds != null && ds.getScreens() != null && !ds.getScreens().isEmpty()) {
                    return ds.getScreens();
                }
            } catch (Exception e) {
                System.err.println("Ошибка сборки: " + e.getMessage());
            }
        }
        // fallback: прямой макет
        String j = loadLayout(ip);
        if (j != null && !j.isEmpty() && !j.equals("[]")) {
            try {
                ScreenPage[] arr = objectMapper.readValue(j, ScreenPage[].class);
                List<ScreenPage> list = new ArrayList<>();
                for (ScreenPage p : arr) list.add(p);
                return list;
            } catch (Exception ignored) {}
        }
        return new ArrayList<>();
    }
    public DisplaySettings getSettingsForDisplay(String ip, BuildService buildService) {
        if (activeBuildId != null) {
            try {
                DisplayScreens ds = buildService.loadDisplayScreens(activeBuildId, ip);
                if (ds != null && ds.getSettings() != null) {
                    return ds.getSettings();
                }
            } catch (Exception e) {
                System.err.println("Ошибка загрузки settings из сборки: " + e.getMessage());
            }
        }
        return getSettings(ip);
    }



    private String sanitize(String ip) { return ip.replace(".", "_").replace(":", "_").replace("%", "_"); }


    private final Map<String, DisplaySettings> displaySettings = new ConcurrentHashMap<>();

    public void saveSettings(String ip, DisplaySettings settings) {
        displaySettings.put(ip, settings);
    }

    public DisplaySettings getSettings(String ip) {
        return displaySettings.getOrDefault(ip, new DisplaySettings());
    }


}