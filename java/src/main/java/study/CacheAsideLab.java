package study;

// 用固定的逻辑时间重放两种请求顺序，每个场景使用自己的内存状态。
public class CacheAsideLab {
    record Entry(int stock, int expiresAt) {}
    record Read(int stock, String source) {}

    static class Shop {
        int db = 5;
        Entry cache; // null 表示没有条目。库存数字本身可以为 0。

        void fill(int snapshot, int now) {
            // 保存 A 先前读到的整数，过期时间从实际回填写入时计算。
            cache = new Entry(snapshot, now + 20);
        }

        Read read(int now) {
            if (cache != null && now < cache.expiresAt()) {
                return new Read(cache.stock(), "HIT");
            }
            fill(db, now);
            return new Read(db, "MISS");
        }
    }

    static void run(String name, boolean delayed) {
        var shop = new Shop();
        int snapshot = shop.db; // t=0，A 查空缓存后读库，稍后可能拿着这个旧值回填。
        System.out.printf("[%s] t=0 A reads DB=%d%n", name, snapshot);
        int fillTime = 0;
        if (!delayed) shop.fill(snapshot, fillTime);

        // t=4，B 买一件，先提交新库存，再删除缓存。
        shop.db--;
        shop.cache = null;
        if (delayed) {
            fillTime = 8;
            shop.fill(snapshot, fillTime);
        }
        System.out.printf("B commits at 4; A fills at %d%n", fillTime);
        for (int now : new int[]{9, 21, 28}) {
            var read = shop.read(now);
            System.out.printf("t=%d %s display=%d db=%d%n", now, read.source(), read.stock(), shop.db);
        }
    }

    public static void main(String[] args) {
        run("early-fill", false);
        run("late-fill", true);
    }
}
