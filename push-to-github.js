// push-to-github.js (ESM 版本)
import { Octokit } from '@octokit/rest';
import dotenv from 'dotenv';
// import { execSync } from 'child_process';
// ✅ 正确导入这些工具函数
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { execSync } from 'child_process';

// // 初始化环境变量
// dotenv.config();

// 👇 添加这三行：手动加载 .env 文件
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = resolve(__dirname, '.env');

console.log('🔍 当前目录:', __dirname);
console.log('📄 加载 .env 路径:', envPath);

const result = dotenv.config({ path: envPath });
if (result.error) {
  console.error('❌ dotenv 加载失败:', result.error);
} else {
  console.log('✅ dotenv 加载成功，内容:', result.parsed);
}

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const REPO_OWNER = process.env.REPO_OWNER;
const REPO_NAME = process.env.REPO_NAME;

async function main() {
  if (!GITHUB_TOKEN) {
    console.error('❌ 缺少 GITHUB_TOKEN，请检查 .env 文件');
    process.exit(1);
  }
  if (!REPO_OWNER || !REPO_NAME) {
    console.error('❌ 缺少 REPO_OWNER 或 REPO_NAME，请在 .env 中设置');
    process.exit(1);
  }

   const branchName = `ai-pom-${Date.now()}`;   // 生成一个唯一的分支名
  // 避免使用纯 ai-xxx 这种可能被当成自动化垃圾分支的格式
  // const branchName = `feat/pom-gen-${Date.now()}`;  // 使用 feat/ 前缀  
  const commitMsg = '🤖 AI 自动生成 POM 测试代码';

  try {
    // 检查是否有变更
    const status = execSync('git status --porcelain').toString().trim();
    if (!status) {
      console.log('📭 当前没有需要提交的更改');
      return;
    }

    // 创建新分支
    execSync(`git checkout -b ${branchName}`);
    console.log(`✅ 已创建分支: ${branchName}`);

    // 添加并提交
    execSync('git add .');
    execSync(`git commit -m "${commitMsg}"`);
    console.log('📦 已提交所有变更');

    // 推送到远程
    execSync(`git push origin ${branchName} --set-upstream`);
    console.log('🚀 已推送到 GitHub 远程仓库');

    // 创建 Pull Request
    const octokit = new Octokit({ auth: GITHUB_TOKEN });
    const prResponse = await octokit.pulls.create({
      owner: REPO_OWNER,
      repo: REPO_NAME,
      title: '🚀 AI 自动生成测试代码',
      head: branchName,
      base: 'main',  // 主分支名，根据项目改为 main/master
      body: `
本次 PR 由 AI 自动化流程生成。

🔧 请人工审查：
- 页面对象选择器是否准确？
- 测试逻辑是否完整？

✅ 审核通过后可合并。
      `,
    });

    console.log(`🎉 成功创建 Pull Request！`);
    console.log(`🔗 查看地址: ${prResponse.data.html_url}`);
  } catch (err) {
    if (err.status === 404) {
      console.error('❌ 仓库不存在或认证失败，请检查 REPO_OWNER/REPO_NAME 是否正确');
    } else if (err.message.includes('Permission denied')) {
      console.error('❌ Git 权限拒绝，请检查 SSH 或 HTTPS 认证配置');
    } else {
      console.error('❌ 操作失败:', err.message);
    }
    process.exit(1);
  }
}

// 启动主函数
main();
