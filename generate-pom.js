// ai-e2e-tests/generate-pom.js

// AIClient：是我们之前分析过的自定义类，封装了调用 Ollama / OpenAI / Claude 等 AI 模型的能力。
// fs：Node.js 内置模块，用于创建目录、写入文件。
const AIClient = require('./ai-client');
const fs = require('fs');

// 使用 async 是因为我们要：
// 调用异步的 AI 接口（await client.generateCode()）
// 等待用户输入确认（await new Promise(...)）
async function main() {
  // 1. 定义测试需求（您只需改这里！）
//======================================================================= 
// pageName	生成的页面对象类名，如 BaiduSearchPage.ts
// testName	测试文件名，输出为 baidu-search.spec.ts
// selectors	页面元素的选择器描述，供 AI 理解结构
// businessFlow	业务流程描述，告诉 AI “要做什么”
// 💡 下面模拟的是一个典型的 E2E 场景：
// 打开百度 → 输入关键词 → 点击搜索 → 断言第一条结果是否包含“国乒”
  const requirements = {
    pageName: 'PaiduSearchPage',
    testName: 'paidu-search',
    selectors: '搜索框=#kw，按钮=#su，结果标题=.c-container h3（取 first()）',
    businessFlow: '打开百度 → 搜索"乒乓球亚洲杯" → 验证第一条结果标题含"国乒"'
  };

  // 2. 调用 AI 生成
//======================================================================= 
// 实例化 AIClient，读取配置文件（默认 ai-config.json）
// 调用 .generateCode(requirements) 方法，传入需求
// 返回两个字符串：
// pageCode：TypeScript 类（页面对象）
// testCode：测试用例代码（如 Playwright 或 Puppeteer 脚本）
// 📌 提示：这部分会触发 HTTP 请求到本地或云端的大模型服务。
  const client = new AIClient();
  const { pageCode, testCode } = await client.generateCode(requirements);

  // 3. 保存文件
//======================================================================= 
// 使用 fs 模块创建目录（如果不存在）并写入文件
// (1) mkdirSync(..., { recursive: true })
  // 创建多级目录 tests/pages，如果不存在就自动创建（类似 mkdir -p）
// (2) writeFileSync(...)
  // 将 AI 生成的代码写入磁盘：
  // 页面对象 → tests/pages/BaiduSearchPage.ts
  // 测试脚本 → tests/baidu-search.spec.ts
  // ✅ 成功落地 AI 输出，变成真实可用的测试代码。
  fs.mkdirSync('tests/pages', { recursive: true });
  fs.writeFileSync(`tests/pages/${requirements.pageName}.ts`, pageCode);
  fs.writeFileSync(`tests/${requirements.testName}.spec.ts`, testCode);
  
  // 给用户明确反馈：哪些文件被创建了
  // 使用 emoji 增强可读性（适合终端工具）
  console.log('✅ POM 代码生成成功！\n');
  console.log('📄 生成文件：');
  console.log(`   - tests/pages/${requirements.pageName}.ts`);
  console.log(`   - tests/${requirements.testName}.spec.ts\n`);
  
  // 4. 人工审核门禁（工程化核心！）
//======================================================================= 
// 🚨 这是最重要的一环：防止 AI 幻觉直接进入生产流程,虽然 AI 很强大，但它可能：
// 生成错误的选择器（比如 .c-container h3 实际并不存在）
// 写出逻辑不通的断言
// 忽略某些边界条件
// 所以这里强制要求人工介入验证，体现了良好的工程实践原则：
// ✅ AI 辅助生成 ≠ 全自动上线
  console.log('🔍 请人工审核（关键！）：');
  console.log('   1. 选择器是否匹配当前页面？（F12 验证 .c-container h3）');
  console.log('   2. 断言关键词"国乒"是否需调整？');
  console.log('   3. 业务流程是否完整？\n');
  console.log('✅ 审核通过？按 Enter 继续推送...');
  console.log('❌ 需修改？按 Ctrl+C 退出，修改后重跑本脚本\n');
  
  // 等待人工确认
//======================================================================= 
// 功能说明：
// 启动标准输入监听（process.stdin），暂停程序运行
// 用户按下任意键（通常是 Enter）后，Promise 解析，程序继续
// 如果不想继续，可以按 Ctrl+C 中断脚本
// 🎯 目的：确保每一步都经过人为把关，避免误提交。
  await new Promise(resolve => {
    process.stdin.resume();
    process.stdin.once('data', resolve);
  });
  
// 不直接推送，而是给出清晰指令
// 下一步可能是另一个脚本（如 push-to-github.js）负责 Git 提交和 PR 创建
// 👉 实现了 “生成 → 审核 → 推送” 的三段式流程，非常适合作为 CI/CD 或低代码平台的一部分
  console.log('\n🚀 审核通过！下一步：运行 node push-to-github.js 推送代码');
}

// 执行主函数，并捕获任何错误
//======================================================================= 
// ✅ 错误处理亮点：
// 捕获所有未处理的异常（.catch()）
// 输出清晰的错误信息和排查建议
// 使用 process.exit(1) 表示执行失败（可用于自动化流程判断）
// 📌 特别实用的提示：
// 若使用 Ollama，需确认服务已启动（ollama serve 默认监听 localhost:11434）
// 若使用云端模型（如 OpenAI），检查网络连接和 API Key 是否有效
main().catch(err => {
  console.error('❌ 生成失败:', err.message);
  console.log('\n💡 排查：');
  console.log('   - 检查 ai-config.json 配置是否正确');
  console.log('   - 检查 AI 服务是否运行（Ollama: http://localhost:11434）');
  console.log('   - 检查网络/防火墙（云端 AI 需联网）');
  process.exit(1);
});


// 总结:这个脚本的核心价值
// ✅ AI 自动生成代码	减少重复劳动，提升开发效率
// ✅ 配置灵活	只改 requirements 即可生成新测试
// ✅ 工程化流程设计	生成 → 保存 → 审核 → 推送，闭环管理
// ✅ 人工审核门禁	防止 AI 幻觉污染代码库，保障质量
// ✅ 用户交互友好	终端提示清晰，适合团队协作使用


// 🎯 典型使用场景
// 假设你是 QA 工程师，要做以下事情：
// “我想加一个测试：在淘宝搜索‘iPhone’，验证价格大于5000元”
// 你只需：
// 1. 修改 requirements 中的内容
// 2. 运行命令： node generate-pom.js
// 3. 查看生成的代码，F12 验证选择器是否正确
// 4. 按 Enter 确认
// 5. 运行 node push-to-github.js 提交 PR
// 6. 整个过程几分钟完成，无需从零写代码。

// 🚀 后续优化建议（进阶方向）
// ✅ 支持命令行参数	如 --page=Login --keyword=登录 动态传参
// ✅ 加载 YAML 配置	多个测试用例批量生成
// ✅ 自动打开浏览器验证选择器	结合 Puppeteer 快速预览
// ✅ 集成 Git 提交	自动生成 commit message 和 branch name
// ✅ 日志记录	记录每次生成的时间、模型、prompt 等，便于追溯
