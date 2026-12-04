package com.wehotel.ledger.iam.auth;

import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class TotpVerifierTest {

    /** RFC 6238 附录 B 的 SHA1 测试密钥（ASCII "12345678901234567890" 的 Base32）。 */
    private static final String RFC_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

    private final TotpVerifier verifier = new TotpVerifier();

    @Test
    void matchesRfc6238Vectors() {
        assertThat(verifier.generate(RFC_SECRET, Instant.ofEpochSecond(59))).isEqualTo("287082");
        assertThat(verifier.generate(RFC_SECRET, Instant.ofEpochSecond(1111111109))).isEqualTo("081804");
        assertThat(verifier.generate(RFC_SECRET, Instant.ofEpochSecond(1234567890))).isEqualTo("005924");
        assertThat(verifier.generate(RFC_SECRET, Instant.ofEpochSecond(2000000000))).isEqualTo("279037");
    }

    @Test
    void acceptsAdjacentTimeStepWithinWindow() {
        String code = verifier.generate(RFC_SECRET, Instant.ofEpochSecond(59));

        assertThat(verifier.verify(RFC_SECRET, code, Instant.ofEpochSecond(59))).isTrue();
        assertThat(verifier.verify(RFC_SECRET, code, Instant.ofEpochSecond(89))).isTrue();
    }

    @Test
    void rejectsCodeOutsideWindow() {
        String code = verifier.generate(RFC_SECRET, Instant.ofEpochSecond(59));

        assertThat(verifier.verify(RFC_SECRET, code, Instant.ofEpochSecond(149))).isFalse();
    }

    @Test
    void rejectsMalformedInput() {
        Instant now = Instant.ofEpochSecond(59);

        assertThat(verifier.verify(RFC_SECRET, "12345", now)).isFalse();
        assertThat(verifier.verify(RFC_SECRET, "abcdef", now)).isFalse();
        assertThat(verifier.verify(RFC_SECRET, null, now)).isFalse();
        assertThat(verifier.verify(null, "123456", now)).isFalse();
        assertThat(verifier.verify("not-base32!", "123456", now)).isFalse();
    }

    @Test
    void randomSecretIsBase32AndVerifiable() {
        String secret = TotpVerifier.randomSecret();
        Instant at = Instant.ofEpochSecond(1700000000);

        assertThat(secret).matches("[A-Z2-7]+");
        assertThat(verifier.verify(secret, verifier.generate(secret, at), at)).isTrue();
    }
}
