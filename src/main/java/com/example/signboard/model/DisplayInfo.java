package com.example.signboard.model;

public class DisplayInfo {
    private String ip;
    private int width;
    private int height;
    private long lastPing;

    public DisplayInfo(String ip, int width, int height) {
        this.ip = ip;
        this.width = width;
        this.height = height;
        this.lastPing = System.currentTimeMillis();
    }

    public String getIp() { return ip; }
    public void setIp(String ip) { this.ip = ip; }

    public int getWidth() { return width; }
    public void setWidth(int width) { this.width = width; }

    public int getHeight() { return height; }
    public void setHeight(int height) { this.height = height; }

    public long getLastPing() { return lastPing; }
    public void setLastPing(long lastPing) { this.lastPing = lastPing; }
}