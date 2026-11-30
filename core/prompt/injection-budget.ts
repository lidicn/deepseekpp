/**
 * 注入总预算（2026-11-30）。
 *
 * 背景（实测）：页面 completion 请求体不再有 `tools` 字段，dpp 只能把工具目录写进
 * `prompt` 文本。2026-11-30 实测第二轮注入 16,025–17,531B（catalog 6,763B + memory 9,286B）
 * 时，工具执行成功但回灌轮被服务端拒收（页面「似乎出了点问题」）。
 * 历史对照：13,612B → 首轮报错 3/6；711B → 0/10。⇒ 体积越大越容易被拒。
 *
 * 策略：给「目录 + 记忆」设总上限，按三档降级：
 * 1. full       —— 目录 + 记忆都在（总量 ≤ 上限）
 * 2. no-memory  —— 砍掉记忆，保工具目录（工具链优先）
 * 3. names-only —— 记忆与工具详情都砍，只留工具名单（保证"名字仍可发现"）
 *
 * 回滚开关（无需改码）：localStorage['dpp:injectionBudget'] = '0' ⇒ 不设总上限。
 */

export const INJECTION_BUDGET_KEY = 'dpp:injectionBudget';

/** 目录 + 记忆的总上限（字节）。取值依据：13.6KB 已进入高报错区，711B 稳定。 */
export const INJECTION_TOTAL_MAX_BYTES = 6_000;

export type InjectionMode = 'full' | 'no-memory' | 'names-only';

export interface InjectionBudgetInput {
  /** 系统提示骨架（不含目录/记忆）的字节数。 */
  baseBytes: number;
  memoryBytes: number;
  toolsBytes: number;
  /** 只保留工具名单时 tools 段的字节数。 */
  namesOnlyBytes: number;
  /** 上限；<=0 表示不限制。 */
  maxBytes?: number;
}

/** 决定本轮注入形态（纯函数）。 */
export function decideInjectionBudget(input: InjectionBudgetInput): InjectionMode {
  const max = input.maxBytes ?? INJECTION_TOTAL_MAX_BYTES;
  if (!(max > 0)) return 'full';
  const base = Math.max(0, input.baseBytes);
  const mem = Math.max(0, input.memoryBytes);
  const tools = Math.max(0, input.toolsBytes);
  if (base + mem + tools <= max) return 'full';
  if (base + tools <= max) return 'no-memory';
  return 'names-only';
}

/** 读取回滚开关：'0' ⇒ 不设上限。 */
export function readInjectionBudgetMaxBytes(
  storage?: { getItem(key: string): string | null } | null,
): number {
  try {
    const raw = storage?.getItem(INJECTION_BUDGET_KEY);
    if (raw === '0') return 0;
    if (raw) {
      const n = Number.parseInt(raw, 10);
      if (Number.isFinite(n) && n > 0) return n;
    }
  } catch {
    // 读不到就用默认值
  }
  return INJECTION_TOTAL_MAX_BYTES;
}

/** 记忆段默认字节上限（实测 9.3KB 会被服务端拒收；711B 全程稳定）。 */
export const MEMORY_CAP_BYTES = 2_000;

export const MEMORY_CAP_KEY = 'dpp:memoryCap';

/** 读取记忆字节上限：'0' ⇒ 不限制。 */
export function readMemoryCapBytes(
  storage?: { getItem(key: string): string | null } | null,
): number {
  try {
    const raw = storage?.getItem(MEMORY_CAP_KEY);
    if (raw === '0') return 0;
    if (raw) {
      const n = Number.parseInt(raw, 10);
      if (Number.isFinite(n) && n >= 0) return n;
    }
  } catch {
    // 读不到用默认
  }
  return MEMORY_CAP_BYTES;
}

/** 按字节上限裁剪记忆（从尾部丢，保持稳定顺序 ⇒ 前缀稳定）。 */
export function capMemoriesByBytes<T>(
  memories: readonly T[],
  maxBytes: number,
  render: (list: readonly T[]) => string,
): readonly T[] {
  if (!(maxBytes > 0)) return [...memories];
  const out = [...memories];
  while (out.length > 0) {
    const bytes = new TextEncoder().encode(render(out)).length;
    if (bytes <= maxBytes) break;
    out.pop();
  }
  return out;
}
