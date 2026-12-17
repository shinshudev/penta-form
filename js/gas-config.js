// ============================================================
// フォーム送信設定（Google Apps Script 連携）
// メールの宛先・件名・本文は gas/Code.gs 側で固定しています。
// ここには GAS ウェブアプリのURLと、画面表示用の設定だけを書きます。
// 手順は GAS_SETUP.md を参照。
// ============================================================
window.GAS_CONFIG = {
  // GASをウェブアプリとしてデプロイしたときの URL（…/exec）
  GAS_URL: "https://script.google.com/macros/s/AKfycbw1zJWVEPIy21ZTRgH8_O2I2p0hCyqGvjGpUmA4_ceNu7rULOock9PVy39nCjC7VFwJ_A/exec",

  // 添付ファイルの合計上限(MB)。Gmailの上限(25MB)・通信量を考慮して設定
  MAX_ATTACHMENT_MB: 7,

  // 送信完了後に移動するページ（空文字なら完了画面を表示）
  THANKS_URL: "",

  // 旧 init.cgi の $cf{replace}（name属性 → 確認画面での表示名）
  REPLACE: {
    email: "メールアドレス",
    email2: "メールアドレス2",
    email3: "メールアドレス3",
    email4: "メールアドレス4"
  },

  // フォームごとの画面設定（<form data-form="キー"> と対応）
  FORMS: {
    // genba-form-PrismaAccess.html  （旧 clipmail/penta）
    prisma: {
      confTitle: "NTT回線・PentaPrismaNetルーター<br>手配依頼フォーム",
      thanksTitle: "NTT回線・PentaPrismaNetルーター<br>手配依頼フォーム",
      thanksLead: true,
      docTitle: "ICTサポートチーム 回線手配依頼フォーム",
      REPLACE: { email2: "所長メールアドレス", email3: "支店担当者メールアドレス", email4: "担当者（副）メールアドレス" }
    },
    // genba-short-form.html  （旧 clipmail/penta_short）
    short: {
      confTitle: '回線手配依頼フォーム<span style="font-size: 0.8rem;">（簡易版）</span>',
      thanksTitle: "回線手配依頼フォーム",
      thanksLead: false,
      docTitle: "ICTサポートチーム 回線手配申し込みフォーム",
      REPLACE: { email2: "支店担当者メールアドレス" }
    },
    // genba-removal-form.html  （旧 clipmail/penta-removal）
    removal: {
      confTitle: "解約・撤去手配依頼フォーム",
      thanksTitle: "解約・撤去手配依頼フォーム",
      thanksLead: false,
      docTitle: "ICTサポートチーム 解約・撤去手配依頼フォーム",
      REPLACE: { email2: "所長メールアドレス", email3: "支店担当者メールアドレス", email4: "担当者（副）メールアドレス" }
    },
    // genba-WebCAM-form.html  （旧 clipmail/WebCAM）
    webcam: {
      confTitle: "Webカメラレンタル依頼フォーム",
      thanksTitle: "Webカメラレンタル依頼フォーム",
      thanksLead: true,
      docTitle: "Webカメラレンタル依頼フォーム",
      REPLACE: {}
    }
  }
};
