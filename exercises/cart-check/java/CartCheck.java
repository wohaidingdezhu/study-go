import java.util.List;
import java.util.Map;

final class CartCheck {
    // record 的两个分量对应购物车中的商品编号和本行购买数量。
    record Line(int productId, int quantity) {}

    static boolean canFulfill(Map<Integer, Integer> stock, List<Line> lines) {
        // TODO：检查整车是否买得齐。其他购物车仍需要使用传入的这份库存。
        return false;
    }
}
