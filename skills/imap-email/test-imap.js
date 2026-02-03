const imaps = require('imap-simple');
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

async function test() {
  console.log('1. 连接中...');
  const conn = await imaps.connect(config);
  console.log('2. 连接成功');
  
  console.log('3. 打开收件箱...');
  await conn.openBox('INBOX');
  console.log('4. 收件箱已打开');
  
  console.log('5. 搜索未读邮件...');
  const start = Date.now();
  const msgs = await conn.search(['UNSEEN']);
  console.log('6. 搜索完成，耗时:', Date.now() - start, 'ms');
  console.log('未读邮件数:', msgs.length);
  
  conn.end();
  console.log('7. 完成');
}

test().catch(e => console.log('错误:', e.message));
