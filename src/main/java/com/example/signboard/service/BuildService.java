package com.example.signboard.service;

import com.example.signboard.model.Build;
import com.example.signboard.model.DisplayScreens;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class BuildService {

    private final String DIR = "data/builds";
    private final JsonMapper om = JsonMapper.builder().build();

    public BuildService() { new File(DIR).mkdirs(); }

    public Build createBuild(String name) throws IOException {
        String id = String.valueOf(System.currentTimeMillis());
        Build b = new Build(id, name);
        Files.createDirectories(Paths.get(DIR, id, "screens"));
        Files.createDirectories(Paths.get(DIR, id, "assets"));
        saveMeta(b);
        return b;
    }

    public List<Build> getAllBuilds() {
        File[] dirs = new File(DIR).listFiles(File::isDirectory);
        if (dirs == null) return new ArrayList<>();
        return Arrays.stream(dirs)
                .map(d -> { try { return loadMeta(d.getName()); } catch (Exception e) { return null; } })
                .filter(Objects::nonNull)
                .sorted(Comparator.comparingLong(Build::getUpdatedAt).reversed())
                .collect(Collectors.toList());
    }

    public Build getBuild(String id) throws IOException { return loadMeta(id); }

    public void deleteBuild(String id) throws IOException {
        Path p = Paths.get(DIR, id);
        if (!Files.exists(p)) return;
        Files.walk(p).sorted(Comparator.reverseOrder()).map(Path::toFile).forEach(File::delete);
    }

    // ✅ НОВЫЕ методы (вместо ScreenLayout)
    public void saveDisplayScreens(String buildId, DisplayScreens ds) throws IOException {
        Path p = Paths.get(DIR, buildId, "screens", sanitize(ds.getIp()) + ".json");
        om.writeValue(p.toFile(), ds);
        Build b = loadMeta(buildId);
        b.setUpdatedAt(System.currentTimeMillis());
        saveMeta(b);
    }

    public DisplayScreens loadDisplayScreens(String buildId, String ip) throws IOException {
        Path p = Paths.get(DIR, buildId, "screens", sanitize(ip) + ".json");
        if (!Files.exists(p)) return null;
        return om.readValue(p.toFile(), DisplayScreens.class);
    }

    public List<DisplayScreens> getAllDisplayScreens(String buildId) throws IOException {
        Path d = Paths.get(DIR, buildId, "screens");
        if (!Files.exists(d)) return new ArrayList<>();
        File[] files = d.toFile().listFiles((dir, n) -> n.endsWith(".json"));
        if (files == null) return new ArrayList<>();
        List<DisplayScreens> res = new ArrayList<>();
        for (File f : files) {
            try { res.add(om.readValue(f, DisplayScreens.class)); } catch (Exception ignored) {}
        }
        return res;
    }

    public String saveAsset(String buildId, byte[] data, String origName) throws IOException {
        String ext = origName != null && origName.contains(".") ? origName.substring(origName.lastIndexOf(".")) : "";
        String name = UUID.randomUUID() + ext;
        Files.write(Paths.get(DIR, buildId, "assets", name), data);
        return name;
    }

    public Path getAssetPath(String buildId, String filename) {
        return Paths.get(DIR, buildId, "assets", filename);
    }

    private void saveMeta(Build b) throws IOException {
        om.writeValue(Paths.get(DIR, b.getId(), "meta.json").toFile(), b);
    }

    private Build loadMeta(String id) throws IOException {
        return om.readValue(Paths.get(DIR, id, "meta.json").toFile(), Build.class);
    }

    private String sanitize(String ip) { return ip.replace(".", "_").replace(":", "_").replace("%", "_"); }






}