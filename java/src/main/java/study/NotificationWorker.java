package study;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.MapperFeature;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.rabbitmq.client.Channel;
import com.rabbitmq.client.ConnectionFactory;
import com.rabbitmq.client.Delivery;

import java.io.IOException;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.concurrent.CountDownLatch;

// 消费者从消息队列接收“订单已创建”事件，独立写入通知数据库，使下单与通知处理可以异步推进。
public class NotificationWorker {
    private static final String QUEUE = "order.created";
    // eventId 是去重键。把 41.9 截断成 41 会占用另一条事件的编号。
    private static final ObjectMapper JSON = JsonMapper.builder()
            .disable(DeserializationFeature.ACCEPT_FLOAT_AS_INT)
            .disable(MapperFeature.ALLOW_COERCION_OF_SCALARS)
            .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
            .build();

    // 字段与 Go relay 发布的 JSON 一一对应，两种语言通过这个约定协作。
    record OrderCreated(long eventId, String type, long orderId) {}

    static OrderCreated decodeEvent(byte[] body) throws IOException {
        var event = JSON.readValue(body, OrderCreated.class);
        if (event == null || event.eventId() < 1 || event.orderId() < 1
                || !"order.created.v1".equals(event.type())) {
            throw new IOException("invalid order.created.v1 event");
        }
        return event;
    }

    public static void main(String[] args) throws Exception {
        var factory = new ConnectionFactory();
        factory.setUri(environment("RABBITMQ_URL"));
        factory.setConnectionTimeout(5000);
        // 连接断开时让进程退出，由 Compose 重新启动并连接。
        factory.setAutomaticRecoveryEnabled(false);

        String database = environment("NOTIFICATIONS_JDBC_URL");
        String user = environment("NOTIFICATIONS_DB_USER");
        String password = environment("NOTIFICATIONS_DB_PASSWORD");
        try (var connection = factory.newConnection("java-notifications");
             var channel = connection.createChannel()) {
            var stopped = new CountDownLatch(1);
            channel.addShutdownListener(reason -> stopped.countDown());
            // 队列由 Go relay 声明，passive 只检查它是否存在。
            channel.queueDeclarePassive(QUEUE);
            // 每次最多 1 条未确认消息。basicConsume 的第二个参数 false 表示手动确认。
            // 预取数量限制待处理工作，消费者慢下来时，更多消息继续留在队列等待。
            channel.basicQos(1);
            channel.basicConsume(QUEUE, false,
                    (tag, delivery) -> process(channel, delivery, database, user, password),
                    tag -> stopped.countDown());
            System.out.println("Listening for " + QUEUE);
            stopped.await();
            throw new IllegalStateException("RabbitMQ consumer stopped");
        }
    }

    private static void process(Channel channel, Delivery delivery, String database,
                                String user, String password) throws IOException {
        // tag 标识当前 channel 上的一次投递，用来 ACK 或拒绝。eventId 才是业务去重的依据。
        long tag = delivery.getEnvelope().getDeliveryTag();
        OrderCreated event;
        try {
            event = decodeEvent(delivery.getBody());
        } catch (IOException e) {
            // 消息格式错了，重复投递也不会修好。false 告诉 RabbitMQ 把它转入死信流程。
            System.err.println("Rejecting invalid event: " + e.getMessage());
            channel.basicReject(tag, false);
            return;
        }

        int inserted;
        try (var connection = DriverManager.getConnection(database, user, password);
             var statement = connection.prepareStatement("""
                     INSERT INTO order_notifications (event_id, order_id)
                     VALUES (?, ?)
                     ON CONFLICT (event_id) DO NOTHING
                     """)) {
            // JDBC 用 ? 绑定参数。唯一主键配合 ON CONFLICT 使相同事件只落库一次。
            // 这是消费幂等。同一个 eventId 多次到达时，数据库仍只保留一条通知记录。
            statement.setLong(1, event.eventId());
            statement.setLong(2, event.orderId());
            // 连接默认自动提交，这条写入执行成功时就提交了。
            inserted = statement.executeUpdate();
        } catch (SQLException e) {
            // 数据库故障可能恢复，短暂等待后用 true 要求重新入队。
            System.err.println("Retrying event " + event.eventId() + ": SQLSTATE " + e.getSQLState());
            try {
                Thread.sleep(1000);
            } catch (InterruptedException interrupted) {
                Thread.currentThread().interrupt();
                channel.abort();
                return;
            }
            channel.basicReject(tag, true);
            return;
        }

        // ACK（acknowledgement）确认当前投递已处理，RabbitMQ 收到确认后可移除对应消息。
        // 先落库再 ACK。若两者之间断线，消息可以重投，数据库会识别重复事件。
        channel.basicAck(tag, false);
        System.out.printf("%s event %d for order %d%n",
                inserted == 1 ? "Processed" : "Ignored duplicate", event.eventId(), event.orderId());
    }

    private static String environment(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(name + " is required");
        }
        return value;
    }
}
