/**
 * 元推理续轮放宽（2026-12-01）。
 *
 * 现场：模型收到工具目录后先写大段"我准备调用 shell_status…"再被截断（3,052 tok），
 * 正文命中 looksLikeMetaReasoning ⇒ 闸门直接挡住续轮 ⇒ 工具永远不执行、页面像"没反应"。
 *
 * 规则：**若本轮没有任何工具被执行**，允许突破 meta 闸一次，并追加"直接输出工具标签"的纠偏。
 * 每轮最多一次；已有工具执行时不放宽（那是正常流程，不该再续）。
 */
export interface MetaReasoningContinuationInput {
  /** 正文被判定为元推理。 */
  looksMeta: boolean;
  /** 本轮是否已有工具执行完成。 */
  hadToolExecutions: boolean;
  /** 本轮是否已用过这次放宽。 */
  alreadyRelaxed: boolean;
}

export function shouldContinueAfterMetaReasoning(input: MetaReasoningContinuationInput): boolean {
  if (!input.looksMeta) return false;
  if (input.hadToolExecutions) return false;
  if (input.alreadyRelaxed) return false;
  return true;
}
