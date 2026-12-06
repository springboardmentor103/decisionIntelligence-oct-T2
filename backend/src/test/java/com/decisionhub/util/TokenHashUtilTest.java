package com.decisionhub.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

class TokenHashUtilTest {

    @Test
    void hashesKnownValueCorrectly() {
        // Well-known SHA-256 test vector for "abc"
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
                TokenHashUtil.sha256Hex("abc"));
    }

    @Test
    void sameInputGivesSameHashAndDifferentInputDiffers() {
        assertEquals(TokenHashUtil.sha256Hex("token-1"), TokenHashUtil.sha256Hex("token-1"));
        assertNotEquals(TokenHashUtil.sha256Hex("token-1"), TokenHashUtil.sha256Hex("token-2"));
    }

    @Test
    void hashIs64HexCharacters() {
        assertEquals(64, TokenHashUtil.sha256Hex("anything").length());
    }
}
