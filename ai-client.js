// 本次使用的是智谱AI（基于 Ollama），但设计了一个通用的 AIClient 类，支持多种 AI 模型（如 OpenAI、Claude）和自定义 API。

// 优势：
// 新增 AI？只需在 switch 中加 case（无需改主流程）
// Prompt 模板化：业务需求通过 requirements 注入（解耦）
// 输出标准化：始终返回 { pageCode, testCode }


// ai-e2e-tests/ai-client.js


// 一个流行的 HTTP 客户端库，用于发送网络请求到 AI 模型 API
// axios 是一个用于发送 HTTP 请求的 Node.js 库
const axios = require('axios');
// Node.js 内置模块，用来读取本地配置文件（如 ai-config.json）
const fs = require('fs');



/**
 * AI 客户端 
 * 构造函数接收一个可选参数 configPath，默认为 'ai-config.json'。
 * 使用 fs.readFileSync 同步读取 JSON 配置文件，并解析成 JS 对象存入 this.config。
 */
class AIClient {
  constructor(configPath = 'ai-config.json') {
    this.config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  }

  // 统一调用接口（所有 AI 归一化处理）
  // requirements 是用户传入的需求对象，包含页面名、测试名、选择器等上下文。
  // 解构出配置项，用于后续构建 AI 请求
  async generateCode(requirements) {
    // const { aiProvider, model, endpoint, apiKey, promptTemplate, temperature, timeout } = this.config;
    const { 
      aiProvider, model, endpoint, apiKey, promptTemplate, 
      temperature, timeout, pollInterval = 3000, maxRetries = 20, resultEndpoint 
    } = this.config;
    
    // 1. 动态填充 Prompt（业务需求注入）  将预定义的 promptTemplate 中的占位符替换为实际值
    // =========================================================================================
    // 实现“业务需求注入”，让 AI 能基于具体上下文生成更准确的代码
    const prompt = promptTemplate
      .replace('{pageName}', requirements.pageName)
      .replace('{testName}', requirements.testName)
      .replace('{selectors}', requirements.selectors);

    // 2. 构建请求（按 不同AI厂商 Provider 适配）
    // =========================================================================================
    let requestData, headers = {};
    let isAsync = aiProvider === 'zhipu-async'; // 智谱AI的异步接口需要特殊处理,先将配置文件的值调整下
     // 构建请求
    if (isAsync) {
      requestData = {
        model,
        messages: [
          { role: 'user', content: prompt }
        ],
        temperature
      };
      headers = {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      };
    } else {
      // 原有 sync 逻辑（保持不变）
        switch (aiProvider) {

          // Ollama 的 API 设计比较简单，直接传 model、prompt 和一些选项，特点：不需要 Authorization；使用 /api/generate 接口
          // stream: false 表示不启用流式输出（一次性返回结果）、temperature 控制生成随机性（越低越稳定）
          case 'ollama':
            requestData = { model, prompt, stream: false, options: { temperature } };
            break;
          // OpenAI 的 API 设计更复杂，要求 messages 数组（标准 ChatML，格式支持多轮对话），需要 Authorization 头，必须带 Bearer Token 认证；
          // 使用 /v1/chat/completions 接口
          case 'openai':
            requestData = { 
              model, 
              messages: [{ role: 'user', content: prompt }], 
              temperature 
            };
            headers = { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' };
            break;
          // Claude 的 API 设计也比较独特，要求 content 数组（每个元素包含 text 字段），需要 x-api-key 头认证，必须指定 anthropic-version 版本号；
          case 'claude':
            requestData = { 
              model, 
              messages: [{ role: 'user', content: prompt }], 
              max_tokens: 4096,
              temperature 
            };
            headers = { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' };
            break;

          // 新增case,我调用的是智谱AI的GLM模型,使用的是兼容OpenAI风格的异步Chat接口,不跟openai冲突
          case 'zhipu': // ← 复用 openai 结构，但走不同 endpoint
          requestData = {
            model,
            messages: [
              { role: 'system', content: '你是一个测试代码生成助手。' },
              { role: 'user', content: prompt }
            ],
            temperature
          };
          // 模型调用示例显示:--header 'Authorization: Bearer <token>' \
          // --header 'Content-Type: application/json' \
          headers['Content-Type'] = 'application/json';
          headers['Authorization'] = `Bearer ${apiKey}`;
          break;
          
            
          default: // custom  自定义结构，支持任意兼容服务 可拓展性强
            requestData = { prompt, model, temperature };
            if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
        }
      }

    // 3. 调用 AI（标准 HTTP）
    // =========================================================================================
    // 打印日志提示正在调用哪个 AI、使用 axios.post 发送请求到目标 endpoint、设置请求头和超时时间（防止卡死）
    // ⚠️ 注意：
    //   endpoint 在配置中定义，例如：
    //   Ollama：http://localhost:11434/api/generate
    //   OpenAI：https://api.openai.com/v1/chat/completions
    //   Claude：https://api.anthropic.com/v1/messages
    console.log(`🤖 调用 ${aiProvider.toUpperCase()} 生成代码...`);
    try{
      const res = await axios.post(endpoint, requestData, { 
        headers, 
        timeout 
      });
      if (isAsync) {
        console.log('✅ 异步任务已提交，ID:', res.data.request_id);
        console.log('📡 AI 返回的完整数据:', JSON.stringify(res.data, null, 2));
        return await this.pollForResult(res.data.request_id, resultEndpoint, apiKey, pollInterval, maxRetries);
      } else {
        console.log('📡 收到 AI 响应');
        console.log('📡 AI 返回的完整数据:', JSON.stringify(res.data, null, 2));
        return this._extractCodeBlocks(res.data, aiProvider);
      }
    }catch (err) {
      throw new Error(err.response?.data || err.message);
    }
  }

  // 轮询异步任务结果（适用于智谱AI的异步接口）
  async pollForResult(taskId, resultEndpoint, apiKey, interval, maxRetries) {
    const url = `${resultEndpoint}/${taskId}`;
    const headers = {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    };
  
    console.log(`⏳ 开始轮询任务结果: ${taskId}，每 ${interval}ms 查询一次`);
  
    for (let i = 0; i < maxRetries; i++) {
      try {
        const res = await axios.get(url, { headers, timeout: 10000 });
  
        const data = res.data;
  
        // 打印当前状态（可选）
        console.log(`🔁 [${i+1}] 当前状态:`, data.task_status);
  
        if (data.task_status === 'SUCCESS') {
          console.log('🎉 任务成功完成！');
          
          // 提取 content（与 OpenAI 兼容格式）
          const content = data.choices[0]?.message?.content;
          if (!content) {
            throw new Error('AI 返回内容为空');
          }
  
          // 复用原有提取逻辑
          return this._extractCodeBlocks({ choices: data.choices }, 'zhipu');
  
        } else if (data.task_status === 'FAILED' || data.task_status === 'FAIL') {
          throw new Error(`任务失败: ${data.error?.message || '未知错误'}`);
        }
  
        // 继续轮询
      } catch (err) {
        if (err.response) {
          throw new Error(`轮询出错: ${JSON.stringify(err.response.data)}`);
        } else {
          console.warn(`⚠️ 轮询第 ${i+1} 次失败:`, err.message);
        }
      }
  
      // 等待下一轮
      if (i < maxRetries - 1) {
        await this.sleep(interval);
      }
    }
  
    throw new Error(`❌ 超时：任务 ${taskId} 在 ${maxRetries * interval / 1000} 秒内未完成`);
  }
  
  // 辅助函数：延迟等待
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  

   

    // 打印 AI 返回的完整数据，方便调试和验证响应结构（尤其是适配不同 AI 时非常有用）
    // 打印时发现,返回结果状态为处理中,我拿到的是"中间状态",而不是真正AI输出,我调用的是异步推理接口
    // 它不会立即返回生成内容，而是先返回一个“任务 ID”，表示“正在处理中”
    // {
    //   "id": "20260213174259ad56b23fcb9543f8",
    //   "model": "glm-4.7",
    //   "request_id": "20260213174259ad56b23fcb9543f8",
    //   "task_status": "PROCESSING"
    // }


    //使用异步方式，此日志打印先注释，注释一行，因为它打印的是“处理中”的状态，而不是最终的生成结果。真正的生成结果需要通过轮询接口获取。 
    // console.log('📡 AI 返回的完整数据:', JSON.stringify(res.data, null, 2));


    // 4. 提取代码块（统一后处理）
    // =========================================================================================
    // 根据不同 AI 的响应格式提取代码块，适配性强，确保无论哪个 AI 都能正确解析出 pageCode 和 testCode 
    // 把原始响应交给 _extractCodeBlocks 方法处理，提取出结构化的代码片段

    //使用异步方式，此日志打印先注释，注释两行，因为它打印的是“处理中”的状态，而不是最终的生成结果。真正的生成结果需要通过轮询接口获取。
    // return this._extractCodeBlocks(res.data, aiProvider);
  // }

  // 提取代码块（适配不同 AI 输出格式）
  // 根据 AI 提供商不同，响应结构也不同，因此需要针对性地提取内容：
  // OpenAI	response.choices[0].message.content
  // Claude	response.content[0].text
  // Ollama	response.response（直接字段）  其他情况兜底取 response.response 或整个响应体
  _extractCodeBlocks(response, provider) {
    let content = '';
    try{
      if (provider === 'openai' || provider === 'zhipu') {
        if (response.choices && response.choices.length > 0) {
          content = response.choices[0].message.content;
        }
      }else if (provider === 'claude') {
        if (response.content && Array.isArray(response.content)) {
        content = response.content[0].text;
        }
      }else content = response.response || response; // Ollama/custom

      // 👉 关键修复：确保 content 是字符串
      if (typeof content !== 'string') {
        console.error('❌ content 不是字符串:', typeof content, content);
        content = String(content); // 强制转字符串，防止崩溃
      }

      
      // 提取代码块（假设 AI 输出中代码块用 ```typescript 包裹，且 pageCode 在前，testCode 在后）
      // 处理过程：
      // 1. `split('```typescript')` → 分割成三段：[前文, 第一段代码+```, 第二段代码+```]
      // 2. `.slice(1)` → 取后两段代码部分
      // 3. `blocks[0]` → 第一个代码块 → 切掉后面的 ```` 得到纯代码
      // 4. 返回结构化对象：包含 `pageCode` 和 `testCode`
      // ✅ 最终返回：
      // ```js
      // {
      //   pageCode: "export class LoginPage { ... }",
      //   testCode: "describe('Login Test', ...) { ... }"
      // }
      const blocks = content.split('```typescript').slice(1);
      return {
        pageCode: blocks[0]?.split('```')[0].trim() || '',
        testCode: blocks[1]?.split('```')[0].trim() || ''
      };
    }catch (err) {
      console.error('🟥 提取代码块时出错:', err.message);
      return { pageCode: '', testCode: '' };
    }   
  }
}
// 将 AIClient 类导出，供其他脚本导入使用，比如测试生成器或 CLI 工具
module.exports = AIClient;

// =============================================================
// 总结:这个类的核心能力
// ✅ 多平台支持	支持 Ollama、OpenAI、Claude、自定义 API
// ✅ 配置驱动	所有参数从 JSON 文件读取，无需改代码
// ✅ 动态 Prompt	支持变量注入，提升生成准确性
// ✅ 统一接口	外部只需调用 generateCode()，内部自动适配
// ✅ 结构化输出	自动提取两个 TypeScript 代码块，便于写入文件
