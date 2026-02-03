#!/usr/bin/env node
/**
 * QQ 邮箱新邮件检查 + 飞书提醒 (Node.js 原生版)
 */

const Imap = require('imap-simple');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SKILL_DIR = '/Users/huangjiazhi/.clawdbot/skills/imap-email';
const STATE_FILE = path.join(SKILL_DIR, '.last-email-uid');
const LOG_FILE = path.join(SKILL_DIR, '.email-check.log');

const config = {
  imap: {
    user: '1005074750@qq.com',
    password: 'dvfeonpzpwrobcgh',
    host: 'imap.qq.com',
    port: 993,
    tls: true,
    authTimeout: 30000
  }
};

function log(msg) {
  const time = new Date().toISOString().slice(0, 19).replace('T', ' ');
  fs.appendFileSync(LOG_FILE, `[${time}] ${msg}\n`);
  console.log(msg);
}

function getLastUid() {
  try { return parseInt(fs.readFileSync(STATE_FILE, 'utf8').trim()) || 0; } 
  catch { return 0; }
}

function saveLastUid(uid) {
  fs.writeFileSync(STATE_FILE, uid.toString());
}

function sendFeishu(text) {
  try {
    execSync(`clawdbot message send --channel feishu --message "${text}"`, { encoding: 'utf8', timeout: 10000 });
    log('✅ 飞书消息已发送');
  } catch (e) {
    log('❌ 飞书消息失败: ' + e.message);
  }
}

async function checkEmail() {
  log('📬 开始检查邮件...');
  
  try {
    const connection = await Imap.connect(config);
    await connection.openBox('INBOX');
    
    // 搜索未读邮件
    const searchCriteria = ['UNSEEN'];
    const fetchOptions = { bodies: ['HEADER'], struct: true };
    const messages = await connection.search(searchCriteria, fetchOptions);
    
    connection.end();
    
    if (messages.length === 0) {
      log('✅ 无新邮件');
      return;
    }
    
    log(`📧 发现 ${messages.length} 封未读邮件`);
    
    const lastUid = getLastUid();
    // IMAP UID 可能需要从 messages 中获取
    const newCount = messages.length; // 简化：只通知数量
    
    // 获取最新邮件信息
    const latest = messages[messages.length - 1];
    const header = latest.parts[0].body;
    
    const from = header.from?.[0]?.address || '未知';
    const subject = header.subject?.[0] || '(无主题)';
    const date = header.date?.[0] || new Date().toISOString();
    
    const msg = `📬 新邮件\n\n来自: ${from}\n主题: ${subject}\n时间: ${date}`;
    sendFeishu(msg);
    
    // 更新状态（使用邮件数量作为标记）
    saveLastUid(messages.length);
    log('✅ 检查完成');
    
  } catch (e) {
    log('❌ 错误: ' + e.message);
  }
}

checkEmail();
