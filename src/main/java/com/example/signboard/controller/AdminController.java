package com.example.signboard.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class AdminController {

    @GetMapping("/admin")
    public String admin() {
        return "admin";
    }

    @GetMapping("/display")
    public String display() {
        return "display";
    }

    @GetMapping("/")
    public String index() {
        return "display";
    }
}