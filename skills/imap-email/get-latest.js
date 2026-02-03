const Imap = require('imap');

const imap = new Imap({
  user: '1005074750@qq.com',
  password: 'dvfeonpzpwrobcgh',
  host: 'imap.qq.com',
  port: 993,
  tls: true,
  authTimeout: 30000
});

imap.once('ready', function() {
  imap.openBox('INBOX', false, function(err, box) {
    if (err) { console.log('错误:', err.message); imap.end(); return; }
    
    // 获取最新一封未读邮件
    imap.fetch(box.messages.total + ':' + box.messages.total, {
      bodies: 'HEADER',
      markSeen: false
    }).on('message', function(msg, seqno) {
      let headerData = '';
      
      msg.on('body', function(stream, info) {
        stream.on('data', function(chunk) {
          headerData += chunk.toString('utf8');
        });
        stream.on('end', function() {
          // 提取 From
          const fromMatch = headerData.match(/^From:.*$/m);
          const subjectMatch = headerData.match(/^Subject:.*$/m);
          const dateMatch = headerData.match(/^Date:.*$/m);
          
          console.log('From:', fromMatch ? fromMatch[0].replace(/From:\s*/i, '') : '未知');
          console.log('Subject:', subjectMatch ? subjectMatch[0].replace(/Subject:\s*/i, '') : '(无主题)');
          console.log('Date:', dateMatch ? dateMatch[0].replace(/Date:\s*/i, '') : '');
        });
      });
    }).on('end', function() {
      imap.end();
    });
  });
});

imap.once('error', function(err) {
  console.log('错误:', err.message);
});

imap.connect();
