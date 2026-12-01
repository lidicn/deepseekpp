import { describe, expect, it } from 'vitest';
import { shouldContinueAfterMetaReasoning } from '../core/chat/meta-reasoning-continuation';

describe('元推理续轮放宽（2026-12-01 现场）', () => {
  const base = { looksMeta: true, hadToolExecutions: false, alreadyRelaxed: false };

  it('★★ 只说不动手（无工具执行）⇒ 允许突破一次', () => {
    expect(shouldContinueAfterMetaReasoning(base)).toBe(true);
  });

  it('★★ 本轮已放宽过 ⇒ 不再放宽（防无限续轮）', () => {
    expect(shouldContinueAfterMetaReasoning({ ...base, alreadyRelaxed: true })).toBe(false);
  });

  it('★ 已有工具执行 ⇒ 不放宽（属正常流程）', () => {
    expect(shouldContinueAfterMetaReasoning({ ...base, hadToolExecutions: true })).toBe(false);
  });

  it('负控：不是元推理 ⇒ 不放宽', () => {
    expect(shouldContinueAfterMetaReasoning({ ...base, looksMeta: false })).toBe(false);
  });
});
