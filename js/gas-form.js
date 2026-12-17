// ============================================================
// GAS 共通送信スクリプト（旧 clipmail.cgi の代替）
//   <form data-gas-form data-form="prisma|short|removal|webcam"> を対象に動作
//   入力 →「内容を確認」→ 確認画面 →「送信する」→ 送信完了画面
//   画面デザイン・メール本文書式は旧 clipmail/*/tmpl と init.cgi を踏襲
// ============================================================
(function () {
  "use strict";

  var CFG = window.GAS_CONFIG || {};
  var MAX_BYTES = (CFG.MAX_ATTACHMENT_MB || 2) * 1024 * 1024;
    var IMG = "images/"; // ページからの相対パス（wave_art.png / wave_conf.png / shinshu_logo.png）

  document.querySelectorAll(".js-max-mb").forEach(function (el) {
    el.textContent = CFG.MAX_ATTACHMENT_MB || 2;
  });

  // ---------- ユーティリティ ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function nl2br(s) { return esc(s).replace(/\r?\n/g, "<br>"); }

  function readAsDataURL(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(new Error("ファイルの読み込みに失敗しました")); };
      r.readAsDataURL(blob);
    });
  }

  // 旧 clipmail の「送信日時」書式  2026/12/17(Thu) 10:00:00
  function nowString() {
    var d = new Date(), w = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    function p(n) { return ("0" + n).slice(-2); }
    return d.getFullYear() + "/" + p(d.getMonth() + 1) + "/" + p(d.getDate()) + "(" + w[d.getDay()] + ") " +
      p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  // 入力欄 → [{name, label, value}]（DOM順。空欄も含める＝旧clipmailと同じ。disabled・未選択radio等は含まれない）
  function collectFields(form, replace) {
    var map = {}, order = [];
    new FormData(form).forEach(function (v, k) {
      if (typeof v !== "string" || k === "_hp") return;
      v = v.trim();
      if (!(k in map)) { map[k] = []; order.push(k); }
      if (v) map[k].push(v);
    });
    return order.map(function (k) {
      return { name: k, label: replace[k] || k, value: map[k].join(" ") };
    });
  }

  // 添付: [{no, files:[File]}]  （name="clip-N" の N を添付番号に）
  function collectAttachInputs(form) {
    var out = [], i = 0;
    form.querySelectorAll('input[type="file"]').forEach(function (inp) {
      i++;
      var m = /^clip-(\d+)$/.exec(inp.name);
      var files = Array.prototype.slice.call(inp.files);
      if (files.length) out.push({ no: m ? m[1] : String(i), files: files });
    });
    return out;
  }

  // 添付を {no,name,mime,data(base64)} に変換
  function readAttachments(attach) {
    var jobs = [];
    attach.forEach(function (a) {
      a.files.forEach(function (f) {
        jobs.push(readAsDataURL(f).then(function (uri) {
          return { no: a.no, name: f.name, mime: f.type || "application/octet-stream", data: uri.split(",")[1] || "" };
        }));
      });
    });
    return Promise.all(jobs);
  }

  // ---------- 画面（旧 conf.html / thanks.html 準拠） ----------
  var STYLE_ID = "emailjs-view-style";
  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent =
      "#emailjs-view table{background-color:white;}" +
      "#emailjs-view table tr:nth-child(odd){background-color:#e7f9f8;}" +
      "#emailjs-view table th,#emailjs-view table td{word-break:break-all;}";
    document.head.appendChild(st);
  }

  function pageHeader(title) {
    return '' +
      '<div class="row justify-content-center" style="background-color:#cdf0ee;height:10vh"></div>' +
      '<div class="col-12 justify-content-center py-3" style="background-color:#cdf0ee;background-image:url(' + IMG + 'wave_art.png);background-size:contain;background-repeat:no-repeat;background-position:center;">' +
      '<div class="row"><div class="col-3"></div>' +
      '<div class="col-6 d-md-flex py-4 px-5 mx-2" style="width:fit-content;background-color:white;border-radius:50px;align-items:center;">' +
      '<h2 class="text-dark mb-0 fs-5 d-inline mt-2 fw-bold">五洋建設ICTサポートチーム</h2>' +
      '<img src="' + IMG + 'shinshu_logo.png" alt="信州開発" style="width:130px;height:auto;" class="ps-3 col-6 col-md-3 float-end">' +
      '</div><div class="col-md-3"></div></div>' +
      '<div class="row pt-4"><div class="col-3"></div>' +
      '<div class="col-12 col-sm-12 col-lg-10 col-xl-8 col-xxl-6 d-flex justify-content-center">' +
      '<div class="col-10 d-flex pb-2" style="z-index:10;"><h2 class="text-dark text-right fs-4" style="font-weight:600;">' + title + '</h2></div>' +
      '</div><div class="col-3"></div></div></div>';
  }

  function openView(docTitle, bodyHtml) {
    ensureStyle();
    var prevTitle = document.title, prevOverflow = document.body.style.overflow;
    var v = document.createElement("div");
    v.id = "emailjs-view";
    v.style.cssText = "position:fixed;inset:0;z-index:100000;overflow:auto;background-color:#cdf0ee;font-family:'Kosugi',sans-serif;";
    v.innerHTML = bodyHtml;
    document.body.appendChild(v);
    document.body.style.overflow = "hidden";
    v.scrollTop = 0;
    return {
      el: v,
      setBody: function (title, html) { document.title = title; v.innerHTML = html; v.scrollTop = 0; },
      close: function () {
        document.body.removeChild(v);
        document.body.style.overflow = prevOverflow;
        document.title = prevTitle;
      }
    };
  }

  function confirmHtml(meta, rows, notice) {
    var trs = rows.map(function (r) {
      return "<tr><th>" + esc(r.label) + "</th><td>" + nl2br(r.value) + "</td></tr>";
    }).join("");
    return pageHeader(meta.confTitle) +
      '<div class="container-fluid mb-0" style="position:relative;background-color:#cdf0ee">' +
      '<div class="row justify-content-center" style="height:5vh"></div>' +
      '<div class="row justify-content-center"><div class="row justify-content-center col-11 col-md-6 d-flex pt-5" style="z-index:10;background-color:white">' +
      '<h2 class="col-11 text-dark fs-5">入力内容の確認</h2></div></div>' +
      '<div class="row d-flex justify-content-center"><div class="col-11 col-md-6 row justify-content-center" style="z-index:10;background-color:white">' +
      '<div class="border-bottom border-1 col-12 col-md-11 my-4"></div></div></div>' +
      '<div class="row d-flex justify-content-center"><div class="row justify-content-center col-11 col-md-6 pb-4" style="z-index:10;background-color:white">' +
      '<p class="col-11 text-dark">以下の内容でよろしければ「送信」ボタンを押して下さい。</p></div></div>' +
      '<div class="row d-md-flex justify-content-center" style="z-index:10;height:auto"><div class="col-11 col-md-6 d-flex justify-content-center" style="z-index:10;background-color:white">' +
      '<table style="width:95%;table-layout:fixed;white-space:normal;overflow-wrap:normal;">' + trs + "</table></div></div>" +
      '<div class="row d-flex justify-content-center"><div class="col-11 col-md-6" style="z-index:10;background-color:white">' +
      (notice ? '<p class="small text-center mt-3">' + esc(notice) + "</p>" : "") +
      '<div class="col-12 col-md-7" style="margin:0 auto;">' +
      '<button class="button" type="button" data-act="send">送信する</button>' +
      '<a href="#" class="button_back" data-act="back">戻る</a></div></div></div>' +
      '<div class="row" style="height:10vh"></div></div>';
  }

  function sendingHtml(meta) {
    return pageHeader(meta.confTitle) +
      '<div class="container-fluid" style="background-color:#cdf0ee"><div class="row justify-content-center" style="height:5vh"></div>' +
      '<div class="row justify-content-center"><div class="col-11 col-md-6 text-center py-5" style="background-color:white;">送信中です。しばらくお待ちください…</div></div></div>';
  }

  function thanksHtml(meta) {
    var lead = meta.thanksLead ? "お申込みいただきありがとうございました。<br>" : "";
    return pageHeader(meta.thanksTitle) +
      '<div class="container-fluid mb-0" style="position:relative;background-color:#cdf0ee">' +
      '<div class="row justify-content-center" style="height:5vh"></div>' +
      '<div class="row justify-content-center"><div class="col-10 col-md-6 d-flex pt-5 ps-5" style="z-index:10;background-color:white"><h2 class="text-dark fs-5">手配申込完了</h2></div></div>' +
      '<div class="row d-flex justify-content-center"><div class="col-10 col-md-6 d-flex ps-5" style="z-index:10;background-color:white"><div class="border-bottom border-1 col-12 my-4"></div></div></div>' +
      '<div class="row justify-content-center"><div class="col-10 col-md-6 d-flex justify-content-center pt-5 pb-3" style="z-index:10;background-color:white;"><img src="' + IMG + 'wave_conf.png" alt="wave" width="250px" height="auto"></div></div>' +
      '<div class="row justify-content-center"><div class="col-10 col-md-6 d-flex justify-content-center py-5" style="z-index:10;background-color:white;">' +
      '<p class="text-dark text-center">' + lead + "担当者様のメールアドレスにご連絡差し上げますので今しばらくお待ちください。<br>" +
      '<span class="small">※メールが届かない場合、迷惑メールフォルダもご確認ください。</span></p></div></div>' +
      '<div class="row justify-content-center"><div class="col-10 col-md-6 d-flex justify-content-center pb-4" style="z-index:10;background-color:white;">' +
      '<div class="col-12 col-md-5"><a href="#" class="button_back" data-act="done" style="margin:0 auto;">フォームに戻る</a></div></div></div>' +
      '<div class="row" style="height:10vh"></div></div>';
  }

  function errorHtml(meta, detail) {
    return pageHeader(meta.confTitle) +
      '<div class="container-fluid" style="background-color:#cdf0ee"><div class="row justify-content-center" style="height:5vh"></div>' +
      '<div class="row justify-content-center"><div class="col-11 col-md-6 text-center py-5 px-4" style="background-color:white;">' +
      '<h2 class="text-dark fs-5 mb-4">エラー</h2>' +
      '<p>送信に失敗しました。</p><p class="small" style="word-break:break-all;">' + esc(detail) + "</p>" +
      '<p class="small">時間をおいて再度お試しください。添付が原因の場合は、ファイルなしで送信のうえ、担当者へ直接ご送付ください。</p>' +
      '<div class="col-12 col-md-7" style="margin:20px auto 0;"><a href="#" class="button_back" data-act="back">戻る</a></div>' +
      "</div></div></div>";
  }

  // ---------- 本体 ----------
  function handle(form) {
    var key = form.getAttribute("data-form");
    var meta = (CFG.FORMS || {})[key];
    if (!meta) { console.error("GAS_CONFIG.FORMS に '" + key + "' がありません"); return; }
    var replace = Object.assign({}, CFG.REPLACE || {}, meta.REPLACE || {});
    var sending = false;

    form.addEventListener("submit", function (e) {
      // 先に登録された入力チェック(removal.js等)がpreventDefaultした場合は進めない
      var blockedByOther = e.defaultPrevented;
      e.preventDefault();
      if (blockedByOther || sending) return;

      var hp = form.querySelector('[name="_hp"]');
      if (hp && hp.value) return; // bot

      var fields = collectFields(form, replace);
      var attach = collectAttachInputs(form);
      var allFiles = [].concat.apply([], attach.map(function (a) { return a.files; }));

      var total = allFiles.reduce(function (s, f) { return s + f.size; }, 0);
      if (total > MAX_BYTES) {
        alert("添付ファイルの合計サイズが上限(" + (CFG.MAX_ATTACHMENT_MB || 2) + "MB)を超えています。\n" +
          "現在: " + (total / 1024 / 1024).toFixed(1) + "MB\n" +
          "ファイルを圧縮するか、申し込み完了後に担当者から送られるメールへ直接ご送付ください。");
        return;
      }

      var emails = [];
      form.querySelectorAll('input[type="email"]').forEach(function (inp) {
        var v = inp.value.trim();
        if (v && emails.indexOf(v) < 0) emails.push(v);
      });
      var firstEmail = emails.length ? (form.querySelector('[name="email"]') || {}).value || emails[0] : "";

      // 確認画面用の行（添付は「添付N」）
      var rows = fields.map(function (f) { return { label: f.label, value: f.value }; });
      attach.forEach(function (a) {
        rows.push({ label: "添付" + a.no, value: a.files.map(function (f) { return f.name; }).join("\n") });
      });

      var notice = (emails.length) ? "※入力されたメールアドレスへ確認メールが送信されます。" : "";
      var view = openView(meta.docTitle, confirmHtml(meta, rows, notice));
      document.title = "確認画面：" + meta.docTitle;

      view.el.addEventListener("click", function onClick(ev) {
        var t = ev.target.closest ? ev.target.closest("[data-act]") : null;
        if (!t) return;
        ev.preventDefault();
        var act = t.getAttribute("data-act");

        if (act === "back") { view.close(); return; }
        if (act === "done") { view.close(); form.reset(); window.scrollTo(0, 0); return; }
        if (act !== "send" || sending) return;

        sending = true;
        view.setBody("確認画面：" + meta.docTitle, sendingHtml(meta));

        var payload = {
          form: key,
          fields: fields.map(function (f) { return { label: f.label, value: f.value }; }),
          emails: emails,
          agent: navigator.userAgent,
          hp: hp ? hp.value : ""
        };

        readAttachments(attach).then(function (atts) {
          payload.attachments = atts;
          // Content-Type を text/plain にしてCORSプリフライトを避ける（GAS側でJSONとして解釈）
          return fetch(CFG.GAS_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(payload)
          });
        }).then(function (res) {
          if (!res.ok) throw new Error("サーバーエラー (" + res.status + ")");
          return res.json();
        }).then(function (res) {
          if (!res || !res.ok) throw new Error((res && res.error) || "送信に失敗しました");
          if (CFG.THANKS_URL) { location.href = CFG.THANKS_URL; return; }
          view.setBody("送信完了：" + meta.docTitle, thanksHtml(meta));
        }).catch(function (err) {
          console.error(err);
          view.setBody("エラー：" + meta.docTitle, errorHtml(meta, (err && err.message) || "不明なエラー"));
        }).then(function () { sending = false; });
      });
    });
  }

  document.querySelectorAll("form[data-gas-form]").forEach(handle);
})();
