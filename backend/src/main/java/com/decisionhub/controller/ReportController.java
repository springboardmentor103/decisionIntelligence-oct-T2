package com.decisionhub.controller;

import com.decisionhub.exception.BadRequestException;
import com.decisionhub.service.ReportService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;

/** Downloads: GET /api/reports/{decisions|polls|communities|voting}/{csv|xlsx|pdf} */
@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private static final MediaType XLSX = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/{type}/{format}")
    public ResponseEntity<byte[]> download(Authentication authentication, @PathVariable String type, @PathVariable String format) {
        String email = authentication.getName();
        String f = format == null ? "" : format.toLowerCase();
        byte[] body;
        MediaType mediaType;
        switch (f) {
            case "csv" -> {
                body = reportService.csv(email, type).getBytes(StandardCharsets.UTF_8);
                mediaType = new MediaType("text", "csv", StandardCharsets.UTF_8);
            }
            case "xlsx" -> {
                body = reportService.xlsx(email, type);
                mediaType = XLSX;
            }
            case "pdf" -> {
                body = reportService.pdf(email, type);
                mediaType = MediaType.APPLICATION_PDF;
            }
            default -> throw new BadRequestException("Report format must be csv, xlsx or pdf");
        }
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(type + "-report." + f).build().toString())
                .body(body);
    }
}
