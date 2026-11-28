import java.util.HashMap;
import java.util.List;
import java.util.Map;

final class CartCheckTest {
    public static void main(String[] args) {
        check("一行买光", true, new CartCheck.Line(1, 5));
        check("另一商品独立计数", true, new CartCheck.Line(1, 4), new CartCheck.Line(2, 2));
        check("隔行同款恰好够", true, new CartCheck.Line(1, 2), new CartCheck.Line(2, 1), new CartCheck.Line(1, 3));
        check("隔行同款多一件", false, new CartCheck.Line(1, 2), new CartCheck.Line(2, 1), new CartCheck.Line(1, 4));
        check("商品缺失", false, new CartCheck.Line(999, 1));
        check("商品售罄", false, new CartCheck.Line(3, 1));
        check("空车", false);
        check("数量为零", false, new CartCheck.Line(1, 0));
        check("数量为负", false, new CartCheck.Line(1, 1), new CartCheck.Line(2, -1));
        check("编号无效", false, new CartCheck.Line(0, 1));
        check("大数量累加越界", false, new CartCheck.Line(4, Integer.MAX_VALUE), new CartCheck.Line(4, 1));
        System.out.println("购物车预检用例通过");
    }

    private static void check(String name, boolean expected, CartCheck.Line... lines) {
        // 每个用例得到一份可写库存，另外留一份原值来检查预检是否意外扣了库存。
        var before = Map.of(0, 5, 1, 5, 2, 2, 3, 0, 4, Integer.MAX_VALUE);
        var stock = new HashMap<>(before);
        boolean actual = CartCheck.canFulfill(stock, List.of(lines));
        assert actual == expected : name + "：得到 " + actual + "，预期 " + expected;
        assert stock.equals(before) : name + "：预检改动了原库存 " + stock;
    }
}
