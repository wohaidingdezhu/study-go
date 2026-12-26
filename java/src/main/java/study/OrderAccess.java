package study;

// 与 labs/access/main.go 对照。只演示认证之后的权限判断，不启动第二个服务。
// 在仓库根目录运行 java java/src/main/java/study/OrderAccess.java
public class OrderAccess {
    // 实际服务从已验证的身份和服务端账号记录构造用户，不接收网页自报的角色。
    enum Role { CUSTOMER, STAFF }
    record User(String name, Role role) {}
    record Order(int id, String owner) {}

    static int readStatus(User user, Order order) {
        // null 在这个小例子中表示没有可用身份。
        if (user == null) return 401;
        // Java 比较字符串内容用 equals。顾客只能看自己的订单，店员可以查单。
        boolean owner = order.owner().equals(user.name());
        if (!owner && user.role() != Role.STAFF) return 403;
        return 200;
    }

    public static void main(String[] args) {
        Order order = new Order(101, "alice");
        System.out.println("未登录 " + readStatus(null, order));
        System.out.println("小林 " + readStatus(new User("alice", Role.CUSTOMER), order));
        System.out.println("小周 " + readStatus(new User("bob", Role.CUSTOMER), order));
        System.out.println("店员 " + readStatus(new User("clerk", Role.STAFF), order));
    }
}
