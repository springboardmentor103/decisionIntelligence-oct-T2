package com.decisionhub.util;

import java.util.ArrayList;
import java.util.List;

/** A simple table (title, header row, data rows) that can be written as CSV, Excel or PDF. */
public record ReportTable(String title, List<String> headers, List<List<Object>> rows) {

    public ReportTable(String title, List<String> headers) {
        this(title, headers, new ArrayList<>());
    }

    public ReportTable add(Object... cells) {
        rows.add(java.util.Arrays.asList(cells));
        return this;
    }

    public String toCsv() {
        CsvWriter csv = new CsvWriter().row(headers);
        for (List<Object> row : rows) {
            csv.row(row);
        }
        return csv.toString();
    }
}
