#!/usr/bin/env node
/**
 * QQ 邮箱新邮件检查 + 飞书提醒脚本
 * 运行方式: node check-email-and-notify.js
 */

const path = require('path');
const dotenv = require('dotenv');
const { execSync } = require('child_process');

// 加载环境变量
dotenv.config({ path: path.join(__dirname, '.env') });

const STATE_FILE = path.join(__dirname, '.last-email-uid');

// 获取上次检查的最大 UID
function getLastUid() {
  try {
    return parseInt(require('fs').readFileSync(STATE_FILE, 'utf8').trim()) || 0;
  } catch {
    return 0;
  }
}

// 保存当前最大 UID
function saveLastUid(uid) {
  require('fs').writeFileSync(STATE_FILE, uid.toString());
}

// 发送飞书消息
function sendFeishuMessage(text) {
  const messageCmd = `clawdbot message send --channel feishu --message "${text}"`;
  try {
    execSync(messageCmd, { encoding: 'utf8' });
    console.log('✅ 飞书消息已发送');
  } catch (err) {
    console.error('❌ 飞书消息发送失败:', err.message);
  }
}

async function main() {
  console.log('📬 检查新邮件...');

  try {
    // 获取未读邮件
    const result = execSync(
      `node ${path.join(__dirname, 'scripts/imap.js')} check --unseen`,
      { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 }
    );

    const emails = JSON.parse(result);
    const lastUid = getLastUid();
    const newEmails = emails.filter(e => e.uid > lastUid);

    if (newEmails.length === 0) {
      console.log('✅ 没有新邮件');
      return;
    }

    console.log(`📧 发现 ${newEmails.length} 封新邮件`);

    // 发送提醒
    const count = newEmails.length;
    const sender = newEmails[0].from;
    const subject = newEmails[0].subject;
    const date = newEmails[0].date;

    // 简洁的飞书消息
    const feishuMsg = `📬 新邮件提醒\n\n${count} 封新邮件\n\n最新一封：\n来自：${sender}\n主题：${subject}\n时间：${date}`;

    sendFeishuMessage(feishuMsg);

    // 更新状态
    const maxUid = Math.max(...newEmails.map(e => e.uid));
    saveLastUid(maxUid);

  } catch (err) {
    console.error('❌ 检查邮件失败:', err.message);
    process.exit(1);
  }
}

main();
