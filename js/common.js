// ============================================================
// 全フォーム共通スクリプト
//   1) 郵便番号：ハイフン・全角数字を無視して住所を自動入力
//   2) 添付ファイル：クリック選択 + ドラッグ＆ドロップ
//   3) 担当者情報(<details>)：なめらかな開閉アニメーション
// ============================================================
(function () {
  "use strict";

  // ---------- 1) 郵便番号 ----------
  // 「123-4567」「１２３‐４５６７」のように入力されても数字7桁に整えてから
  // yubinbango に渡す（yubinbango は keyup で住所を引くため、整形後に発火させる）
  function initPostcode() {
    document.querySelectorAll("input.p-postal-code").forEach(function (inp) {
      inp.removeAttribute("maxlength");
      inp.removeAttribute("oninput");
      inp.setAttribute("inputmode", "numeric");
      inp.setAttribute("autocomplete", "postal-code");
      inp.placeholder = "1234567（ハイフンありでも可）";

      var composing = false;
      inp.addEventListener("compositionstart", function () { composing = true; });
      inp.addEventListener("compositionend", function () { composing = false; normalize(); });
      inp.addEventListener("input", function () { if (!composing) normalize(); });
      inp.addEventListener("paste", function () { setTimeout(normalize, 0); });

      function normalize() {
        var v = inp.value
          .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
          .replace(/\D/g, "")
          .slice(0, 7);
        if (v !== inp.value) inp.value = v;
        // 貼り付け・IME確定でも住所検索が走るよう keyup を発火
        inp.dispatchEvent(new Event("keyup", { bubbles: true }));
      }
    });
  }

  // ---------- 2) ドラッグ＆ドロップ添付 ----------
  function fmtSize(n) {
    return n >= 1048576 ? (n / 1048576).toFixed(1) + "MB" : Math.max(1, Math.round(n / 1024)) + "KB";
  }

  function initDropzones() {
    // ブラウザがファイルを開いてしまうのを防ぐ（ドロップ枠の外に落とした場合）
    ["dragover", "drop"].forEach(function (t) {
      window.addEventListener(t, function (e) {
        if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0) e.preventDefault();
      });
    });

    document.querySelectorAll("input[type=file]").forEach(function (inp, idx) {
      var label = inp.closest("label");
      var zone = document.createElement("div");
      zone.className = "file-drop";
      zone.tabIndex = 0;
      zone.setAttribute("role", "button");
      zone.innerHTML =
        '<div class="file-drop__icon" aria-hidden="true">📎</div>' +
        '<div class="file-drop__msg"><strong>ここにファイルをドラッグ＆ドロップ</strong><br>' +
        '<span>または クリックしてファイルを選択</span></div>' +
        '<ul class="file-drop__list"></ul>';
      var list = zone.querySelector(".file-drop__list");

      // 既存の見えないラベルごと置き換える
      (label || inp).parentNode.insertBefore(zone, label || inp);
      if (label) label.remove();
      inp.id = "file-" + (idx + 1); // 旧HTMLでid重複があったため振り直す
      inp.className = ""; // bootstrap の d-block(!important) を外して非表示にする
      inp.style.display = "none";
      zone.appendChild(inp);

      function render() {
        list.innerHTML = "";
        Array.prototype.forEach.call(inp.files, function (f, i) {
          var li = document.createElement("li");
          var name = document.createElement("span");
          name.className = "file-drop__name";
          name.textContent = f.name + "（" + fmtSize(f.size) + "）";
          var rm = document.createElement("button");
          rm.type = "button";
          rm.className = "file-drop__remove";
          rm.setAttribute("aria-label", f.name + " を削除");
          rm.textContent = "×";
          rm.addEventListener("click", function (e) {
            e.stopPropagation();
            setFiles(Array.prototype.filter.call(inp.files, function (_, j) { return j !== i; }));
          });
          li.appendChild(name);
          li.appendChild(rm);
          list.appendChild(li);
        });
        zone.classList.toggle("has-files", inp.files.length > 0);
      }

      function setFiles(files) {
        var dt = new DataTransfer();
        files.forEach(function (f) { dt.items.add(f); });
        inp.files = dt.files;
        render();
      }

      function addFiles(newFiles) {
        var cur = Array.prototype.slice.call(inp.files);
        Array.prototype.forEach.call(newFiles, function (f) {
          var dup = cur.some(function (c) { return c.name === f.name && c.size === f.size && c.lastModified === f.lastModified; });
          if (!dup) cur.push(f);
        });
        setFiles(inp.multiple ? cur : cur.slice(-1));
      }

      zone.addEventListener("click", function (e) { if (e.target !== inp) inp.click(); });
      zone.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inp.click(); }
      });
      // クリックで選んだ場合は追加扱いにする（選び直しで既存を消さない）
      var before = [];
      inp.addEventListener("click", function () { before = Array.prototype.slice.call(inp.files); });
      inp.addEventListener("change", function () {
        var picked = Array.prototype.slice.call(inp.files);
        if (picked.length === 0) { setFiles(before); return; } // キャンセル時は維持
        setFiles(before);
        addFiles(picked);
      });

      var depth = 0;
      zone.addEventListener("dragenter", function (e) { e.preventDefault(); depth++; zone.classList.add("is-dragover"); });
      zone.addEventListener("dragover", function (e) { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = "copy"; });
      zone.addEventListener("dragleave", function () { if (--depth <= 0) { depth = 0; zone.classList.remove("is-dragover"); } });
      zone.addEventListener("drop", function (e) {
        e.preventDefault();
        depth = 0;
        zone.classList.remove("is-dragover");
        if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
      });

      if (inp.form) inp.form.addEventListener("reset", function () { setTimeout(render, 0); });
      render();
    });
  }

  // ---------- 3) <details> のなめらか開閉 ----------
  function initDetails() {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelectorAll("details").forEach(function (d) {
      var summary = d.querySelector(":scope > summary");
      if (!summary) return;

      // summary 以外を1つのラッパーに包んで高さをアニメーションする
      var body = document.createElement("div");
      body.className = "details-body";
      while (summary.nextSibling) body.appendChild(summary.nextSibling);
      d.appendChild(body);

      var anim = null;
      summary.addEventListener("click", function (e) {
        e.preventDefault();
        if (anim) { anim.cancel(); anim = null; }
        if (d.open) close(); else open();
      });

      function run(from, to, done) {
        if (reduce || !body.animate) { done(); return; }
        body.style.overflow = "hidden";
        anim = body.animate(
          [{ height: from + "px", opacity: from ? 1 : 0 }, { height: to + "px", opacity: to ? 1 : 0 }],
          { duration: 320, easing: "cubic-bezier(.4,0,.2,1)" }
        );
        anim.onfinish = anim.oncancel = function () {
          anim = null;
          body.style.overflow = "";
          done();
        };
      }

      function open() {
        d.open = true;
        d.classList.add("is-open");
        run(0, body.offsetHeight, function () {});
      }

      function close() {
        d.classList.remove("is-open");
        run(body.offsetHeight, 0, function () { d.open = false; });
      }

      if (d.open) d.classList.add("is-open");
    });
  }

  function init() {
    initPostcode();
    initDropzones();
    initDetails();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
