import { describe, expect, it } from 'vitest';
import { createDefaultToolDescriptors, createToolInvocationCatalog } from '../core/tool/invocation';
import { extractToolCalls } from '../core/interceptor/tool-parser';
import { renderToolFormatReminder } from '../core/prompt/augmentation';

/**
 * 2026-11-30 真机现场：模型收到 9 个工具目录后，输出的却是
 * "I'll call shell_status and then dir." 这类自然语言，没有任何 XML 标签。
 * 本测试离线判定两种可能：
 *   A. 提醒文本没生成 / 调用名列表为空  ⇒ dpp 的锅（名字对不上）
 *   B. 提醒文本正常、解析器也能解析标准 XML ⇒ 模型侧不遵守，需要改提示词
 */
describe('工具调用链路离线自检（2026-11-30）', () => {
  it('默认工具集能生成非空的调用名列表', () => {
    const descriptors = createDefaultToolDescriptors('zh-CN');
    const catalog = createToolInvocationCatalog(descriptors);
    expect(descriptors.length).toBeGreaterThan(0);
    expect(catalog.invocationNames.length).toBeGreaterThan(0);
  });

  it('格式提醒文本里包含真实调用名', () => {
    const descriptors = createDefaultToolDescriptors('zh-CN');
    const reminder = renderToolFormatReminder(descriptors, 'zh-CN');
    expect(reminder.length).toBeGreaterThan(0);
    const catalog = createToolInvocationCatalog(descriptors);
    const first = catalog.invocationNames[0];
    expect(reminder).toContain(first);
  });

  it('解析器能识别标准 XML 调用（round-trip）', () => {
    const descriptors = createDefaultToolDescriptors('zh-CN');
    const catalog = createToolInvocationCatalog(descriptors);
    const name = catalog.invocationNames[0];
    const text = `先说明一句。\n<${name}>{"command":"dir"}</${name}>\n`;
    const calls = extractToolCalls(text, descriptors as never);
    expect(calls.length).toBeGreaterThan(0);
    expect(JSON.stringify(calls)).toContain(name);
  });

  it('解析器不会把「自然语言描述」误判成调用（负控）', () => {
    const descriptors = createDefaultToolDescriptors('zh-CN');
    const text = "I'll call shell_status and then dir. Let me check status first.";
    const calls = extractToolCalls(text, descriptors as never, 'zh-CN');
    expect(calls.length).toBe(0);
  });
});