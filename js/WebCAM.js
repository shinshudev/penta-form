
// WEBCAM料金シミュレーション
function calculate() {
  // 入力値の取得
  const n = parseInt(document.getElementById('months').value); // 利用月数
  const a = parseInt(document.getElementById('camera1').value); // ドーム型カメラの個数
  const b = parseInt(document.getElementById('camera2').value); // バレット型カメラの個数
  const c = parseInt(document.getElementById('camera3').value); // ウェアラブルカメラの個数

  // 初期費用の計算 (税抜)
//   const initialCost = a * ドーム型 + b * バレット型 + c * ウェアラブル型;
  const initialCost = a * 33000 + b * 18000 + c * 20000;

  // 月額費用の計算 (税抜、割引適用前)
//  const runningCost = a * ドーム型 + b * バレット型 + c * ウェアラブル型;
  const runningCost = a * 26000 + b * 16000 + c * 26000;

  // 割引金額の計算
// ドーム型は2個以上で1個あたり5,000円割引、バレット型は2個以上で1個あたり2,000円割引
  const discountAmount = ((a > 1 ? a - 1 : 0) * 5000) + ((b > 1 ? b - 1 : 0) * 2000);

  // 割引後の月額費用の計算 (税抜)
  const runningCostAfterDiscount =
      a * 26000 - ((a > 1 ? a - 1 : 0) * 5000) +
      b * 16000 - ((b > 1 ? b - 1 : 0) * 2000) +
      c * 26000;

  // 合計（税抜）の計算
  const subtotal =
      initialCost +
      runningCostAfterDiscount * n;

  // 消費税の計算
  const taxAmount = Math.round(subtotal * 0.1);

  // 総合計(税込み)の計算
  const totalCostWithTax = subtotal + taxAmount;

  // 結果の表示
  document.getElementById('initialCost').innerText = initialCost.toLocaleString();
  document.getElementById('runningCost').innerText = runningCost.toLocaleString();
  document.getElementById('discountAmount').innerText = discountAmount.toLocaleString();
  document.getElementById('runningCostAfterDiscount').innerText = runningCostAfterDiscount.toLocaleString();
  document.getElementById('subtotal').innerText = subtotal.toLocaleString();
  document.getElementById('taxAmount').innerText = taxAmount.toLocaleString();
  document.getElementById('totalCostWithTax').innerText = totalCostWithTax.toLocaleString();
}