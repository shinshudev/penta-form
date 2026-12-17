// 詳細版JS
// -----------------------------------------------
// --事務所形態➡選択肢に応じて追加質問欄表示
function office_typevalueChange(event) {
  var box1 = document.getElementById('Box1');
  var box2 = document.getElementById('Box2');
  if (event.target.value === 'ハウス') {
      box1.style.display = 'block';
      box2.style.display = 'none';
  } else if (event.target.value === '既存建物') {
      box1.style.display = 'none';
      box2.style.display = 'block';
  } else {
      box1.style.display = 'none';
      box2.style.display = 'none';
  }
}
// -----------------------------------------------
// --電話機レンタル➡「要」選択時、追加質問欄表示

function nttOptionChange(event) {
  let selectElement = event.target;
  let selectedValue = selectElement.value;
  console.log("【NTT手配希望】選択されているのは " + selectedValue + " です");

  if (selectedValue == "NTT手配必要") {
    console.log(selectedValue + "が選択されました");
    document.getElementById("Box_blue_NTT").style.display = "block";
  } else {
    console.log(selectedValue + "です、NTT手配不要");
    document.getElementById("Box_blue_NTT").style.display = "none";
  }
}
// -----------------------------------------------
// --電話番号の希望➡「不要」選択時、電話レンタル系設問グレーアウト
  function toggleWifiOptions() {
    const phoneNumber = document.getElementById('phonenumber').value;
    const rentalYes = document.getElementById('rentalYes');
    const rentalNo = document.getElementById('rentalNo');
    
    if (phoneNumber === '不要（ネットのみ）') {
      rentalYes.disabled = true;
      rentalNo.disabled = true;
      disableInputs(true);
    } else {
      rentalYes.disabled = false;
      rentalNo.disabled = false;
      togglePhoneRental();
    }
  }

  function togglePhoneRental() {
    const phoneNumber = document.getElementById('phonenumber').value;
    const rentalNo = document.getElementById('rentalNo').checked;

    if ((phoneNumber === '電話番号のみ' || phoneNumber === '電話・FAX両方') && rentalNo) {
      disableInputs(true);
    } else {
      disableInputs(false);
    }
  }

  function disableInputs(disable) {
    document.getElementById('子機台数').disabled = disable;
    document.getElementById('ビジネスフォン台数').disabled = disable;
    document.getElementById('通話数').disabled = disable;

    // グレーアウトのためのスタイル変更
    const grayOutColor = disable ? '#e9ecef' : '#fff';
    document.getElementById('子機台数').style.backgroundColor = grayOutColor;
    document.getElementById('ビジネスフォン台数').style.backgroundColor = grayOutColor;
    document.getElementById('通話数').style.backgroundColor = grayOutColor;
  }
// -----------------------------------------------
// --入力欄制限（子機台数に入力するとビジネスフォン欄グレーアウト、とその逆）
function toggleInputs(source) {
    var inputA = document.getElementById('子機台数');
    var inputB = document.getElementById('ビジネスフォン台数');

    if (source === '子機台数') {
        inputB.disabled = inputA.value.length > 0;
        console.log("B disabled=", inputB.disabled);

    } else {
        inputA.disabled = inputB.value.length > 0;
        console.log("A disabled=", inputA.disabled);
    }
}
// -----------------------------------------------
// --モバイルWi-Fi➡「不要」選択時、希望日欄グレーアウト
function toggleDateInput() {
  var select = document.getElementById('mobileWi-Fi');
  var dateInput = document.getElementById('mobileWi-Fi-sDATE');

  if (select.value === 'モバイルWi-Fi_不要') {
      dateInput.disabled = true;
  } else {
      dateInput.disabled = false;
  }
}
// -----------------------------------------------
// --PentaPrismaNetルーター➡「不要」選択時、勘定科目コード欄グレーアウト
function toggleAccountCode() {
  var select = document.getElementById('PentaPrismaNet');
  var accountCodeInput = document.getElementById('勘定科目コード');

  if (select.value === 'PentaPrismaNetルーター_不要') {
      accountCodeInput.disabled = true;
  } else {
      accountCodeInput.disabled = false;
  }
}
// -----------------------------------------------
// --PentaWirelessルーター➡「不要」選択時、勘定科目コード欄グレーアウト

