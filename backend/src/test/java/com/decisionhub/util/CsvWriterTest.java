package com.decisionhub.util;

import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CsvWriterTest {

    @Test
    void quotesCommasAndQuotes() {
        assertEquals("\"a,b\"", CsvWriter.escape("a,b"));
        assertEquals("\"say \"\"hi\"\"\"", CsvWriter.escape("say \"hi\""));
    }

    @Test
    void neutralisesSpreadsheetFormulas() {
        assertEquals("'=SUM(A1)", CsvWriter.escape("=SUM(A1)"));
        assertEquals("-5", CsvWriter.escape("-5"));
    }

    @Test
    void nullBecomesEmptyAndRowsEndWithCrLf() {
        String csv = new CsvWriter().row(List.of("A", "B")).row(Arrays.asList("x", null)).toString();
        assertTrue(csv.endsWith("A,B\r\nx,\r\n"));
    }
}
