export interface AuthUser {
  /** 知乎 hash_id；禁止用可能丢失精度的 uid 代替。 */
  sub: string;
  /** 仅用于展示的知乎昵称。 */
  name: string;
  /** 仅用于展示的知乎头像地址。 */
  avatarUrl: string;
}
