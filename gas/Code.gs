/**
 * 五洋建設 手配依頼フォーム 送信用 GAS
 * https://github.com/shinshudev/penta-form
 * 
 *  - フォーム(HTML)から POST(JSON) を受け取り、
 *      1) 受付通知メール（添付付き）を ict-support-team@mail.penta-ocean.co.jp へ
 *      2) 確認メールを申込者（email / email2…）へ
 *    送信します。宛先・件名・本文の雛形はすべてこのスクリプト側で固定します。
 *    返信先(Reply-To)は グループ penta-support@shinshu.dev
 *    
 */

// ---------- 設定 ----------
var CONFIG = {
  TO: 'ict-support-team@mail.penta-ocean.co.jp',            // 受付通知の宛先
  FROM_ADDRESS: 'penta-support@shinshu.dev',                // グループ名義 'penta-support@shinshu.dev'から送信。
  FROM_NAME: '五洋建設　グローバルDXセンター　ICTサポートチーム',
  REPLY_TO_DEFAULT: 'penta-support@shinshu.dev',            // 申込者メールが無い／確認メールの返信先
  SEND_AUTOREPLY: true,                                     // 申込者への確認メール
  MAX_ATTACH_BYTES: 20 * 1024 * 1024,                       // 添付合計の上限（Gmail上限25MB以内）
  MAX_EMAILS: 4,
  // 確認メール・返信先に使える申込者メールのドメイン（サブドメインも可）。外部宛には送らない
  ALLOWED_DOMAINS: ['penta-ocean.co.jp', 'shinshu.dev'],
  // 送信回数の制限（固定ウィンドウ）
  RATE_WINDOW_SEC: 600,         // 集計単位：10分
  RATE_LIMIT_GLOBAL: 30,        // 10分あたり全体で最大30件
  RATE_LIMIT_PER_EMAIL: 5,      // 10分あたり同一メールアドレスで最大5件
  MIN_MAIL_QUOTA: 20,           // 1日の送信残数がこれ未満なら確認メールを止める（社内通知を優先）
  SIGNATURE: [
    '---------------------------------------------',
    '',
    '五洋建設　グローバルDXセンター　ICTサポートチーム',
    ' ㈱信州開発',
    ' 〒102-0083　東京都千代田区麹町３丁目５−４ 麹町インテリジェントビルB1F',
    '',
    '　TEL： 050-8885-5591',
    '　Mail： ict-support-team@mail.penta-ocean.co.jp',
    '　URL： https://shinshu.dev/'
  ].join('\n')
};


// フォーム別設定（HTMLの <form data-form="..."> と対応）
var FORMS = {
  prisma: {
    subject: '五洋建設　回線手配依頼フォームよりお申し込みがありました',
    replySubject: '回線手配のご依頼ありがとうございます',
    formName: '五洋建設　回線手配申し込みフォーム',
    replyIntro: '回線手配のご依頼ありがとうございます。',
    replyNote: '※このメールは自動送信になります'
  },
  short: {
    subject: '五洋建設　回線手配依頼フォーム（簡易版）よりお申し込みがありました',
    replySubject: '回線手配のご依頼を受け付けました',
    formName: '五洋建設　回線手配申し込みフォーム',
    replyIntro: '回線手配のご依頼ありがとうございます。',
    replyNote: '※このメールは自動送信になります'
  },
  removal: {
    subject: '五洋建設　解約・撤去手配依頼フォームよりお申し込みがありました',
    replySubject: '解約・撤去手配のご依頼を受け付けました',
    formName: '五洋建設　解約・撤去手配依頼フォーム',
    replyIntro: '解約・撤去手配のご依頼ありがとうございます。',
    replyNote: '※このメールは自動送信になります'
  },
  webcam: {
    subject: '五洋建設　カメラ手配依頼フォームよりお申し込みがありました',
    replySubject: 'カメラ手配のご依頼ありがとうございます',
    formName: 'カメラ依頼フォーム',
    replyIntro: 'WEBカメラ手配のご依頼ありがとうございます。',
    replyNote: '※このメールは自動送信メールとなります'
  }
};

