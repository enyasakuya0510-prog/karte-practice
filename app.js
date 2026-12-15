// データはブラウザの中（localStorage）に保存します
const KEY = "karte-practice";

// 最初に入っている架空のデータ
const sample = [
  { id: 1, name: "ポチ", species: "犬", owner: "佐藤（架空）",
    records: [{ date: "2026-12-01", weight: "8.4", symptom: "くしゃみ", memo: "食欲はある。様子を見る。" }] },
  { id: 2, name: "ミケ", species: "猫", owner: "鈴木（架空）", records: [] },
  { id: 3, name: "きなこ", species: "うさぎ", owner: "高橋（架空）", records: [] }
];

let patients = load();
let selectedId = null;
let editing = null; // 訂正中の記録

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || sample;
  } catch (e) {
    return sample;
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(patients));
    $("#message").text("保存しました。");
  } catch (e) {
    $("#message").text("保存できませんでした。ブラウザの設定を確認してください。");
  }
}

// 患者一覧を表示する（検索の言葉で絞り込む）
function showPatients() {
  const word = $("#search").val().trim();
  const found = patients.filter(p => (p.name + p.owner + p.species).includes(word));
  $("#patients").empty();
  if (found.length === 0) {
    $("#patients").append($("<li>").text("該当する患者はいません。"));
  }
  found.forEach(p => {
    // .text() を使うと、入力された文字がHTMLとして実行されない
    const button = $("<button type='button'>")
      .text(`${p.name}（${p.species}）／${p.owner}`)
      .attr("aria-pressed", p.id === selectedId)
      .on("click", () => { selectedId = p.id; stopEdit(); showPatients(); showChart(); });
    $("#patients").append($("<li>").append(button));
  });
}

// 選んだ患者のカルテを表示する
function showChart() {
  const p = patients.find(x => x.id === selectedId);
  $("#empty").prop("hidden", !!p);
  $("#chart").prop("hidden", !p);
  if (!p) return;
  $("#patient-info").text(`${p.name}（${p.species}）　飼い主：${p.owner}`);
  $("#records").empty();
  if (p.records.length === 0) {
    $("#records").append($("<li>").text("まだ記録はありません。"));
  }
  // 新しい日付を上にする
  [...p.records].sort((a, b) => b.date.localeCompare(a.date)).forEach(r => {
    const item = $("<li>").text(recordText(r) + "\n");
    item.append($("<button type='button' class='sub'>").text("訂正する").on("click", () => startEdit(r)));
    // 訂正前の内容（新しい訂正を上にする）
    if (r.history) {
      const box = $("<details>").append($("<summary>").text(`訂正前の内容（${r.history.length}件）`));
      [...r.history].reverse().forEach(old => {
        box.append($("<p>").text(`${old.changedAt} に訂正する前\n${recordText(old)}`));
      });
      item.append(box);
    }
    $("#records").append(item);
  });
}

function recordText(r) {
  const weight = r.weight ? `　体重 ${r.weight}kg` : "";
  return `${r.date}${weight}\n症状：${r.symptom}\n${r.memo}`;
}

// 記録の内容をフォームに入れて、訂正を始める
function startEdit(record) {
  editing = record;
  const form = $("#record-form")[0];
  ["date", "weight", "symptom", "memo"].forEach(key => { form.elements[key].value = record[key]; });
  $("#save-record").text("訂正を保存する");
  $("#cancel-edit").prop("hidden", false);
  form.scrollIntoView();
  form.elements.symptom.focus();
}

function stopEdit() {
  editing = null;
  $("#record-form")[0].reset();
  $("#save-record").text("記録する");
  $("#cancel-edit").prop("hidden", true);
}

// フォームの入力内容をまとめて受け取る
function readForm(form) {
  return Object.fromEntries(new FormData(form));
}

$("#search").on("input", showPatients);

$("#patient-form").on("submit", function (e) {
  e.preventDefault();
  const data = readForm(this);
  const patient = { id: Date.now(), ...data, records: [] };
  patients.push(patient);
  selectedId = patient.id;
  save();
  this.reset();
  $("#search").val("");
  showPatients();
  showChart();
});

$("#record-form").on("submit", function (e) {
  e.preventDefault();
  // 改行コードをそろえて、変更の有無を正しく比べる
  const data = readForm(this);
  data.memo = data.memo.replace(/\r\n/g, "\n");
  if (editing) {
    const { history = [], ...before } = editing;
    if (Object.keys(data).some(key => data[key] !== before[key])) {
      // 上書きする前に、今の内容を履歴に残す
      history.push({ ...before, changedAt: new Date().toLocaleString("ja-JP") });
      Object.assign(editing, data, { history });
      save();
    } else {
      $("#message").text("変更がないので、そのままにしました。");
    }
  } else {
    patients.find(x => x.id === selectedId).records.push(data);
    save();
  }
  stopEdit();
  showChart();
});

$("#cancel-edit").on("click", stopEdit);

// 患者を追加したときは、訂正中の状態を解除する
$("#patient-form").on("submit", stopEdit);

showPatients();
