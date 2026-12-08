package com.decisionhub.util;

import org.junit.jupiter.api.Test;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ReportWritersTest {

    private static ReportTable sample() {
        return new ReportTable("My decisions", java.util.List.of("Title", "Options"))
                .add("Laptop <fast> & \"cheap\"", 3)
                .add("=HYPERLINK(\"http://evil\")", 1)
                .add(null, 2);
    }

    private static Map<String, String> unzip(byte[] data) throws IOException {
        Map<String, String> files = new HashMap<>();
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(data))) {
            for (ZipEntry e = zip.getNextEntry(); e != null; e = zip.getNextEntry()) {
                files.put(e.getName(), new String(zip.readAllBytes(), StandardCharsets.UTF_8));
            }
        }
        return files;
    }

    @Test
    void xlsxContainsTheRequiredPartsAndData() throws IOException {
        Map<String, String> files = unzip(XlsxWriter.write(sample()));

        assertTrue(files.containsKey("[Content_Types].xml"));
        assertTrue(files.containsKey("xl/workbook.xml"));
        String sheet = files.get("xl/worksheets/sheet1.xml");
        assertTrue(sheet.contains("Title"));
        assertTrue(sheet.contains("Laptop &lt;fast&gt; &amp; &quot;cheap&quot;"));   // XML-escaped
        assertTrue(sheet.contains("<v>3</v>"));                                        // numbers stay numbers
    }

    @Test
    void xlsxStoresUserTextAsTextNeverAsFormula() throws IOException {
        String sheet = unzip(XlsxWriter.write(sample())).get("xl/worksheets/sheet1.xml");
        assertFalse(sheet.contains("<f>"));
        assertTrue(sheet.contains("t=\"inlineStr\""));
    }

    @Test
    void xlsxColumnLettersFollowExcelNaming() {
        assertEquals("A", XlsxWriter.column(0));
        assertEquals("Z", XlsxWriter.column(25));
        assertEquals("AA", XlsxWriter.column(26));
        assertEquals("AB", XlsxWriter.column(27));
    }

    @Test
    void xlsxSheetNameIsShortAndSafe() {
        assertEquals("Report", XlsxWriter.sheetName(" "));
        assertEquals(31, XlsxWriter.sheetName("x".repeat(60)).length());
        assertFalse(XlsxWriter.sheetName("a/b:c").matches(".*[/:].*"));
    }

    @Test
    void pdfIsAValidLookingFileWithTheText() {
        byte[] pdf = PdfWriter.write(sample());
        String text = new String(pdf, StandardCharsets.ISO_8859_1);

        assertTrue(text.startsWith("%PDF-1.4"));
        assertTrue(text.contains("My decisions"));
        assertTrue(text.contains("%%EOF"));
    }

    @Test
    void pdfEscapesBracketsAndBackslashes() {
        assertEquals("a\\(b\\)\\\\c", PdfWriter.escape("a(b)\\c"));
        assertEquals("caf?", PdfWriter.escape("café"));
    }

    @Test
    void pdfCutsLongCellsAndUsesMorePagesForManyRows() {
        assertEquals("abcdefgh..", PdfWriter.cut("abcdefghijkl", 10));
        ReportTable big = new ReportTable("Big", java.util.List.of("A"));
        for (int i = 0; i < 100; i++) {
            big.add("row " + i);
        }
        String text = new String(PdfWriter.write(big), StandardCharsets.ISO_8859_1);
        assertTrue(text.contains("/Count 3") || text.contains("/Count 4"));
    }

    @Test
    void reportTableMakesCsv() {
        String csv = sample().toCsv();
        assertTrue(csv.contains("Title,Options"));
        assertTrue(csv.contains("'=HYPERLINK"));   // CsvWriter neutralises formulas
    }
}
