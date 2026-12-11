package com.example.signboard.model;

import java.util.Map;

public class CanvasItem {
    private String type;
    private String style;
    private Map<String, String> dataset;
    private String content;

    public CanvasItem() {}

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getStyle() { return style; }
    public void setStyle(String style) { this.style = style; }

    public Map<String, String> getDataset() { return dataset; }
    public void setDataset(Map<String, String> dataset) { this.dataset = dataset; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
}