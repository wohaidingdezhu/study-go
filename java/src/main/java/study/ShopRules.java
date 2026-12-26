package study;

import java.util.List;
import java.util.Map;
import java.util.Set;

// 纯 JDK 21 示例。运行 java java/src/main/java/study/ShopRules.java。
public class ShopRules {
    static final class Inventory {
        private int stock; // 由对象自己维护库存，调用者通过 sell 修改。

        Inventory(int stock) {
            if (stock < 0) throw new IllegalArgumentException("库存不能为负");
            this.stock = stock;
        }

        boolean sell(int quantity) {
            if (quantity <= 0 || quantity > stock) return false;
            stock -= quantity;
            return true;
        }

        int available() {
            return stock;
        }
    }

    // 普通结账规则与会员规则共享计价入口。金额用整数分，本例仅处理小额商品。
    // 接口规定结账要用到的方法。实现类必须提供这个公开方法。
    interface Pricing {
        int cents(int original);
    }

    static class Price implements Pricing {
        @Override
        public int cents(int original) {
            return original;
        }
    }

    static final class MemberPrice extends Price {
        @Override
        public int cents(int original) {
            // 会员每单减 100 分，不允许减成负数。
            return Math.max(0, super.cents(original) - 100);
        }
    }

    static int checkout(Pricing rule) {
        return rule.cents(1200);
    }

    public static void main(String[] args) {
        Inventory book = new Inventory(5);
        System.out.println("买 2 本 " + book.sell(2));
        System.out.println("再买 4 本 " + book.sell(4));
        System.out.println("剩余 " + book.available());

        // checkout 始终接收 Pricing 接口，调用时按实际对象找到对应实现。
        System.out.println("普通价 " + checkout(new Price()));
        System.out.println("会员价 " + checkout(new MemberPrice()));

        // 列表保留重复记录，集合去重，映射按键找值。
        List<Integer> cart = List.of(1, 1, 2);
        Set<Integer> unique = Set.copyOf(cart);
        Map<Integer, String> names = Map.of(1, "笔记本", 2, "铅笔");
        System.out.println("件数 " + cart.size() + " 种类 " + unique.size() + " 商品 " + names.get(1));
    }
}
