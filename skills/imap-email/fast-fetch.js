const Imap = require('imap');

const imap = new Imap({
  user: '1005074750@qq.com',
  password: 'dvfeonpzpwrobcgh',
  host: 'imap.qq.com',
  port: 993,
  tls: true,
  authTimeout: 30000
});

function openBox(cb) {
  imap.openBox('INBOX', false, cb);
}

imap.once('ready', function() {
  console.log('1. 连接成功');
  
  openBox(function(err, box) {
    if (err) {
      console.log('打开收件箱失败:', err.message);
      imap.end();
      return;
    }
    console.log('2. 收件箱已打开，总邮件数:', box.messages.total);
    
    // 获取最新的 5 封邮件
    if (box.messages.total === 0) {
      console.log('邮箱是空的');
      imap.end();
      return;
    }
    
    const start = Math.max(1, box.messages.total - 4);
    const end = box.messages.total;
    
    console.log('3. 获取邮件 UID', start, '-', end);
    
    imap.fetch([start + ':' + end], {
      bodies: 'HEADER',
      markSeen: false
    }).on('message', function(msg, seqno) {
      console.log('4. 正在处理邮件 #' + seqno);
      msg.on('body', function(stream, info) {
        let buffer = '';
        stream.on('data', function(chunk) {
          buffer += chunk.toString('utf8');
        });
        stream.on('end', function() {
          // 解析 Header
          const headerText = buffer;
          const fromMatch = headerText.match(/From:.*<(.+)>/) || headerText.match(/From: (\S+)/);
          const subjectMatch = headerText.match(/Subject: (.+)/);
          const dateMatch = headerText.match(/Date: (.+)/);
          
          const from = fromMatch ? fromMatch[1] : '未知';
          const subject = subjectMatch ? subjectMatch[1] : '(无主题)';
          const date = dateMatch ? dateMatch[1] : '';
          
          console.log('5. 邮件信息 - 发件人:', from, '主题:', subject);
          
          // 检查是否未读
          // 需要在 attributes 中检查
        });
      });
      msg.once('attributes', function(attrs) {
        const unseen = !attrs.flags.includes('\\Seen');
        if (unseen) {
          console.log('这是一封未读邮件!');
        }
      });
    }).on('end', function() {
      console.log('6. 获取完成');
      imap.end();
    });
  });
});

imap.once('error', function(err) {
  console.log('连接错误:', err.message);
});

imap.once('end', function() {
  console.log('7. 连接关闭');
});

imap.connect();
