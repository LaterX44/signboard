package com.example.signboard.model;


import java.util.ArrayList;
import java.util.List;

public class Layout {

    private List<LayoutElement> elements = new ArrayList<>();

    public Layout(){}


    public List<LayoutElement> getElements() {
        return elements;
    }
    public void setElements(List<LayoutElement> elements) {
        this.elements = elements;
    }


}
