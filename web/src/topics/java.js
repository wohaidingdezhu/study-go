const shop = 'java/src/main/java/study/ShopRules.java';
const run = result => ['只需要 JDK 21，示例不连接数据库。', 'java ' + shop, result];
const price = [['person','收银员'],['code','计价规则'],['server','结账结果']];
export const java = {
  objects: {
    title:'库存为什么交给商品对象自己改？',
    meaning:'面向对象把数据和操作这些数据的行为放在一起。类描述共同规则，对象保存某一份实际状态。封装就是把修改入口收好，让每次更改都经过规则检查。',
    example:'店里有 5 本笔记本。第一次买 2 本可以，第二次再买 4 本就不够了。把检查放在 sell 里，收银台只需提交数量，读回成功或失败。',
    caption:'连续结账两次',nodes:[['person','顾客'],['code','sell 方法'],['database','对象内库存']],
    frames:[
      ['创建',1,2,'尚未购买','构造时校验','5 本','new 创建对象。构造方法把起始值存进当前对象。this.stock 指对象自己的字段。'],
      ['买两本',1,2,'要 2 本','2 ≤ 5','剩 3 本','通过检查才从字段减去 2，返回 true。'],
      ['再买四本',1,0,'收到 false','4 > 3','仍有 3 本','方法提前返回，没有写入负库存。调用者可据此提示库存不足。'],
    ],
    source:shop,code:[['private int stock; // 由对象自己维护库存，调用者通过 sell 修改。','private 限制外部直接访问字段。'],['if (quantity <= 0 || quantity > stock) return false;','先排除无效数量和库存不足。'],['stock -= quantity;','只有通过检查才扣减。']],
    boundary:'这个例子是单线程内存程序。private 管访问范围，无法让多个线程自动排队。真实订单还要用并发控制和数据库事务。', practice:run('开头三行依次出现 true、false 和剩余 3。'),
  },
  inheritance: {
    title:'会员价怎样沿用普通计价规则？',
    meaning:'继承让子类得到父类可继承的行为。重写允许子类用相同的方法签名提供新实现。extends 表达类型关系，@Override 让编译器检查是否确实重写成功。',
    example:'一本笔记本原价 1200 分。普通计价直接返回原价，会员计价基于普通价减 100 分，最多减到 0 分。',
    caption:'沿着一次会员计价读 super',nodes:price,
    frames:[
      ['普通价',0,1,'1200 分','Price','1200 分','Price 的 cents 方法原样交回金额。'],
      ['取原价',1,1,'会员','super.cents','基础 1200','子类里的 super 指向父类实现。这里先复用普通规则。'],
      ['减优惠',1,2,'会员','1200 − 100','1100 分','Math.max 取较大值。如果只有 60 分，减完会是负数，取 0 就不会倒贴。'],
    ],
    source:shop,code:[['static final class MemberPrice extends Price {','会员计价也是一种计价规则。final 表示这里不再允许继续派生。'],['@Override','编译器会检查父类中是否有可重写的对应方法。'],['return Math.max(0, super.cents(original) - 100);','先算普通价，再应用优惠下限。']],
    boundary:'只有当子类能替代父类时才适合继承。优惠券、节日折扣能自由组合时，可把规则当作单独对象传入，避免每种组合都建立子类。',practice:run('比较普通价 1200 和会员价 1100，单位都是分。'),
  },
  polymorphism: {
    compare: ['interface', '对照 Go 的隐式接口'],
    title:'同一行结账代码，为什么能算出两个价？',
    meaning:'多态允许调用方按一个共同类型写代码，运行时根据实际对象选择重写的方法。这个共同类型可以是父类，也可以是一个只约定行为的接口。',
    example:'收银员只调用 checkout。顾客采用哪种规则，由传进去的对象决定。把规则换掉，收银员无须增加一个会员判断。',
    caption:'保持调用语句不变，换实际对象',nodes:price,
    frames:[
      ['普通顾客',0,1,'checkout','Price 对象','1200 分','方法声明需要 Pricing 接口，传入的 Price 实现了这个接口，返回原价。'],
      ['会员顾客',0,1,'checkout','MemberPrice','1100 分','参数类型仍是 Pricing，实际对象是 MemberPrice，运行时进入子类的 cents 实现。'],
      ['共同入口',1,2,'只管调用','rule.cents','返回整数','调用者只需要知道接收的参数和返回的类型，不必知道每个优惠细节。'],
    ],
    source:shop,code:[['interface Pricing {','声明计价接口，规定实现者必须提供哪些方法。'],['int cents(int original);','输入原价，返回应付金额，两者单位都是分。'],['static class Price implements Pricing {','implements 明确声明 Price 实现这个接口。'],['static int checkout(Pricing rule) {','这里只要求参数能按约定计价。'],['return rule.cents(1200);','真正按对象选择实现的是这里的实例方法。'],['System.out.println("会员价 " + checkout(new MemberPrice()));','创建会员对象并交给同一个入口。']],
    boundary:'重写和重载不同。重载可以让同名方法接收不同参数，编译器根据调用处的类型选择签名。这里展示的是同一个签名上的动态选择。',practice:run('在同一份输出里找到两个价钱，再看 checkout 如何用一次调用处理两种规则。'),
  },
  generics: {
    title:'三件商品为什么只有两种？',
    meaning:'泛型把元素类型写进尖括号，让编译器检查放入和取出的类型。集合负责组织多个值。List 按顺序存，Set 按相等规则去重，Map 用键找对应的值。',
    example:'购物车依次扫入编号 1、1、2。数购买件数要保留两次扫描，统计种类要去重，显示商品名称则按编号查询。',
    caption:'同一组编号的三种用途',nodes:[['file','扫描记录'],['code','容器'],['server','结果']],
    frames:[
      ['数件数',1,2,'1、1、2','List','3 件','列表保留顺序和重复值。第二次扫描也算一件。'],
      ['数种类',1,2,'1、1、2','Set','2 种','集合里相等的编号只保留一个。不能依靠这个集合还原购买数量。'],
      ['查名称',1,2,'键 1','Map','笔记本','键是 Integer，值是 String。get(1) 取编号 1 对应的文字。'],
    ],
    source:shop,code:[['List<Integer> cart = List.of(1, 1, 2);','泛型里用 Integer 表示整数对象。数字会自动装箱。'],['Set<Integer> unique = Set.copyOf(cart);','复制为不可修改的集合，并去掉相等元素。'],['Map<Integer, String> names = Map.of(1, "笔记本", 2, "铅笔");','依次提供键和值。键不能重复。']],
    boundary:'这里的 List.of 和 Map.of 不允许增删。需要动态增加商品时可使用 ArrayList。泛型帮你检查类型，但商品号是否合法仍由业务规则判断。',practice:run('最后一行是“件数 3 种类 2 商品 笔记本”。'),
  },
  jvm: {
    title:'两个变量为什么会一起变？',
    meaning:'JVM 执行编译后的 Java 字节码。先用简化模型看这段代码。每次调用在当前线程的栈里有一个栈帧，保存局部变量等信息。对象从逻辑上分配在堆中，变量可以保存指向它的引用。',
    example:'库存起初为 5。复制一份新商品，再改副本；或者把原来的引用交给另一个变量，再通过它改库存。第二种做法会影响原对象。',
    caption:'变量、引用与同一份对象',nodes:[['code','局部变量'],['chip','引用'],['database','堆中对象']],
    frames:[
      ['创建',1,2,'original','指向 A','A 有 5 本','new 创建对象，变量里放的是引用。'],
      ['另建副本',1,2,'valueCopy','指向 B','A 5，B 4','用原对象的整数字段创建新对象，再改副本，原来的数不变。'],
      ['共享引用',1,2,'shared','也指向 A','A 变成 4','赋值复制的是引用值。通过 shared 修改 A，original 读取的也是 A。'],
    ],
    source:'java/src/main/java/study/LanguageLab.java',code:[['var original = new Inventory(5);','创建起始对象。'],['var valueCopy = new Inventory(original.stock);','再创建一个独立对象。'],['var shared = original;','复制引用，保留同一个对象。'],['shared.stock--;','通过共享引用减少一件。']],
    boundary:'方法返回会移除相应栈帧。只要其他地方仍然持有可达的强引用，对象就还会保留。垃圾回收器 GC 可回收不可达的对象，具体回收时机不由某个变量离开作用域决定。',
    practice:['使用 JDK 21。','java java/src/main/java/study/LanguageLab.java','前两行先显示 original=5 copy=4，随后显示 original=4。'],
  },
  spring: {
    title:'Spring Boot 怎样把网址交给 Java 方法？',
    meaning:'Spring Boot 为应用提供启动和自动配置。这个项目用 Spring MVC 按路径分派 HTTP 请求。控制器接待，服务处理规则，数据库负责存取。框架创建对象并把依赖传入，这叫依赖注入。',
    example:'顾客打开 /products/1。框架从路径取出文字 1，控制器校验并转成正整数，订单服务再通过 JdbcTemplate 查询 MySQL。',
    caption:'一次 GET 请求怎样进出控制器',nodes:[['browser','浏览器'],['server','控制器'],['database','订单服务']],
    frames:[
      ['匹配',0,1,'GET 商品 1','匹配路径','等待','@GetMapping 把 GET 方法与路径模板关联，{id} 接收会变化的部分。'],
      ['校验',1,2,'等待','转成数字 1','查询商品','合法输入进入服务。输入 abc 时转换失败，会走异常处理，避免继续查库。'],
      ['返回',1,0,'收到 JSON','写响应','返回对象','查询成功，框架将控制器返回的商品对象序列化为 JSON。'],
    ],
    source:'labs/spring-orders/src/main/java/study/springorders/OrderController.java',code:[['OrderController(OrderService service) {','框架通过构造方法把 OrderService 交给控制器。'],['@GetMapping("/products/{id}")','匹配 GET 路径。'],['OrderService.Product product(@PathVariable String id) {','将路径变量绑定到 id。'],['return service.product(positiveNumber(id, "invalid_id"));','先转换，再查询，最后交回商品。']],
    boundary:'这个独立模块使用 MySQL，端口 18085。前面的 8081 服务使用 Java 自带的 HTTP 服务和内存。相同的网页请求可以由不同技术实现。',
    task:['spring-mysql','打开 Spring 与 MySQL 项目'],
  },
};
