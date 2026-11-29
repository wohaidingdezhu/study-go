import java.util.Map;
import java.util.OptionalInt;

final class StockLookup {
    // stockById 把编号对应到库存。OptionalInt 可以装着数量 0，也可以为空。
    static OptionalInt lookupStock(Map<Integer, Integer> stockById, int productId) {
        // TODO: 查出库存。商品存在时包括库存 0，商品缺失时返回空值。
        return OptionalInt.empty();
    }
}
