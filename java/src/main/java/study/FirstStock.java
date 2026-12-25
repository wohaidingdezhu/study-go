package study;

import java.util.List; // 按顺序放商品。
import java.util.Map;  // 按编号找商品。

// 从仓库根目录执行 java java/src/main/java/study/FirstStock.java。
// 用 JDK 21 直接运行，只用 Java 自带的工具。可对照 go/cmd/first-stock/main.go。
public class FirstStock {
    // 第 5 步：record 描述一组相关的数据。Java 会生成 name()、stock() 等读取方法。
    record Product(int id, String name, int stock) {}

    // 第 4 步：static 表示可直接在本类的 main 中调用，boolean 表示结果只有真和假。
    static boolean canBuy(int stock, int quantity) {
        return quantity > 0 && stock >= quantity;
    }

    // 第 8 步：把编号文字转成整数。只在转换失败时处理数字格式异常。
    static String describe(Map<Integer, Product> catalog, String text) {
        int id;
        try {
            id = Integer.parseInt(text);
        } catch (NumberFormatException error) {
            return "编号格式不对";
        }
        if (id <= 0) {
            return "编号格式不对";
        }

        // 第 7 步：本例的 Map.of 不允许空值，所以 get 返回 null 就是没有这个键。
        Product item = catalog.get(id);
        if (item == null) {
            return "没有这件商品";
        }
        return item.name() + "，库存 " + item.stock();
    }

    // 实际运行从 main 开始，遇到方法调用再去上面找对应定义。
    public static void main(String[] args) {
        // 第 2 步：先写类型，再写变量名和初始值。
        String name = "笔记本";
        int stock = 5;
        boolean available = stock > 0;
        System.out.println(name + " " + stock + " " + available);

        // 第 3 步：只进入与条件相符的那一组大括号。
        if (available) {
            System.out.println("有货");
        } else {
            System.out.println("已售罄");
        }

        // 第 4 步：同一条规则，三种不同的购买数量。
        System.out.println(canBuy(stock, 2) + " " + canBuy(stock, 6) + " " + canBuy(stock, 0));

        // 第 5 步：用 new 创建两个商品对象。参数顺序与 record 的字段顺序一致。
        Product book = new Product(1, name, stock);
        Product pen = new Product(2, "铅笔", 0);

        // 第 6 步：每次循环，item 代表列表里的下一件商品。
        List<Product> items = List.of(book, pen);
        int total = 0;
        for (Product item : items) {
            total += item.stock();
        }
        System.out.println("库存合计 " + total);

        // 第 7、8 步：Map.of 交替接收编号和商品。每轮查询一个编号字符串。
        Map<Integer, Product> catalog = Map.of(1, book, 2, pen);
        for (String text : List.of("1", "2", "999", "abc")) {
            System.out.println(text + " " + describe(catalog, text));
        }
    }
}
