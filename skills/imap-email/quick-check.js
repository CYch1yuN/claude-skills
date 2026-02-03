const imaps = require('imap-simple');
const { execSync } = require('child_process');

const config = {
  imap: {
    user: '1005074750@qq.com',
    password: 'dvfeonpzpwrobcgh',
    host: 'imap.qq.com',
    port: 993,
    tls: true,
    authTimeout: 60000
  }
};

async function main() {
  console.log('开始检查...');
  const start = Date.now();
  
  const conn = await imaps.connect(config);
  await conn.openBox('INBOX');
  console.log('收件箱已打开');
  
  // 获取最新的 5 封邮件（不分是否已读）
  // 先按日期排序获取最新的
  const msgs = await conn.search(['ALL'], {
    bodies: ['HEADER'],
    limit: 5
  });
  
  console.log('获取到最新邮件:', msgs.length);
  
  // 检查这些邮件是否有未读的
  const unseen = msgs.filter(m => !m.attributes.flags.includes('\\Seen'));
  console.log('其中未读邮件:', unseen.length);
  
  if (unseen.length > 0) {
    const latest = unseen[unseen.length - 1];
    const header = latest.parts[0].body;
    const from = header.from?.[0]?.address || '未知';
    const subject = header.subject?.[0] || '(无主题)';
    
    console.log('最新未读 - 发件人:', from, '主题:', subject);
    
    // 发送飞书消息
    const msg = '📬 新邮件提醒\n\n来自: ' + from + '\n主题: ' + subject;
    try {
      execSync('clawdbot message send --channel feishu --message "' + msg + '"', { encoding: 'utf8', timeout: 10000 });
      console.log('✅ 飞书消息已发送');
    } catch(e) {
      console.log('❌ 飞书消息失败:', e.message);
    }
  } else {
    console.log('没有新邮件');
  }
  
  conn.end();
  console.log('完成，耗时:', (Date.now() - start) / 1000, '秒');
}

main().catch(e => console.log('错误:', e.message));
