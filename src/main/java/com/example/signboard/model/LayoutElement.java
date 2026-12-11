package com.example.signboard.model;

public class LayoutElement {

    private String id;
    private String type;
    private String src;

    private int x;
    private int y;

    private int width;
    private int heigth;
    private int angle;

    public LayoutElement(String id, String type, String src, int x, int y, int width, int height, int angle) {
        this.id = id;
        this.type = type;
        this.src = src;
        this.x = x;
        this.y = y;
        this.width = width;
        this.heigth = height;
        this.angle = angle;
    }


    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getSrc() {
        return src;
    }

    public void setSrc(String src) {
        this.src = src;
    }

    public int getX() {
        return x;
    }

    public void setX(int x) {
        this.x = x;
    }

    public int getY() {
        return y;
    }

    public void setY(int y) {
        this.y = y;
    }

    public int getWidth() {
        return width;
    }

    public void setWidth(int width) {
        this.width = width;
    }

    public int getHeigth() {
        return heigth;
    }

    public void setHeigth(int heigth) {
        this.heigth = heigth;
    }

    public int getAngle() {
        return angle;
    }

    public void setAngle(int angle) {
        this.angle = angle;
    }
}



