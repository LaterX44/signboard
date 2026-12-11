package com.example.signboard.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String path = System.getProperty("user.dir") + "/data/uploads/";

        // Старый маппинг (для обычных картинок)
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:" + path);

        // Новый маппинг для PDF, чтобы работал путь /data/uploads/
        registry.addResourceHandler("/data/uploads/**")
                .addResourceLocations("file:" + path);
    }
}