// function toggleAccountCode2() {
//   var select = document.getElementById('PentaPrismaNetWireless');
//   var accountCodeSelect = document.getElementById('勘定科目コード_ワイヤレス');
//   var accountCodeInput = document.getElementById('勘定科目コード（その他）_ワイヤレス');

//   if (select.value === 'PentaPrismaNetWirelessWirelessルーター_不要') {
//     accountCodeSelect.disabled = true;
//     accountCodeInput.disabled = true;
//     accountCodeSelect.style.pointerEvents = "none";
//     accountCodeInput.style.pointerEvents = "none";
//     accountCodeSelect.classList.add('disabled');
//   } else {
//     accountCodeSelect.disabled = false;
//     accountCodeInput.disabled = false;
//     accountCodeSelect.style.pointerEvents = "auto";
//     accountCodeInput.style.pointerEvents = "auto";
//     accountCodeSelect.classList.remove('disabled');
//   }
// }

// 初期状態でも適用する
// document.addEventListener("DOMContentLoaded", toggleAccountCode2);

// -----------------------------------------------
// --複合機➡「FUJIFILM」「RICOH」選択時、追加質問欄表示
function fukugoukiValueChange(event) {
  var boxBlue = document.getElementById('Box_blue');
  if (event.target.value === 'FUJIFILM' || event.target.value === 'RICOH') {
      boxBlue.style.display = 'block';
  } else {
      boxBlue.style.display = 'none';
  }
}
// -----------------------------------------------
// --五洋以外の業者➡「入る」選択時、追加質問欄表示
function vendorOptionChange(event) {
  let selectElement = event.target;
  let selectedValue = selectElement.value;
  console.log("【五洋以外の業者】選択されているのは " + selectedValue + " です");

  if (selectedValue == "五洋以外の業者が入る") {
    console.log(selectedValue + "が選択されました");
    document.getElementById("Box3").style.display = "block";
  } else {
    console.log(selectedValue + "です、五洋以外の業者が入らない");
    document.getElementById("Box3").style.display = "none";
  }
}
// -----------------------------------------------
// 勘定科目コード➡「その他」以外選択時、その他欄グレーアウト
function toggleCode() {
  const accountCodeSelect = document.getElementById('勘定科目コード');
  const otherInput = document.getElementById('勘定科目コード（その他）');

  if (accountCodeSelect.value === 'その他') {
    otherInput.disabled = false;  // 「その他」が選択された場合、入力欄を有効化
    otherInput.style.backgroundColor = '#fff';  // 有効化時の背景色
  } else {
    otherInput.disabled = true;  // それ以外の場合、入力欄を無効化
    otherInput.style.backgroundColor = '#e9ecef';  // グレーアウト時の背景色
    otherInput.value = '';  // 無効化時に入力欄をクリア
  }
}
// -----------------------------------------------
// 勘定科目コード_ワイヤレス➡「その他」以外選択時、その他欄グレーアウト
// function toggleCode2() {
//   const accountCodeSelect = document.getElementById('勘定科目コード_ワイヤレス');
//   const otherInput = document.getElementById('勘定科目コード（その他）_ワイヤレス');

//   if (accountCodeSelect.value === 'その他') {
//     otherInput.disabled = false;  // 「その他」が選択された場合、入力欄を有効化
//     otherInput.style.backgroundColor = '#fff';  // 有効化時の背景色
//   } else {
//     otherInput.disabled = true;  // それ以外の場合、入力欄を無効化
//     otherInput.style.backgroundColor = '#e9ecef';  // グレーアウト時の背景色
//     otherInput.value = '';  // 無効化時に入力欄をクリア
//   }
// }

//   function fetchAddress() {
//     AjaxZip3.zip2addr('postcode', '', 'site-address', 'site-address');
// }

