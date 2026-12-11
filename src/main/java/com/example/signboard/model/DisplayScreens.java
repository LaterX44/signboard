package com.example.signboard.model;

import com.example.signboard.service.DisplaySettings;

import java.util.List;

public class DisplayScreens {
    private String ip;
    private int width;
    private int height;
    private List<ScreenPage> screens;
    private DisplaySettings settings;

    public String getIp() { return ip; }
    public void setIp(String ip) { this.ip = ip; }
    public int getWidth() { return width; }
    public void setWidth(int width) { this.width = width; }
    public int getHeight() { return height; }
    public void setHeight(int height) { this.height = height; }
    public List<ScreenPage> getScreens() { return screens; }
    public void setScreens(List<ScreenPage> screens) { this.screens = screens; }
    public DisplaySettings getSettings() { return settings; }
    public void setSettings(DisplaySettings settings) { this.settings = settings; }
}