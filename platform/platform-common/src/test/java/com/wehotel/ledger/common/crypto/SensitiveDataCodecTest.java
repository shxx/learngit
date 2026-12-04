package com.wehotel.ledger.common.crypto;

import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SensitiveDataCodecTest {

    private static final String KEY = Base64.getEncoder()
            .encodeToString("0123456789abcdef".getBytes());

    private final SensitiveDataCodec codec = new SensitiveDataCodec(KEY);

    @Test
    void encryptsAndDecryptsRoundTrip() {
        String plaintext = "6222021234567890123";

        String encrypted = codec.encrypt(plaintext);

        assertThat(encrypted).startsWith("enc:v1:").isNotEqualTo(plaintext);
        assertThat(codec.decrypt(encrypted)).isEqualTo(plaintext);
    }

    @Test
    void usesRandomIvSoCiphertextDiffersPerCall() {
        String first = codec.encrypt("13800000000");
        String second = codec.encrypt("13800000000");

        assertThat(first).isNotEqualTo(second);
        assertThat(codec.decrypt(first)).isEqualTo(codec.decrypt(second));
    }

    @Test
    void rejectsTamperedCiphertext() {
        String encrypted = codec.encrypt("310101199001011234");
        byte[] raw = Base64.getDecoder().decode(encrypted.substring("enc:v1:".length()));
        raw[raw.length - 1] ^= 0x01;
        String tampered = "enc:v1:" + Base64.getEncoder().encodeToString(raw);

        assertThatThrownBy(() -> codec.decrypt(tampered))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void passesThroughBlankAndPlainValues() {
        assertThat(codec.encrypt(null)).isNull();
        assertThat(codec.encrypt("")).isEmpty();
        assertThat(codec.decrypt("plain-value")).isEqualTo("plain-value");
        assertThat(codec.decrypt(null)).isNull();
    }

    @Test
    void rejectsInvalidAesKeyLength() {
        String tooShort = Base64.getEncoder().encodeToString("short".getBytes());

        assertThatThrownBy(() -> new SensitiveDataCodec(tooShort))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
