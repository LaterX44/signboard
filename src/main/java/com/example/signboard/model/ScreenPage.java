package com.example.signboard.model;

import java.util.List;

public class ScreenPage {
    private String name;
    private int duration = 30;
    private List<CanvasItem> items;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public int getDuration() { return duration; }
    public void setDuration(int duration) { this.duration = duration; }

    public List<CanvasItem> getItems() { return items; }
    public void setItems(List<CanvasItem> items) { this.items = items; }
}