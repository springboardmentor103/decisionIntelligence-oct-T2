package com.decisionhub.util;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** Writes a simple table PDF (A4 landscape, built-in Helvetica font) with no extra library. */
public final class PdfWriter {

    private static final int PAGE_W = 842;
    private static final int PAGE_H = 595;
    private static final int MARGIN = 40;
    private static final int ROW_H = 16;
    private static final int FONT = 9;

    private PdfWriter() {
    }

    public static byte[] write(ReportTable table) {
        int cols = Math.max(1, table.headers().size());
        int colWidth = (PAGE_W - 2 * MARGIN) / cols;
        int maxChars = Math.max(4, colWidth / 5);          // Helvetica 9pt is about 4.5pt per character
        int rowsPerPage = (PAGE_H - 2 * MARGIN - 50) / ROW_H;

        List<String> contents = new ArrayList<>();
        int total = table.rows().size();
        int pages = Math.max(1, (int) Math.ceil(total / (double) rowsPerPage));
        for (int p = 0; p < pages; p++) {
            StringBuilder s = new StringBuilder();
            int y = PAGE_H - MARGIN;
            text(s, "F2", 14, MARGIN, y, table.title());
            text(s, "F1", 8, MARGIN, y - 14, "Rows: " + total + "   Page " + (p + 1) + " of " + pages);
            y -= 38;
            for (int c = 0; c < cols; c++) {
                text(s, "F2", FONT, MARGIN + c * colWidth, y, cut(table.headers().get(c), maxChars));
            }
            s.append("0.6 w ").append(MARGIN).append(' ').append(y - 4).append(" m ").append(PAGE_W - MARGIN).append(' ').append(y - 4).append(" l S\n");
            y -= ROW_H;
            for (int r = p * rowsPerPage; r < Math.min(total, (p + 1) * rowsPerPage); r++) {
                List<Object> row = table.rows().get(r);
                for (int c = 0; c < cols && c < row.size(); c++) {
                    Object v = row.get(c);
                    text(s, "F1", FONT, MARGIN + c * colWidth, y, cut(v == null ? "" : v.toString(), maxChars));
                }
                y -= ROW_H;
            }
            contents.add(s.toString());
        }

        // objects: 1 catalog, 2 pages, 3 font F1, 4 font F2, then (page, content) pairs
        List<String> objects = new ArrayList<>();
        objects.add("<< /Type /Catalog /Pages 2 0 R >>");
        StringBuilder kids = new StringBuilder();
        for (int p = 0; p < pages; p++) {
            kids.append(5 + 2 * p).append(" 0 R ");
        }
        objects.add("<< /Type /Pages /Kids [" + kids + "] /Count " + pages + " >>");
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
        for (int p = 0; p < pages; p++) {
            objects.add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + PAGE_W + " " + PAGE_H + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + (6 + 2 * p) + " 0 R >>");
            byte[] data = contents.get(p).getBytes(StandardCharsets.ISO_8859_1);
            objects.add("<< /Length " + data.length + " >>\nstream\n" + contents.get(p) + "endstream");
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        write(out, "%PDF-1.4\n");
        int[] offsets = new int[objects.size()];
        for (int i = 0; i < objects.size(); i++) {
            offsets[i] = out.size();
            write(out, (i + 1) + " 0 obj\n" + objects.get(i) + "\nendobj\n");
        }
        int xref = out.size();
        StringBuilder x = new StringBuilder("xref\n0 " + (objects.size() + 1) + "\n0000000000 65535 f \n");
        for (int off : offsets) {
            x.append(String.format("%010d 00000 n \n", off));
        }
        x.append("trailer\n<< /Size ").append(objects.size() + 1).append(" /Root 1 0 R >>\nstartxref\n").append(xref).append("\n%%EOF\n");
        write(out, x.toString());
        return out.toByteArray();
    }

    private static void text(StringBuilder s, String font, int size, int x, int y, String value) {
        s.append("BT /").append(font).append(' ').append(size).append(" Tf ").append(x).append(' ').append(y).append(" Td (")
                .append(escape(value)).append(") Tj ET\n");
    }

    static String cut(String value, int max) {
        String single = value.replace('\n', ' ').replace('\r', ' ');
        return single.length() <= max ? single : single.substring(0, Math.max(1, max - 2)) + "..";
    }

    /** Keeps the text inside the PDF string: escapes ( ) \ and replaces characters Helvetica/WinAnsi cannot show. */
    static String escape(String value) {
        StringBuilder out = new StringBuilder();
        for (char ch : value.toCharArray()) {
            if (ch == '(' || ch == ')' || ch == '\\') {
                out.append('\\').append(ch);
            } else if (ch >= 32 && ch < 127) {
                out.append(ch);
            } else {
                out.append('?');
            }
        }
        return out.toString();
    }

    private static void write(ByteArrayOutputStream out, String s) {
        byte[] b = s.getBytes(StandardCharsets.ISO_8859_1);
        out.write(b, 0, b.length);
    }
}
