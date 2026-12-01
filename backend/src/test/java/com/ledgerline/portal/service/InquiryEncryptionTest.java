package com.ledgerline.portal.service;

import org.junit.jupiter.api.Test;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class InquiryEncryptionTest {
    private final byte[] keyBytes = new byte[32];
    private final String encodedKey = Base64.getEncoder().encodeToString(keyBytes);

    @Test
    void encryptsInquiryFieldsWithUniqueAuthenticatedPayloads() throws Exception {
        InquiryEncryption encryption = new InquiryEncryption(encodedKey);

        String first = encryption.encrypt("person@example.com");
        String second = encryption.encrypt("person@example.com");

        assertTrue(first.startsWith("v1:"));
        assertNotEquals(first, second);
        assertEquals("person@example.com", decrypt(first));
    }

    @Test
    void rejectsKeysThatAreNotExactly256Bits() {
        String shortKey = Base64.getEncoder().encodeToString(new byte[16]);

        assertThrows(IllegalStateException.class, () -> new InquiryEncryption(shortKey));
    }

    private String decrypt(String payload) throws Exception {
        byte[] encrypted = Base64.getDecoder().decode(payload.substring("v1:".length()));
        byte[] nonce = new byte[12];
        System.arraycopy(encrypted, 0, nonce, 0, nonce.length);
        byte[] ciphertext = new byte[encrypted.length - nonce.length];
        System.arraycopy(encrypted, nonce.length, ciphertext, 0, ciphertext.length);

        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(keyBytes, "AES"),
                new GCMParameterSpec(128, nonce));
        return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
    }
}
