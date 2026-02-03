#!/bin/bash
# Email check cron script

LOG_FILE="/tmp/email-cron.log"
echo "$(date '+%Y-%m-%d %H:%M:%S') 开始检查..." >> "$LOG_FILE"

cd /Users/huangjiazhi/.clawdbot/skills/imap-email

node -e "
const Imap = require('imap-simple');
const { execSync } = require('child_process');
const fs = require('fs');

const config = {
  imap: {
    user: '1005074750@qq.com',
    password: 'dvfeonpzpwrobcgh',
    host: 'imap.qq.com',
    port: 993,
    tls: true,
    authTimeout: 20000
  }
};

const STATE_FILE = './.last-email-uid';

function getLastUid() {
  try { return parseInt(fs.readFileSync(STATE_FILE, 'utf8').trim()) || 0; } 
  catch { return 0; }
}

function saveLastUid(uid) {
  fs.writeFileSync(STATE_FILE, uid.toString());
}

function sendFeishu(text) {
  try {
    execSync('clawdbot message send --channel feishu --message \"' + text + '\"', { encoding: 'utf8', timeout: 5000 });
    console.log('✅ 飞书消息已发送');
  } catch (e) {
    console.log('❌ 飞书消息失败: ' + e.message);
  }
}

(async () => {
  console.log('📬 检查邮件...');
  try {
    const connection = await Imap.connect(config);
    await connection.openBox('INBOX');
    const messages = await connection.search(['UNSEEN'], { bodies: ['HEADER'] });
    connection.end();
    
    if (messages.length === 0) {
      console.log('✅ 无新邮件');
      return;
    }
    
    console.log('📧 发现 ' + messages.length + ' 封新邮件');
    
    const lastCount = getLastUid();
    if (messages.length > lastCount) {
      const latest = messages[messages.length - 1];
      const header = latest.parts[0].body;
      const from = header.from?.[0]?.address || '未知';
      const subject = header.subject?.[0] || '(无主题)';
      
      sendFeishu('📬 新邮件\\n\\n来自: ' + from + '\\n主题: ' + subject);
      saveLastUid(messages.length);
    }
  } catch (e) {
    console.log('❌ 错误: ' + e.message);
    process.exit(1);
  }
})();
" >> "$LOG_FILE" 2>&1

echo "$(date '+%Y-%m-%d %H:%M:%S') 完成" >> "$LOG_FILE"
