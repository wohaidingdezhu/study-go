package study;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import static org.junit.jupiter.api.Assertions.*;

class NotificationWorkerTest {
    private byte[] message(String eventId, String orderId) {
        return """
               {"eventId":%s,"orderId":%s,"type":"order.created.v1"}
               """.formatted(eventId, orderId).getBytes(StandardCharsets.UTF_8);
    }

    @ParameterizedTest
    @ValueSource(strings = {"41.9", "41.0", "\"41\"", "null", "0", "-1", "9223372036854775808"})
    void invalidIdentifiersAreRejectedBeforeTheValidEvent(String invalid) throws IOException {
        // 两个编号都必须是正整数。坏消息在进入数据库分支前即被拒绝。
        assertThrows(IOException.class, () -> NotificationWorker.decodeEvent(message(invalid, "7")));
        assertThrows(IOException.class, () -> NotificationWorker.decodeEvent(message("41", invalid)));
        var valid = NotificationWorker.decodeEvent(message("41", "7"));
        assertEquals(41, valid.eventId());
        assertEquals(7, valid.orderId());
    }
}
