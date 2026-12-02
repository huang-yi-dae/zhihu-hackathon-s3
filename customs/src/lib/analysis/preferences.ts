/** L0 偏好：演示用，无数据库。真实持久化留到 L1 登录后实现。 */

import type { Market, Platform } from "@/lib/analysis/types";

export interface DemoPreferences {
  level: "L0";
  anonymous: true;
  defaultMarket: Market;
  defaultPlatform: Platform;
  note: string;
}

export const DEMO_PREFERENCES: DemoPreferences = {
  level: "L0",
  anonymous: true,
  defaultMarket: "jp",
  defaultPlatform: "tiktok",
  note: "当前为 L0 免登录演示偏好，保存在浏览器本地；登录能力（L1 邮箱 / L2 观猹·知乎 OAuth）按文档规划后续开放。",
};
