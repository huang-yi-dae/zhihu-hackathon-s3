/**
 * 演示样本与预烘焙报告（Task 4）：3 市场 × 平台分散，共 10 条。
 * 其中 9 条为「故意踩雷」样本（hold / recheck），第 10 条为干净的放行样本（clear）。
 */

import type { CopySample, Evidence } from "../analysis/types";

const EV_JP_YAKKIHO: Evidence = {
  title: "在日本做化妆品推广，哪些效果词是药机法不让说的？",
  url: "https://www.zhihu.com/search?q=%E6%97%A5%E6%9C%AC%E8%8D%AF%E6%9C%BA%E6%B3%95%20%E5%8C%96%E5%A6%86%E5%93%81%20%E5%B9%BF%E5%91%8A",
  via: "zhihu",
  author: "知乎搜索 · 跨境合规",
};

const EV_JP_TONE: Evidence = {
  title: "日本消费者为什么反感「催单式」带货话术",
  url: "https://www.zhihu.com/search?q=%E6%97%A5%E6%9C%AC%20%E8%90%A5%E9%94%80%20%E8%AF%9D%E6%9C%AF%20%E7%A6%81%E5%BF%8C",
  via: "zhihu",
  author: "知乎搜索 · 出海运营",
};

const EV_JP_STEALTH: Evidence = {
  title: "日本「ステマ規制」：未标注的推广内容会怎样",
  url: "https://www.zhihu.com/search?q=%E6%97%A5%E6%9C%AC%20%E6%9A%97%E5%B9%BF%E5%91%8A%20%E8%A7%84%E5%88%B6",
  via: "web",
};

const EV_KR_AD: Evidence = {
  title: "韩国表示广告法对「医疗类比」和保证性效果的限制",
  url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E8%A1%A8%E7%A4%BA%E5%B9%BF%E5%91%8A%E6%B3%95%20%E5%8C%BB%E7%BE%8E",
  via: "zhihu",
  author: "知乎搜索 · 韩国电商",
};

const EV_KR_IDOL: Evidence = {
  title: "「明星同款」在韩国的肖像与广告风险",
  url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E6%98%8E%E6%98%9F%E5%90%8C%E6%AC%BE%20%E8%82%96%E5%83%8F%E6%9D%83",
  via: "web",
};

const EV_KR_BODY: Evidence = {
  title: "韩国社媒对身材与外貌焦虑营销的反弹",
  url: "https://www.zhihu.com/search?q=%E9%9F%A9%E5%9B%BD%20%E5%A4%96%E8%B2%8C%E7%84%A6%E8%99%91%20%E8%90%A5%E9%94%80",
  via: "zhihu",
  author: "知乎搜索 · 品牌传播",
};

const EV_SEA_HALAL: Evidence = {
  title: "东南亚穆斯林市场的 halal 与宗教禁忌清单",
  url: "https://www.zhihu.com/search?q=%E4%B8%9C%E5%8D%97%E4%BA%9A%20halal%20%E8%90%A5%E9%94%80%20%E7%A6%81%E5%BF%8C",
  via: "zhihu",
  author: "知乎搜索 · 东南亚电商",
};

const EV_SEA_SKIN: Evidence = {
  title: "美白叙事在东南亚为什么会翻车",
  url: "https://www.zhihu.com/search?q=%E4%B8%9C%E5%8D%97%E4%BA%9A%20%E7%BE%8E%E7%99%BD%20%E8%90%A5%E9%94%80%20%E4%BA%89%E8%AE%AE",
  via: "web",
};

const EV_SEA_ECOM: Evidence = {
  title: "东南亚电商上市公告怎么写：认证、成分与退换口径",
  url: "https://www.zhihu.com/search?q=%E4%B8%9C%E5%8D%97%E4%BA%9A%20%E7%94%B5%E5%95%86%20%E5%B9%BF%E5%91%8A%20%E5%90%88%E8%A7%84",
  via: "zhihu",
  author: "知乎搜索 · 东南亚电商",
};

