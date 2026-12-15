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
      .on("click", () => { selectedId = p.id; showPatients(); showChart(); });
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
    const weight = r.weight ? `　体重 ${r.weight}kg` : "";
    $("#records").append($("<li>").text(`${r.date}${weight}\n症状：${r.symptom}\n${r.memo}`));
  });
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
  patients.find(x => x.id === selectedId).records.push(readForm(this));
  save();
  this.reset();
  showChart();
});

showPatients();
