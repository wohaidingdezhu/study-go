package study;

import java.util.Map;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class FirstStockTest {
    @Test
    void lookupSeparatesSoldOutMissingAndInvalid() {
        var catalog = Map.of(1, new FirstStock.Product(1, "笔记本", 5),
                             2, new FirstStock.Product(2, "铅笔", 0));
        // 逐行对照图中的输出。查到 0 库存仍能拿到名字，只有查无此键才提示没有商品。
        assertEquals("笔记本，库存 5", FirstStock.describe(catalog, "1"));
        assertEquals("铅笔，库存 0", FirstStock.describe(catalog, "2"));
        assertEquals("没有这件商品", FirstStock.describe(catalog, "999"));
        assertEquals("编号格式不对", FirstStock.describe(catalog, "abc"));
        assertEquals("编号格式不对", FirstStock.describe(catalog, "0"));
    }

    @Test
    void canBuyThroughLastCopy() {
        // 顾客恰好买完库存也允许，所以判断条件里有等号。
        assertTrue(FirstStock.canBuy(5, 2));
        assertTrue(FirstStock.canBuy(5, 5));
        assertFalse(FirstStock.canBuy(5, 6));
        assertFalse(FirstStock.canBuy(5, 0));
    }
}
