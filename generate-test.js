// ai-e2e-tests/generate-test.js
const { Configuration, OpenAIApi } = require("openai");
require('dotenv').config();

// 1. 配置（敏感信息从环境变量读取！）
const openai = new OpenAIApi(new Configuration({ apiKey: process.env.OPENAI_API_KEY }));

// 2. Prompt 模板（精准控制输出格式）
const prompt = `生成 Playwright TypeScript 测试代码（POM 模式）：
需求：打开百度 → 搜索"乒乓球亚洲杯" → 验证第一条结果标题含"国乒"
要求：
- 创建 pages/baiduSearchPage.ts（含 goto/search/getFirstTitle 方法）
- 创建 tests/baidu-search.spec.ts（调用 POM + 断言）
- 选择器用 .c-container h3（取第一条）
- 用 page.waitForLoadState('networkidle') 等待
- 代码严格符合 Playwright 1.40+ 语法
只输出代码，无解释`;

// 3. 调用 AI 生成
async function generate() {
  const res = await openai.createChatCompletion({
    model: "gpt-4o", // 或 gpt-3.5-turbo（ cheaper）
    messages: [{ role: "user", content: prompt }],
    temperature: 0.2 // 降低随机性
  });

  const codeBlocks = res.data.choices[0].message.content
    .split('```')
    .filter((_, i) => i % 2 === 1); // 提取代码块

  // 4. 保存文件（自动创建目录）
  const fs = require('fs');
  const path = require('path');
  
  // 保存 POM 文件
  fs.mkdirSync('tests/pages', { recursive: true });
  fs.writeFileSync('tests/pages/baiduSearchPage.ts', codeBlocks[0] || '');
  
  // 保存测试文件
  fs.writeFileSync('tests/baidu-search.spec.ts', codeBlocks[1] || '');
  
  console.log('✅ 代码生成成功！请人工审核：');
  console.log('   - tests/pages/baiduSearchPage.ts');
  console.log('   - tests/baidu-search.spec.ts');
}

generate().catch(console.error);
