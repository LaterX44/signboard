package com.example.signboard.service;

public class DisplaySettings {
    private int autoSwitchMs = 30000;
    private int pdfAutoMs = 10000;
    private double navY = 50;

    public int getAutoSwitchMs() { return autoSwitchMs; }
    public void setAutoSwitchMs(int autoSwitchMs) { this.autoSwitchMs = autoSwitchMs; }
    public int getPdfAutoMs() { return pdfAutoMs; }
    public void setPdfAutoMs(int pdfAutoMs) { this.pdfAutoMs = pdfAutoMs; }
    public double getNavY() { return navY; }
    public void setNavY(double navY) { this.navY = navY; }
}