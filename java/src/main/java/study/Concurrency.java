package study;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class Concurrency {
    static class Inventory {
        private int stock;

        Inventory(int stock) {
            this.stock = stock;
        }

        // 同一个 Inventory 实例上，每次只允许一个线程进入该方法。
        // 检查库存与扣库存必须一起受保护，对照 Go 的 Mutex。
        synchronized boolean reserve() {
            if (stock == 0) {
                return false;
            }
            stock--;
            return true;
        }

        // 对照 reserve()：两段 synchronized 分别保护单次访问，中间的旧读数仍可失效。
        boolean reserveFromSnapshot(CountDownLatch bothRead) throws InterruptedException {
            int seen;
            synchronized (this) {
                seen = stock;
            }
            // 每位买家读完后报到，在库存锁外等待另一位，固定一次容易漏测的交错。
            bothRead.countDown();
            bothRead.await();
            if (seen == 0) {
                return false;
            }
            synchronized (this) {
                stock = seen - 1;
            }
            return true;
        }
    }

    static void compareLastItem() throws Exception {
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            for (String mode : List.of("split", "atomic")) {
                var inventory = new Inventory(1);
                Callable<Boolean> reserve = inventory::reserve;
                if (mode.equals("split")) {
                    var bothRead = new CountDownLatch(2);
                    reserve = () -> inventory.reserveFromSnapshot(bothRead);
                }
                var first = executor.submit(reserve);
                var second = executor.submit(reserve);
                // 先提交两笔，再等待两笔的结果，分别统计顾客收到的成功答复。
                int sold = (first.get() ? 1 : 0) + (second.get() ? 1 : 0);
                System.out.printf("%s: succeeded=%d stock=%d%n", mode, sold, inventory.stock);
            }
        }
    }

    public static void main(String[] args) throws Exception {
        if (args.length == 1 && args[0].equals("last-item")) {
            compareLastItem();
            return;
        }
        int attempts = 10;
        var inventory = new Inventory(3);
        int succeeded = 0;

        // 执行器为每个任务启动一个虚拟线程。try-with-resources 在退出时关闭执行器。
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<Boolean>> results = new ArrayList<>();
            for (int i = 0; i < attempts; i++) {
                // inventory::reserve 把方法交给执行器稍后调用，Future 代表尚未取到的结果。
                results.add(executor.submit(inventory::reserve));
            }
            // 所有任务已提交，逐个 get() 只是等待结果，不会让任务变成逐个启动。
            for (var result : results) {
                if (result.get()) {
                    succeeded++;
                }
            }
        }

        System.out.printf("succeeded: %d, rejected: %d, stock: %d%n",
                succeeded, attempts - succeeded, inventory.stock);
    }
}