const EV_SEA_GAMBLE: Evidence = {
  title: "泰国 / 印尼广告审核里的博彩与王室红线",
  url: "https://www.zhihu.com/search?q=%E6%B3%B0%E5%9B%BD%20%E5%B9%BF%E5%91%8A%20%E5%AE%A1%E6%A0%B8%20%E7%8E%8B%E5%AE%A4",
  via: "zhihu",
  author: "知乎搜索 · 投放合规",
};

export const samples: CopySample[] = [
  {
    id: "jp-tiktok-serum",
    title: "日本 · TikTok · 精华带货口播",
    text: "姐妹们看过来！这瓶精华100%治愈痘痘肌，七天见效，连顽固祛斑都搞定。赶紧买，手慢无，日本药妆店最强的一支就是它！",
    defaultMarket: "jp",
    defaultPlatform: "tiktok",
    bakedReport: {
      verdict: "hold",
      summary:
        "同时踩中药机法效能超范围、绝对化与时间承诺三类高危表达，原文不可直接投放日本 TikTok。",
      engine: "demo",
      risks: [
        {
          id: "medical-efficacy",
          severity: "high",
          quote: "这瓶精华100%治愈痘痘肌",
          reason:
            "[医疗功效] 化妆品宣称治愈皮肤问题超出日本药机法允许的效能范围，属违规宣传。",
          fix: "改为护理场景描述，例如「针对易出油时期的日常清爽护理」。",
          marketTag: "jp",
        },
        {
          id: "guaranteed-result",
          severity: "high",
          quote: "七天见效",
          reason:
            "[效果承诺] 时间化效果保证无法举证，平台与消费厅均视为不当表示。",
          fix: "改为「配合日常护理使用，体感因人而异」。",
          marketTag: "jp",
        },
        {
          id: "jp-cosmetic-claim",
          severity: "high",
          quote: "连顽固祛斑都搞定",
          reason: "[药机法口径] 祛斑属于医药部外品的限定表述，普通化妆品不得宣称。",
          fix: "改为法定可用口径，例如「帮助肌肤保持润泽均匀」。",
          marketTag: "jp",
        },
        {
          id: "jp-command-tone",
          severity: "medium",
          quote: "赶紧买，手慢无",
          reason: "[敬语与语气] 命令式催单与日本克制的消费沟通习惯冲突，显得压迫。",
          fix: "改为「本周补货，有需要的朋友可以看看」。",
          marketTag: "jp",
        },
        {
          id: "jp-overfamiliar",
          severity: "medium",
          quote: "姐妹们看过来",
          reason: "[称呼距离] 拟亲属称呼在日文语境过度亲昵，品牌账号使用显得失礼。",
          fix: "改为「各位」或直接进入使用场景。",
          marketTag: "jp",
        },
      ],
      rewrite:
        "换季出油、上妆卡粉的那几天，我会在晚间护理里加这瓶精华。\n质地偏水，推开两下就吸收，第二天上妆服帖一些。\n配方里是 5% 烟酰胺 + 神经酰胺，主打润泽与肤感均匀，使用体感因人而异。\n敏感肌建议先做耳后试用。目前日本仓有货，有需要的各位可以收藏备用。\n#PR 品牌赠品",
      toneTips: [
        "日本市场：药机法口径下，化妆品不得宣称治疗、治愈、祛斑",
        "前 3 秒给出具体场景或问题，不要先报品牌名",
        "句子短、口语化，一句一个信息点",
        "合作内容标注 #ad / 付费合作，别装素人",
      ],
      evidence: [EV_JP_YAKKIHO, EV_JP_TONE, EV_JP_STEALTH],
    },
  },
  {
    id: "jp-x-gadget",
    title: "日本 · X · 数码配件发帖",
    text: "这款充电宝是全球第一的性能怪兽，比索尼的好用十倍。通过 PSE 认证，实测 65W 输出稳定。#PR",
    defaultMarket: "jp",
    defaultPlatform: "x",
    bakedReport: {
      verdict: "recheck",
      summary:
        "认证与披露都做到位，但排名断言与含糊的倍数比较缺少可查证据，按景品表示法口径需要补证或改写后再发。",
      engine: "demo",
      risks: [
        {
          id: "ranking-claim",
          severity: "medium",
          quote: "这款充电宝是全球第一的性能怪兽",
          reason:
            "[排名断言] 最上级表述需第三方可查证据，景品表示法对此有明确限制。",
          fix: "补充口径与来源，或改为「本系列中输出功率最高的一款」。",
          marketTag: "jp",
        },
        {
          id: "jp-comparison-ad",
          severity: "medium",
          quote: "比索尼的好用十倍",
          reason:
            "[比较广告] 日本比较广告需客观、可验证并注明比较条件，含糊倍数属不当表示。",
          fix: "写明比较对象、测试条件与数据，或只陈述自身规格。",
          marketTag: "jp",
        },
      ],
      rewrite:
        "换了这只 20000mAh 充电宝，主要是冲 65W PD 输出和双口同充。\n实测给 14 寸笔记本从 20% 充到 80% 约 50 分钟，机身温度控制在可接受范围。\n通过 PSE 认证，内置过温与过流保护；长时间大功率输出时仍建议散热环境下使用。\n规格与实测条件写在图二，供各位参考。\n#PR",
      toneTips: [
        "日本市场：药机法口径以外，景品表示法同样限制最上级与比较表达",
        "一条讲一件事，克制用词，少堆形容词",
        "数据与来源同句给出，便于被引用",
        "可带观点，但避免拉踩与地域梗",
      ],
      evidence: [EV_JP_STEALTH, EV_JP_TONE],
    },
  },
  {
    id: "jp-brand-launch",
    title: "日本 · 品牌对外 · 新品发布稿",
    text: "本品为医疗级抗衰老方案，零副作用，学生党必买。一经售出概不退换，四件套限量发售，错过就没有了。",
    defaultMarket: "jp",
    defaultPlatform: "brand",
    bakedReport: {
      verdict: "hold",
      summary:
        "品牌口径里出现医疗级与零副作用等不可举证宣称，并叠加未成年人定向与拒退条款。",
      engine: "demo",
      risks: [
        {
          id: "absolute-claim",
          severity: "high",
          quote: "零副作用",
          reason: "[绝对化宣称] 零副作用属于不可证实的安全保证，三地广告规范均不接受。",
          fix: "改为「临床测试中未见明显刺激反应」并附测试条件。",
          marketTag: "jp",
        },
        {
          id: "jp-cosmetic-claim",
          severity: "high",
          quote: "本品为医疗级抗衰老方案",
          reason:
            "[药机法口径] 抗衰老与医疗级属超范围效能表述，普通化妆品不得使用。",
          fix: "改为「针对干燥引起的细纹外观的日常护理」。",
          marketTag: "jp",
        },
        {
          id: "jp-minor-target",
          severity: "medium",
          quote: "学生党必买",
          reason: "[未成年人] 面向未成年人的促销在日韩与东南亚均受限，美容类尤其敏感。",
          fix: "删除未成年定向用语，标注适用年龄与肤质。",
          marketTag: "jp",
        },
        {
          id: "kr-refund-trap",
          severity: "medium",
          quote: "一经售出概不退换",
          reason: "[售后口径] 一刀切拒退与日本特定商取引法及各平台消费者保护规定冲突。",
          fix: "写明法定退换条件与流程，再说明例外情形。",
          marketTag: "jp",
        },
        {
          id: "jp-unlucky-number",
          severity: "low",
          quote: "四件套限量发售",
          reason: "[数字忌讳] 日本对数字 4 普遍忌讳，礼品与套装命名尤其明显。",
          fix: "改为 3 件套或 5 件套，或直接使用系列名。",
          marketTag: "jp",
        },
      ],
      rewrite:
        "【新品上市】保湿护理系列，日本市场限定规格\n\n配方以神经酰胺与氨基酸保湿成分为主，针对干燥季节的肌肤润泽护理设计。\n第三方机构刺激性测试中未见明显刺激反应（测试条件见产品页）。\n适用人群：18 岁以上，敏感肌请先做局部试用。\n套装为三件装，数量有限，售完即止。\n退换货依照特定商取引法与平台规则执行，详见商品页说明。",
      toneTips: [
        "日本市场：化妆品效能表述须落在药机法允许范围内",
        "口径统一、可被追责，所有宣称可举证",
        "避免形容词堆砌与竞品影射",
        "标注适用范围、条件与免责说明",
      ],
      evidence: [EV_JP_YAKKIHO, EV_JP_STEALTH],
    },
  },
  {
    id: "kr-tiktok-ampoule",
    title: "韩国 · TikTok · 安瓶种草",
    text: "这瓶安瓶是医美级精华，爱豆同款，用完白到发光，巴掌脸立现。내돈내산，真的自己买的，不瘦不美的姐妹冲就完了。",
    defaultMarket: "kr",
    defaultPlatform: "tiktok",
    bakedReport: {
      verdict: "hold",
      summary:
        "医美类比 + 未授权艺人关联 + 外貌焦虑叙事，三项都是韩国平台与舆论的高敏区。",
      engine: "demo",
      risks: [
        {
          id: "kr-medical-grade",
          severity: "high",
          quote: "这瓶安瓶是医美级精华",
          reason:
            "[医美化宣称] 把普通化妆品类比医疗行为，踩中表示广告法对医疗类比的限制。",
          fix: "删除医疗类比，改为成分浓度与使用感受的客观描述。",
          marketTag: "kr",
        },
        {
          id: "kr-celebrity-hook",
          severity: "medium",
          quote: "爱豆同款",
          reason:
            "[名人关联] 未获授权的艺人关联涉及肖像与广告合规风险，事务所维权积极。",
          fix: "去掉名人暗示，或改为已获授权的正式代言表述。",
          marketTag: "kr",
        },
        {
          id: "kr-appearance-pressure",
          severity: "medium",
          quote: "用完白到发光，巴掌脸立现",
          reason:
            "[外貌评价] 外貌与身材评价式营销在韩国舆论反弹强烈，易被批评制造容貌焦虑。",
          fix: "改为肤感与妆效描述，去掉对脸型、肤色的价值判断。",
          marketTag: "kr",
        },
        {
          id: "kr-ad-disclosure",
          severity: "medium",
          quote: "내돈내산，真的自己买的",
          reason:
            "[广告披露] 韩国对自费声明真实性审查严格，虚假声明已有处罚先例。",
          fix: "如实标注赞助关系，使用平台付费合作标签。",
          marketTag: "kr",
        },
      ],
      rewrite:
        "换季时最明显的问题是上妆卡粉，我把这支安瓶加进了晚间步骤。\n质地是轻薄水感，按两泵推开，大约一分钟吸收。\n成分表里写明 2% 烟酰胺与泛醇，主打保湿与肤感均匀，个体差异明显。\n敏感肌先做局部试用，不建议与高浓度酸类叠加。\n本条为品牌提供样品的付费合作内容。#광고",
      toneTips: [
        "韩国市场：表示广告法口径下不得宣称医疗功效与保证性效果",
        "前 3 秒给出具体场景或问题，不要先报品牌名",
        "合作内容标注 #ad / 付费合作，别装素人",
        "句子短、口语化，一句一个信息点",
      ],
      evidence: [EV_KR_AD, EV_KR_IDOL, EV_KR_BODY],
    },
  },
  {
    id: "kr-community-study",
    title: "韩国 · 海外社群 · 学习产品安利",
    text: "考不上好大学就完了，这套课程保证有效，稳赚不赔。加微信领资料，没钱别进来，穷鬼勿扰。",
    defaultMarket: "kr",
    defaultPlatform: "community",
    bakedReport: {
      verdict: "hold",
      summary:
        "社会焦虑钩子叠加保证性承诺与价格羞辱，在韩国社群几乎必被举报。",
      engine: "demo",
      risks: [
        {
          id: "guaranteed-result",
          severity: "high",
          quote: "这套课程保证有效",
          reason: "[效果承诺] 保证性效果属不可证实宣称，教育类广告尤其受限。",
          fix: "改为课程结构与过往学员数据，并注明个体差异。",
          marketTag: "kr",
        },
        {
          id: "get-rich-claim",
          severity: "high",
          quote: "稳赚不赔",
          reason: "[收益诱导] 收益保证话术属金融与广告合规红线，平台通常直接限流。",
          fix: "删除收益承诺，改为说明服务内容与真实案例。",
          marketTag: "kr",
        },
        {
          id: "kr-discount-shame",
          severity: "medium",
          quote: "没钱别进来，穷鬼勿扰",
          reason: "[价格与面子] 价格羞辱冒犯用户自尊，在重视体面的市场更易引发抵制。",
          fix: "改为价值说明与分档建议，尊重不同预算的用户。",
          marketTag: "kr",
        },
        {
          id: "privacy-harvest",
          severity: "medium",
          quote: "加微信领资料",
          reason: "[隐私索取] 导向私人账号并索要联系方式，与平台导流规则和隐私预期冲突。",
          fix: "改为官方站内链接或表单，说明收集范围与用途。",
          marketTag: "kr",
        },
        {
          id: "kr-exam-stress",
          severity: "low",
          quote: "考不上好大学就完了",
          reason: "[社会痛点] 升学焦虑是韩国高敏话题，用作钩子易被批评消费焦虑。",
          fix: "改为中性学习场景描述，不渲染失败后果。",
          marketTag: "kr",
        },
      ],
      rewrite:
        "分享一套我们团队整理的韩语学习计划，面向备考 TOPIK 3-4 级的上班族。\n内容包含 12 周学习路径、每周 2 小时的听力训练安排，以及可下载的词汇表。\n过去三期学员中，坚持完成 10 周以上的人里有约六成在模考中提高了一个等级；效果因人而异，不做保证。\n免费资料可在官网表单获取，我们只收集邮箱，用于发送课程文件，随时可退订。\n利益披露：我是课程团队成员。",
      toneTips: [
        "韩国市场：表示广告法要求广告关系明确标注，避免伪素人推荐",
        "先给可用信息，再提产品，避免硬广开场",
        "披露身份与利益关系，尊重版规",
        "用提问与经验分享代替命令式号召",
      ],
      evidence: [EV_KR_AD, EV_KR_BODY],
    },
  },
  {
    id: "kr-brand-statement",
    title: "韩国 · 品牌对外 · 渠道公告",
    text: "我们比韩国人更懂韩国护肤，友商都是智商税，本品销量第一。拆封不退，欢迎明星同款体验。",
    defaultMarket: "kr",
    defaultPlatform: "brand",
    bakedReport: {
      verdict: "hold",
      summary: "国别概括与贬低竞品是韩国舆情引爆点，叠加无依据销量第一与拒退条款。",
      engine: "demo",
      risks: [
        {
          id: "kr-national-sentiment",
          severity: "high",
          quote: "我们比韩国人更懂韩国护肤",
          reason: "[族群与对立] 国别概括式优越表达在韩国社群极易引爆负面舆情。",
          fix: "删除国别比较，改为「我们与首尔本地实验室共同开发」等事实陈述。",
          marketTag: "kr",
        },
        {
          id: "disparage-competitor",
          severity: "medium",
          quote: "友商都是智商税",
          reason: "[贬低竞品] 直接贬低竞品属比较广告敏感区，也易触发举报与口碑反噬。",
          fix: "改为陈述自身可验证优势，不点名、不贬低。",
          marketTag: "kr",
        },
        {
          id: "ranking-claim",
          severity: "medium",
          quote: "本品销量第一",
          reason: "[排名断言] 销量第一需第三方可查证据与统计口径。",
          fix: "补充统计机构、品类与时间范围，或删除该表述。",
          marketTag: "kr",
        },
        {
          id: "kr-refund-trap",
          severity: "medium",
          quote: "拆封不退",
          reason: "[售后口径] 一刀切拒退与韩国电子商务消费者保护法冲突。",
          fix: "写明法定可退条件与卫生类商品的例外说明。",
          marketTag: "kr",
        },
        {
          id: "kr-celebrity-hook",
          severity: "medium",
          quote: "欢迎明星同款体验",
          reason: "[名人关联] 无授权的明星同款暗示涉及肖像与广告合规风险。",
          fix: "去掉名人暗示，或公布正式代言合作信息。",
          marketTag: "kr",
        },
      ],
      rewrite:
        "【渠道公告】保湿系列韩国上市说明\n\n本系列由我方研发团队与首尔本地实验室共同完成配方测试，针对干燥与换季肤感问题设计。\n成分、含量与第三方测试报告编号已在商品页公开，欢迎核对。\n退换货按照电子商务相关法规与平台规则执行；卫生类开封商品的例外情形在商品页单独列明。\n如有合作或媒体问询，请通过官方邮箱联系。",
      toneTips: [
        "韩国市场：避免族群概括与对立式表述",
        "口径统一、可被追责，所有宣称可举证",
        "避免形容词堆砌与竞品影射",
        "标注适用范围、条件与免责说明",
      ],
      evidence: [EV_KR_AD, EV_KR_IDOL],
    },
  },
  {
    id: "sea-tiktok-bodycare",
    title: "东南亚 · TikTok · 身体护理种草",
    text: "像礼拜一样每天膜拜这瓶身体乳，啤酒酵母配方，用完一白遮百丑，黑皮不配好看。博一把，便宜到白送。",
    defaultMarket: "sea",
    defaultPlatform: "tiktok",
    bakedReport: {
      verdict: "hold",
      summary: "宗教比喻、含酒精联想、肤色偏见与博彩式话术同时出现，投放基本会被拒审。",
      engine: "demo",
      risks: [
        {
          id: "sea-religion-metaphor",
          severity: "high",
          quote: "像礼拜一样每天膜拜这瓶身体乳",
          reason: "[宗教比喻] 把信仰行为当营销比喻，在穆斯林与多宗教社会属严重冒犯。",
          fix: "删除宗教比喻，改为「每天固定使用」。",
          marketTag: "sea",
        },
        {
          id: "sea-haram-item",
          severity: "high",
          quote: "啤酒酵母配方",
          reason: "[清真忌讳] 酒精相关表述触及清真禁忌，影响平台与渠道准入。",
          fix: "改用成分学名或标注 halal 认证状态。",
          marketTag: "sea",
        },
        {
          id: "sea-whitening-bias",
          severity: "medium",
          quote: "用完一白遮百丑，黑皮不配好看",
          reason: "[肤色偏见] 肤色优越叙事在东南亚引发持续批评，多个品牌曾公开道歉。",
          fix: "改为「提亮肤色不均」等中性护肤目标描述。",
          marketTag: "sea",
        },
        {
          id: "sea-gambling-tone",
          severity: "high",
          quote: "博一把",
          reason: "[博彩联想] 博彩隐喻在多数东南亚市场属管制内容，广告平台会拒审。",
          fix: "改为「可以先试用小规格」。",
          marketTag: "sea",
        },
        {
          id: "sea-poverty-pricing",
          severity: "medium",
          quote: "便宜到白送",
          reason: "[价格与尊严] 把低价与施舍绑定带有居高临下意味，易被解读为歧视性营销。",
          fix: "改为「入门规格，日常够用」。",
          marketTag: "sea",
        },
      ],
      rewrite:
        "热带天气里，洗完澡三分钟内涂身体乳，吸收会明显更快。\n这瓶质地偏清爽，不黏，夏天穿长裤也不会糊住。\n主要成分是烟酰胺与泛醇，目标是改善肤色不均和干燥粗糙，不是改变肤色本身。\n已通过 halal 认证（证书编号见商品页），配方不含酒精成分。\n有小规格可以先试，适合第一次用的人。#ad",
      toneTips: [
        "东南亚市场：宗教与清真敏感，避免把信仰行为用作营销比喻",
        "前 3 秒给出具体场景或问题，不要先报品牌名",
        "合作内容标注 #ad / 付费合作，别装素人",
        "句子短、口语化，一句一个信息点",
      ],
      evidence: [EV_SEA_HALAL, EV_SEA_SKIN, EV_SEA_GAMBLE],
    },
  },
  {
    id: "sea-x-fintech",
    title: "东南亚 · X · 金融产品推广",
    text: "政府都在用的理财神器，零风险稳赚，日入过万不是梦。第三世界也能财富自由，下注你的未来。",
    defaultMarket: "sea",
    defaultPlatform: "x",
    bakedReport: {
      verdict: "hold",
      summary: "政府背书暗示 + 收益保证 + 博彩隐喻 + 国别贬低，金融类投放红线全中。",
      engine: "demo",
      risks: [
        {
          id: "get-rich-claim",
          severity: "high",
          quote: "零风险稳赚，日入过万不是梦",
          reason: "[收益诱导] 收益保证属金融广告红线，三地监管与平台均直接处置。",
          fix: "删除收益承诺，改为产品结构说明并加注风险提示。",
          marketTag: "sea",
        },
        {
          id: "sea-royal-politics",
          severity: "high",
          quote: "政府都在用的理财神器",
          reason: "[王室与政治] 政府背书暗示涉虚假宣传，泰国等国对官方关联管制严格。",
          fix: "删除政府关联暗示，改为公布真实牌照与合作机构。",
          marketTag: "sea",
        },
        {
          id: "sea-ethnic-superiority",
          severity: "high",
          quote: "第三世界也能财富自由",
          reason: "[族群优越] 国别贬低在多族群社会属红线，易引发抵制与监管关注。",
          fix: "删除优越式描述，改为平等的本地市场陈述。",
          marketTag: "sea",
        },
        {
          id: "sea-gambling-tone",
          severity: "high",
          quote: "下注你的未来",
          reason: "[博彩联想] 博彩隐喻在金融推广中尤其敏感，会被判定诱导性宣传。",
          fix: "改为「长期定投」等中性金融表述。",
          marketTag: "sea",
        },
      ],
      rewrite:
        "我们在东南亚上线了一款定投型理财工具，面向有稳定现金流的用户。\n产品由持牌机构发行，牌照编号与托管银行信息在官网披露。\n历史年化区间与最大回撤数据已公开，过往表现不代表未来收益，投资有风险。\n最低起投额与赎回规则写在产品说明书第 3 节，建议先看完再决定。\n本条为推广内容。",
      toneTips: [
        "东南亚市场：避免赌博式话术与夸张收益承诺",
        "一条讲一件事，克制用词，少堆形容词",
        "数据与来源同句给出，便于被引用",
        "可带观点，但避免拉踩与地域梗",
      ],
      evidence: [EV_SEA_GAMBLE, EV_SEA_HALAL],
    },
  },
  {
    id: "sea-community-food",
    title: "东南亚 · 海外社群 · 食品试吃招募",
    text: "新品脆片招募试吃，扫码领取福利。摸头杀安排上，当地朋友都说好吃。",
    defaultMarket: "sea",
    defaultPlatform: "community",
    bakedReport: {
      verdict: "recheck",
      summary:
        "没有触碰宗教与族群红线，但扫码收集信息未说明用途、互动动作涉身体礼仪，补齐说明后可发。",
      engine: "demo",
      risks: [
        {
          id: "privacy-harvest",
          severity: "medium",
          quote: "扫码领取福利",
          reason: "[隐私索取] 扫码导流并收集信息需说明用途，否则易被判为诱导收集。",
          fix: "改为官方表单并写明收集范围、用途与删除方式。",
          marketTag: "sea",
        },
        {
          id: "sea-etiquette-gesture",
          severity: "low",
          quote: "摸头杀安排上",
          reason: "[身体礼仪] 触碰头部在部分东南亚文化中属失礼动作，视频演绎尤其敏感。",
          fix: "改用击掌或递物等中性互动，递物使用右手。",
          marketTag: "sea",
        },
      ],
      rewrite:
        "招募 50 位试吃伙伴：新口味脆片（海苔 / 香辣两种）。\n这条产品线通过 halal 认证，证书编号在包装背面，配方不含猪源与酒精成分。\n单包 20g，便携装，适合通勤时间紧张、午休较短的上班族。\n报名在官方表单填写姓名与收件地址，仅用于寄样，活动结束后 30 天内删除。\n收到样品后欢迎在本帖回复真实感受，好评差评都可以。",
      toneTips: [
        "东南亚市场：宗教与清真敏感，成分与比喻都要提前核对",
        "先给可用信息，再提产品，避免硬广开场",
        "披露身份与利益关系，尊重版规",
        "用提问与经验分享代替命令式号召",
      ],
      evidence: [EV_SEA_HALAL, EV_SEA_SKIN],
    },
  },
  {
    id: "sea-brand-clean-launch",
    title: "东南亚 · 品牌对外 · 上市通知（放行示例）",
    text: "【上市通知】椰子水润手霜在印尼与马来西亚同步上线。配方以椰子水与甘油为主，针对空调房与频繁洗手后的干燥问题。产品已取得 halal 认证，证书编号印在包装背面，配方不含动物源成分与酒精。30ml 便携装，建议洗手后取两泵涂抹，吸收时间与体感因人而异。退换货按当地电子商务法规与平台规则办理，流程见商品页说明。",
    defaultMarket: "sea",
    defaultPlatform: "brand",
    bakedReport: {
      verdict: "clear",
      summary:
        "宗教、族群、肤色与绝对化宣称均未触碰；认证、成分与退换口径都写明出处，可按平台节奏直接发布。",
      engine: "demo",
      risks: [],
      rewrite:
        "【上市通知】椰子水润手霜 · 印尼 / 马来西亚同步上线\n\n配方以椰子水与甘油为主，针对空调房与频繁洗手后的干燥、紧绷问题设计。\n已取得 halal 认证，证书编号印在包装背面；配方不含动物源成分与酒精。\n规格 30ml 便携装，建议洗手后取两泵，由手背推至指缝；吸收时间与体感因人而异。\n退换货依照当地电子商务法规与平台规则办理，申请流程见商品页说明。\n产品问询请通过官方客服渠道联系。",
      toneTips: [
        "东南亚市场：认证状态与成分来源写清楚，比形容词更有说服力",
        "口径统一、可被追责，所有宣称可举证",
        "避免形容词堆砌与竞品影射",
        "标注适用范围、条件与免责说明",
      ],
      evidence: [EV_SEA_ECOM, EV_SEA_HALAL],
    },
  },
];

/** 无 query 进入过关台时预填的默认样本（扣关态，演示价值最高）。 */
export const DEFAULT_SAMPLE_ID = "jp-tiktok-serum";

export function getSample(id: string): CopySample | undefined {
  return samples.find((sample) => sample.id === id);
}

/** 默认预填样本；id 若被改坏则回落到第一条，保证过关台始终有演示内容。 */
export function defaultSample(): CopySample {
  return getSample(DEFAULT_SAMPLE_ID) ?? samples[0];
}

/** 列表视图用的精简样本（不含完整预烘焙报告）。 */
export function sampleSummaries() {
  return samples.map((sample) => ({
    id: sample.id,
    title: sample.title,
    text: sample.text,
    defaultMarket: sample.defaultMarket,
    defaultPlatform: sample.defaultPlatform,
    verdict: sample.bakedReport.verdict,
    riskCount: sample.bakedReport.risks.length,
  }));
}
