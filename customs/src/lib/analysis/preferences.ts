/** 本机偏好：演示用，无数据库；知乎登录不会把偏好或关册上传到服务端。 */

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
  note: "当前偏好保存在浏览器本地；知乎登录已可选，但不会上传或同步偏好与关册。",
};