// ---------- エントリポイント ----------
// FROM_ADDRESS が Gmail に未登録のとき、送信失敗にせず実行アカウントから送る
function applyFrom_(opt) {
  if (CONFIG.FROM_ADDRESS && GmailApp.getAliases().indexOf(CONFIG.FROM_ADDRESS) >= 0) opt.from = CONFIG.FROM_ADDRESS;
  return opt;
}

function doGet() {
  return json_({ ok: true, message: 'form endpoint is alive' });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var meta = FORMS[req.form];
    if (!meta) throw new Error('不正なフォーム指定です');
    if (req.hp) return json_({ ok: true }); // ハニーポット

    var fields = (req.fields || []).map(function (f) {
      return { label: String(f.label || '').slice(0, 200), value: String(f.value || '').slice(0, 20000) };
    });
    if (fields.length === 0 || fields.length > 300) throw new Error('入力内容が不正です');
    if (rateLimited_('all', CONFIG.RATE_LIMIT_GLOBAL)) throw new Error(RATE_MSG);

    // 添付（base64 → Blob）
    var total = 0, blobs = [], attachLines = [];
    (req.attachments || []).forEach(function (a) {
      var b64 = String(a.data || '').replace(/^data:[^,]*,/, ''); // data URI形式で来ても対応
      if (!b64) throw new Error('添付ファイルのデータが空です: ' + a.name);
      var bytes = Utilities.base64Decode(b64);
      total += bytes.length;
      if (total > CONFIG.MAX_ATTACH_BYTES) throw new Error('添付ファイルの合計サイズが上限を超えています');
      blobs.push(Utilities.newBlob(bytes, a.mime || 'application/octet-stream', String(a.name || 'file')));
    });
    console.log('form=' + req.form + ' attachments=' + blobs.length + ' bytes=' + total);
    var groups = {};
    (req.attachments || []).forEach(function (a) {
      (groups[a.no] = groups[a.no] || []).push(a.name);
    });
    Object.keys(groups).forEach(function (no) {
      attachLines.push('添付' + no + ' = ' + groups[no].join(', '));
    });

    // 申込者アドレス
    var emails = (req.emails || []).map(String).filter(function (m, i, arr) {
      return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(m) && arr.indexOf(m) === i;
    }).filter(isAllowedDomain_).slice(0, CONFIG.MAX_EMAILS);
    emails.forEach(function (m) {
      if (rateLimited_('e:' + m.toLowerCase(), CONFIG.RATE_LIMIT_PER_EMAIL)) throw new Error(RATE_MSG);
    });

    var date = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd(EEE) HH:mm:ss');
    var body = buildBody_(fields, attachLines);
    // 詳細版(prisma)のみ：手配表へそのまま貼り付けられるタブ区切りブロックを付ける
    var tehai = req.form === 'prisma' ? buildTehaiPaste_(fields) : null;

    // 1) 受付通知（社内宛・添付付き）
    var mainOpt = { name: CONFIG.FROM_NAME, replyTo: emails[0] || CONFIG.REPLY_TO_DEFAULT, attachments: blobs };
    applyFrom_(mainOpt);
    var mainText = [
      'このメールは自動送信でお送りしています。',
      '以下のとおり' + meta.formName + 'よりお問い合わせがありました。',
      '',
      '------------------------------------------------------------',
      '▼送信内容',
      '------------------------------------------------------------',
      '',
      body,
      '------------------------------------------------------------',
      '送信日時 : ' + date,
      'ブラウザ : ' + String(req.agent || '').slice(0, 300),
      '------------------------------------------------------------'
    ].join('\n');
    var mainPlain = mainText;
    if (tehai) {
      // 手配表貼り付け用：HTML表（Gmailからのコピーでセル分割される）＋ タブ区切りtxt添付（確実な予備）
      mainPlain = mainText + '\n\n' + tehai.note + '\n\n' + tehai.tsv;
      mainOpt.htmlBody = '<div style="white-space:pre-wrap;">' + escHtml_(mainText) + '</div><br>' +
        '<div style="white-space:pre-wrap;">' + escHtml_(tehai.note) + '</div><br>' + tehai.html;
      mainOpt.attachments = blobs.concat([Utilities.newBlob(tehai.tsv, 'text/plain', '手配表貼り付け用.txt')]);
    }
    GmailApp.sendEmail(CONFIG.TO, meta.subject, mainPlain, mainOpt);

    // 2) 確認メール（失敗しても受付は成功扱い）
    if (CONFIG.SEND_AUTOREPLY && emails.length && MailApp.getRemainingDailyQuota() >= CONFIG.MIN_MAIL_QUOTA) {
      var replyText = [
        meta.replyIntro, '',
        '下記の内容でお問い合わせが完了しました。',
        '手配に必要な情報の確認のため、折り返し担当者より メール / 電話 にて後ほどご連絡いたします。', '',
        '【送信時間】', date, '',
        '【ご登録内容】', body, '',
        meta.replyNote, '',
        CONFIG.SIGNATURE
      ].join('\n');
      var replyOpt = { name: CONFIG.FROM_NAME, replyTo: CONFIG.REPLY_TO_DEFAULT };
      applyFrom_(replyOpt);
      emails.forEach(function (addr) {
        try { GmailApp.sendEmail(addr, meta.replySubject, replyText, replyOpt); }
        catch (err) { console.warn('確認メール送信失敗: ' + addr + ' ' + err); }
      });
    }
    return json_({ ok: true, attached: blobs.length, version: 2 });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

// 旧clipmailと同じ書式: 【項目】 値 / 複数行は改行して値 / 空欄は【未回答】
function buildBody_(fields, attachLines) {
  var out = '';
  fields.forEach(function (f) {
    var v = f.value || '【未回答】';
    out += v.indexOf('\n') >= 0 ? '【' + f.label + '】\n' + v + '\n' : '【' + f.label + '】 ' + v + '\n';
  });
  if (attachLines.length) out += attachLines.join('\n') + '\n';
  return out;
}

// ---------- 手配表貼り付け用ブロック（詳細版のみ・社内通知メールのみ） ----------
// 手配表(A1:K13)のセル配置に合わせたタブ区切りテキストを作る。
// 使い方：メールの「▼手配表貼り付け用」の下の13行を選択 → コピー → 手配表の A1 に貼り付け
// （L・M列の「手配メモ」「チェックボックス」には触れないよう K列までしか出力しない）
function buildTehaiPaste_(fields) {
  var map = {}, used = {};
  fields.forEach(function (f) { map[f.label] = f.value; });

  function clean(v) { return String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ').replace(/\s{2,}/g, ' ').trim(); }
  function g(k) { used[k] = true; return clean(map[k]); }
  function dt(v) { return v.replace(/(\d{4})-(\d{1,2})-(\d{1,2})/g, function (_, y, m, d) { return y + '/' + m + '/' + d; }); }
  function yn(v) { return !v ? '' : /不要/.test(v) ? '不要' : /必要|要/.test(v) ? '要' : v; }
  function join(arr, sep) { return arr.filter(function (x) { return x; }).join(sep || ' '); }

  // 郵便番号 + 住所
  var zip = g('郵便番号').replace(/\D/g, '');
  var addr = join([zip.length === 7 ? '〒' + zip.slice(0, 3) + '-' + zip.slice(3) : zip, g('工事住所')]);

  // 工期
  var s = dt(g('工期_始')), e = dt(g('工期_終'));
  var kouki = (s || e) ? s + '～' + e : '';

  // 事務所形態
  var type = g('事務所形態'), floor = '';
  if (type === 'ハウス') {
    floor = g('［ハウス］事務所は何階ですか');
  } else if (type === '既存建物') {
    floor = g('［既存建物］事務所は何階ですか');
  }
  var room = g('［既存建物］部屋番号');
  var kind = type === 'ハウス' ? 'プレハブ' : type === '既存建物' ? '既存' : type;
  floor = join([floor ? floor + '階' : '', room ? room + '号室' : ''], ' ');

  // 連絡先（電話 / メール）
  var tel1 = join([g('担当者_電話番号'), g('メールアドレス')], ' / ');
  var tel2 = join([g('支店担当者_電話番号'), g('支店担当者メールアドレス')], ' / ');

  // 回線・電話
  var ntt = yn(g('NTT手配希望'));
  var nttDate = dt(g('NTT回線_開通希望日'));
  var phone = g('電話番号の希望');                       // 電話番号のみ / 電話・FAX両方 / 不要（ネットのみ）
  var calls = g('通話数');
  var line = join([phone, calls ? '通話数' + calls : ''], ' / ');
  var fax = phone === '電話・FAX両方' ? 'あり' : (phone ? 'なし' : '');
  var rental = g('電話機レンタル');
  var kigo = g('親子電話（子機）の台数'), biz = g('ビジネスフォンの台数');
  var phones = /必要/.test(rental) ? join([kigo ? '子機' + kigo + '台' : '', biz ? 'ビジネスフォン' + biz + '台' : ''], ' / ') : (rental ? 'レンタルなし' : '');

  // ルーター・Wi-Fi
  var ppn = yn(g('PentaPrismaNetルーターの希望'));
  var code = join([g('勘定科目コード'), g('勘定科目コード（その他）')], ' ');
  var ppnCell = ppn === '要' ? join(['要', code ? '(' + code + ')' : '']) : ppn;
  var wl = yn(g('PentaPrismaNetWirelessルーターの希望'));
  var mw = yn(g('モバイルWi-Fiの希望') || g('モバイルWi-Fi希望'));
  used['モバイルWi-Fi希望'] = used['モバイルWi-Fiの希望'] = true;
  var mwDate = dt(g('モバイルWi-Fi_希望日'));
  var mwCell = mw === '要' ? join(['要', mwDate ? '(' + mwDate + ')' : '']) : mw;

  // 複合機
  var mfpRaw = g('複合機の希望');
  var mfp = mfpRaw === '複合機不要' ? '不要' : mfpRaw;
  var mfpShare = g('複合機の共有の有無');
  var mfpCell = join([mfp, mfpShare ? '(' + mfpShare + ')' : ''], ' ');
  var mfpDate = dt(g('搬入希望日'));

  var eng = yn(g('エンジニア訪問要否'));

  // 手配内容（要のものを列挙）
  var tehai = join([
    ntt === '要' ? 'NTT回線' : '', ppn === '要' ? 'PPNルータ' : '', wl === '要' ? 'ワイヤレスルータ' : '',
    mw === '要' ? 'モバイルWi-Fi' : '', (phone && phone.indexOf('不要') < 0) ? '電話' : '',
    (mfpRaw && mfpRaw !== '複合機不要') ? '複合機' : '', eng === '要' ? 'エンジニア訪問' : ''
  ], '、');

  var COLS = 11; // A〜K
  function row(cells) {
    var a = [];
    for (var i = 0; i < COLS; i++) a.push(cells[i] == null ? '' : cells[i]);
    return a;
  }

  var rows = [
    row({ 0: '新規', 1: '工事コード：', 2: g('工事番号または部門コード'), 3: '工期：', 4: kouki, 6: '手配：', 7: tehai }),
    row({ 0: '工事･事務所名：', 1: g('事務所名称'), 6: '住所：', 7: addr }),
    row({}),
    row({ 0: '支店：', 1: g('支店名'), 2: '建／土：', 3: g('建_土'), 4: 'NTT工事日：', 5: nttDate, 7: '既存/プレハブ：', 8: kind, 9: '階数：', 10: floor }),
    row({ 0: '担当者：', 1: g('担当者_氏名'), 2: '支店担当者：', 3: g('支店担当者名'), 4: '現地調査：', 7: '常駐人数：', 8: g('事務所の人数'), 9: 'ハウス設置日：', 10: dt(g('ハウス設置完了_入居予定日')) }),
    row({ 0: '担当者連絡先：', 1: tel1, 2: '連絡先：', 3: tel2, 4: 'TEL：', 7: '通電予定日：', 8: dt(g('通電予定日')), 9: '備品搬入日：', 10: dt(g('備品搬入予定日')) }),
    row({ 0: '回線手配：', 1: ntt, 2: '回線内容/通話数：', 3: line, 4: 'FAX：', 5: fax }),
    row({ 0: '電話機台数：', 1: phones, 4: 'エンジニア訪問：', 5: eng }),
    row({ 0: 'プロバイダ：', 7: 'PPNルータ手配：', 8: ppnCell }),
    row({ 0: 'モバイルWi-Fi：', 1: mwCell, 7: '管理番号：' }),
    row({ 0: '複合機：', 1: mfpCell, 2: '複合機搬入日：', 3: mfpDate, 4: 'オプション：', 7: 'AP台数：' }),
    row({ 0: 'プロッタ：', 2: 'プロッタ搬入日：' }),
  ];

  // 備考：本文 + 上のどのセルにも入らなかった入力
  var memo = g('備考_メッセージ'); // ※ rows 作成後に呼ぶこと（used を確定させるため）
  var skip = { '工事名': 1 };
  var extras = [];
  fields.forEach(function (f) {
    if (used[f.label] || skip[f.label] || !clean(f.value)) return;
    extras.push('【' + f.label + '】' + clean(f.value));
  });
  var biko = join([memo].concat(extras), ' / ');

  rows.push(row({ 0: '備考：', 1: biko }));

  var tsv = rows.map(function (r) { return r.join('\t'); }).join('\n');

  // HTMLメール用の表（Gmailからコピー→Sheetsに貼ると、セルごとに分かれて入る）
  function h(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var html = '<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;font-size:12px;">' +
    rows.map(function (r) {
      return '<tr>' + r.map(function (c) { return '<td>' + h(c) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</table>';

  return {
    tsv: tsv,
    html: html,
    note: '▼手配表貼り付け用（下の表を全選択 → コピー → 手配表の A1 セルに貼り付け）\n' +
          '　※貼り付けは「値のみ貼り付け」（Ctrl+Shift+V）がおすすめです。\n' +
          '　※表で貼り付けられない場合は、添付「手配表貼り付け用.txt」を開いて全文コピー → A1 に貼り付けてください。\n' +
          '　※入力のない項目は空欄です。「その他の入力」は備考欄にまとめています。'
  };
}

// ---------- 悪用対策 ----------
var RATE_MSG = '短時間に送信が集中しています。しばらく時間をおいて、もう一度お試しください。';

// 許可ドメイン(サブドメイン含む)のメールアドレスか
function isAllowedDomain_(addr) {
  var domain = String(addr).split('@').pop().toLowerCase();
  return CONFIG.ALLOWED_DOMAINS.some(function (d) {
    return domain === d || domain.slice(-(d.length + 1)) === '.' + d;
  });
}

// 一定時間(固定ウィンドウ)内の回数が上限を超えていれば true。呼ぶたびに1回カウントする。
function rateLimited_(key, limit) {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var cache = CacheService.getScriptCache();
    var bucket = Math.floor(Date.now() / (CONFIG.RATE_WINDOW_SEC * 1000));
    var k = 'rl:' + bucket + ':' + key;
    if (k.length > 240) k = k.slice(0, 240); // キー長の上限対策
    var n = parseInt(cache.get(k) || '0', 10);
    if (n >= limit) return true;
    cache.put(k, String(n + 1), CONFIG.RATE_WINDOW_SEC + 60);
    return false;
  } finally {
    lock.releaseLock();
  }
}

function escHtml_(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// エディタから実行して権限承認・動作確認するためのテスト関数
function testSend() {
  var e = { postData: { contents: JSON.stringify({
    form: 'short',
    fields: [{ label: '工事名', value: 'テスト工事' }, { label: 'メールアドレス', value: Session.getActiveUser().getEmail() }],
    emails: [Session.getActiveUser().getEmail()],
    attachments: [{ no: '1', name: 'test.txt', mime: 'text/plain', data: Utilities.base64Encode('テスト') }],
    agent: 'testSend'
  }) } };
  Logger.log(doPost(e).getContent());
}
