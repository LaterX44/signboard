package com.example.signboard.model;

import java.util.List;

public class ScreenLayout {
    private String ip;
    private int width;
    private int height;
    private List<CanvasItem> elements;

    public ScreenLayout() {}

    public ScreenLayout(String ip, int width, int height) {
        this.ip = ip;
        this.width = width;
        this.height = height;
    }

    public String getIp() { return ip; }
    public void setIp(String ip) { this.ip = ip; }
    public int getWidth() { return width; }
    public void setWidth(int width) { this.width = width; }
    public int getHeight() { return height; }
    public void setHeight(int height) { this.height = height; }
    public List<CanvasItem> getElements() { return elements; }
    public void setElements(List<CanvasItem> elements) { this.elements = elements; }
}