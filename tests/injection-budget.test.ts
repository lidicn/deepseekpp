import { describe, expect, it } from 'vitest';
import { decideInjectionBudget, INJECTION_TOTAL_MAX_BYTES, readInjectionBudgetMaxBytes } from '../core/prompt/injection-budget';

describe('注入总预算（2026-11-30 体积回归）', () => {
  const base = { baseBytes: 600, memoryBytes: 9_286, toolsBytes: 6_763, namesOnlyBytes: 900 };

  it('★★ 目录+记忆都超上限（实测 9.3KB+6.8KB）⇒ 退到只列工具名', () => {
    expect(decideInjectionBudget(base)).toBe('names-only');
  });

  it('★★ 记忆超大但目录放得下 ⇒ 先砍记忆、保完整目录', () => {
    expect(decideInjectionBudget({ ...base, toolsBytes: 4_000 })).toBe('no-memory');
  });

  it('★★ 连目录都放不下时退到只列工具名', () => {
    expect(decideInjectionBudget({ ...base, memoryBytes: 0, toolsBytes: 20_000 })).toBe('names-only');
  });

  it('★ 体积正常时全量注入（722B 场景）', () => {
    expect(decideInjectionBudget({ baseBytes: 600, memoryBytes: 0, toolsBytes: 122, namesOnlyBytes: 60 })).toBe('full');
  });

  it('★ 回滚开关 0 表示不限制', () => {
    expect(decideInjectionBudget({ ...base, maxBytes: 0 })).toBe('full');
  });

  it('负控：边界值恰好等于上限时仍算全量', () => {
    const exactly = { baseBytes: 600, memoryBytes: 2_000, toolsBytes: INJECTION_TOTAL_MAX_BYTES - 2_600, namesOnlyBytes: 100 };
    expect(decideInjectionBudget(exactly)).toBe('full');
  });

  it('读取开关：无值用默认，0 用不限，数字用自定义', () => {
    expect(readInjectionBudgetMaxBytes(null)).toBe(INJECTION_TOTAL_MAX_BYTES);
    expect(readInjectionBudgetMaxBytes({ getItem: () => '0' })).toBe(0);
    expect(readInjectionBudgetMaxBytes({ getItem: () => '3000' })).toBe(3_000);
    expect(readInjectionBudgetMaxBytes({ getItem: () => 'abc' })).toBe(INJECTION_TOTAL_MAX_BYTES);
  });
});
