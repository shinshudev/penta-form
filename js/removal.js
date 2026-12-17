// ------------------------------------------------------------
// 撤去希望チェック時、撤去希望日入力欄を表示
// ------------------------------------------------------------
function toggleRemovalBox(checkbox) {

    const removalBox =
        checkbox.closest('.col-11').querySelector('.removal_box');

    const targetDateInput =
        document.getElementById(checkbox.id + '_希望日');

    if (checkbox.checked) {

        removalBox.style.display = 'block';

    } else {

        removalBox.style.display = 'none';

        if (targetDateInput) {
            targetDateInput.value = '';
        }
    }
}

// ------------------------------------------------------------
// 撤去希望にチェックがある場合、撤去希望日の入力を必須チェック
// ------------------------------------------------------------
document.getElementById('form').addEventListener('submit', function (e) {

    const items = [
        'NTT回線',
        '複合機',
        'プロッタ'
    ];

    for (const item of items) {

        const checkbox =
            document.getElementById(item + '_撤去');

        const date =
            document.getElementById(item + '_撤去希望日');

        if (checkbox.checked && !date.value) {

            alert(item + ' 撤去希望日を入力してください。');

            date.focus();

            e.preventDefault();

            return false;
        }
    }
});