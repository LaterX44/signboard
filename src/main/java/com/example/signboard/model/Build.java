package com.example.signboard.model;

import java.util.List;
import java.util.Map;

public class Build {
    private String id;
    private String name;
    private long createdAt;
    private long updatedAt;
    private List<ScreenLayout> screens;
    private Map<String, Object> settings;


    public Build() {}

    public Build(String id, String name) {
        this.id = id;
        this.name = name;
        this.createdAt = System.currentTimeMillis();
        this.updatedAt = this.createdAt;
    }

    // Геттеры и сеттеры
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public long getCreatedAt() { return createdAt; }
    public void setCreatedAt(long createdAt) { this.createdAt = createdAt; }

    public long getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(long updatedAt) { this.updatedAt = updatedAt; }

    public List<ScreenLayout> getScreens() { return screens; }
    public void setScreens(List<ScreenLayout> screens) { this.screens = screens; }

    public Map<String, Object> getSettings() { return settings; }
    public void setSettings(Map<String, Object> settings) { this.settings = settings; }
}