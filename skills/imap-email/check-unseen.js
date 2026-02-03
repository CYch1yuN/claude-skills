#!/usr/bin/env node
/**
 * QQ 邮箱新邮件检查脚本
 */

const Imap = require('imap');
const fs = require('fs');
const path = require('path');

const LOG_FILE = path.join(__dirname, '.email-check.log');
const STATE_FILE = path.join(__dirname, '.last-checked-uid');

const imap = new Imap({
  user: '1005074750@qq.com',
  password: 'dvfeonpzpwrobcgh',
  host: 'imap.qq.com',
  port: 993,
  tls: true,
  authTimeout: 30000
});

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

function parseHeader(headerData) {
  const fromMatch = headerData.match(/^From:.*$/m);
  const subjectMatch = headerData.match(/^Subject:.*$/m);
  
  let from = fromMatch ? fromMatch[0].replace(/From:\s*/i, '').trim() : '未知';
  let subject = subjectMatch ? subjectMatch[0].replace(/Subject:\s*/i, '').trim() : '(无主题)';
  
  const fromEmailMatch = from.match(/<(.+)>/);
  if (fromEmailMatch) from = fromEmailMatch[1];
  
  try {
    if (subject.includes('=?') && subject.includes('?=')) {
      subject = decodeURIComponent(escape(subject));
    }
  } catch(e) {}
  
  return { from, subject };
}

imap.once('ready', function() {
  log('📬 检查邮件...');
  
  imap.openBox('INBOX', false, function(err, box) {
    if (err) { log('错误: ' + err.message); imap.end(); return; }
    
    const total = box.messages.total;
    const lastChecked = getLastUid();
    log(`总邮件: ${total}, 上次检查: ${lastChecked}`);
    
    if (total === 0) { log('✅ 邮箱为空'); imap.end(); return; }
    
    // 获取最新邮件
    imap.fetch(total + ':' + total, {
      bodies: 'HEADER',
      markSeen: false
    }).on('message', function(msg, seqno) {
      let headerData = '';
      let msgInfo = { uid: 0, unseen: false };
      
      // 先收集所有数据
      const bodyDone = new Promise(resolve => {
        msg.on('body', function(stream) {
          stream.on('data', c => headerData += c.toString('utf8'));
          stream.on('end', resolve);
        });
      });
      
      msg.once('attributes', function(attrs) {
        msgInfo.uid = attrs.uid;
        msgInfo.unseen = !attrs.flags.includes('\\Seen');
      });
      
      msg.on('end', function() {
        // 等 body 数据收集完成
        bodyDone.then(() => {
          if (msgInfo.unseen && msgInfo.uid > lastChecked) {
            const { from, subject } = parseHeader(headerData);
            log(`📧 新邮件: ${from} - ${subject}`);
            
            console.log('__RESULT__');
            console.log(JSON.stringify({ from, subject, uid: msgInfo.uid }));
            
            saveLastUid(msgInfo.uid);
            log('✅ 已记录');
          } else {
            log('✅ 没有新邮件');
          }
        });
      });
    }).on('end', function() {
      imap.end();
    });
  });
});

imap.once('error', function(err) {
  log('❌ IMAP 错误: ' + err.message);
});

imap.connect();
