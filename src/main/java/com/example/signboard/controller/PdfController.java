package com.example.signboard.controller;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/pdf")
public class PdfController {

    private static final int RENDER_WIDTH = 1920; // Под Full HD
    private static final String UPLOAD_DIR = "data/uploads";

    @PostMapping("/render")
    public List<String> render(@RequestParam("file") MultipartFile file) throws IOException {
        if (file.isEmpty()) throw new IllegalArgumentException("empty file");

        List<String> urls = new ArrayList<>();

        try (PDDocument doc = PDDocument.load(file.getInputStream())) {
            PDFRenderer renderer = new PDFRenderer(doc);

            for (int i = 0; i < doc.getNumberOfPages(); i++) {
                BufferedImage img = renderer.renderImageWithDPI(i, 200);

                BufferedImage scaled = scaleToWidthOnWhite(img, RENDER_WIDTH);

                String filename = UUID.randomUUID() + ".png";
                Path path = Paths.get(UPLOAD_DIR, filename);
                Files.createDirectories(path.getParent());
                ImageIO.write(scaled, "png", path.toFile());

                urls.add("/data/uploads/" + filename);
            }
        }
        return urls;
    }

    private BufferedImage scaleToWidthOnWhite(BufferedImage src, int targetW) {
        int w = Math.min(src.getWidth(), targetW);
        int h = (int) ((double) src.getHeight() * w / src.getWidth());

        BufferedImage dst = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = dst.createGraphics();

        // Белый фон
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, w, h);

        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        g.drawImage(src, 0, 0, w, h, null);
        g.dispose();
        return dst;
    }
}