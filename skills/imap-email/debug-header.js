const Imap = require('imap');
const fs = require('fs');
const path = require('path');

const imap = new Imap({
  user: '1005074750@qq.com',
  password: 'dvfeonpzpwrobcgh',
  host: 'imap.qq.com',
  port: 993,
  tls: true,
  authTimeout: 30000
});

imap.once('ready', function() {
  console.log('连接成功');
  
  imap.openBox('INBOX', false, function(err, box) {
    if (err) { console.log('错误:', err.message); imap.end(); return; }
    
    console.log('总邮件数:', box.messages.total);
    
    // 获取最新一封邮件
    imap.fetch(box.messages.total + ':' + box.messages.total, {
      bodies: 'HEADER',
      markSeen: false
    }).on('message', function(msg, seqno) {
      console.log('处理邮件 #', seqno);
      
      let headerData = '';
      
      msg.on('body', function(stream, info) {
        stream.on('data', function(chunk) {
          headerData += chunk.toString('utf8');
        });
        stream.on('end', function() {
          console.log('Header 长度:', headerData.length);
          console.log('Header 内容（前500字符）:');
          console.log(headerData.slice(0, 500));
        });
      });
      
      msg.once('attributes', function(attrs) {
        console.log('UID:', attrs.uid, 'Flags:', attrs.flags);
        console.log('未读?', !attrs.flags.includes('\\Seen'));
      });
    }).on('end', function() {
      console.log('获取完成');
      imap.end();
    });
  });
});

imap.once('error', function(err) {
  console.log('错误:', err.message);
});

imap.connect();
