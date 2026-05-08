import "./style.css";
import { initializeApp } from "firebase/app";
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { getFirestore } from "firebase/firestore";
import WordCloud from "wordcloud";

const firebaseConfig = {
  projectId: "vibecoding-9e36b",
  appId: "1:355787749393:web:aae019a5abd916cd1659b0",
  storageBucket: "vibecoding-9e36b.firebasestorage.app",
  apiKey: "AIzaSyA_r5bGlpDq6Vwz7XMV3Y9S-yMMOCMFJgQ",
  authDomain: "vibecoding-9e36b.firebaseapp.com",
  messagingSenderId: "355787749393",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const wordsRef = collection(db, "wordcloud_words");

const canvas = document.querySelector("#cloudCanvas");
const emptyState = document.querySelector("#emptyState");
const statusBadge = document.querySelector("#statusBadge");
const topWords = document.querySelector("#topWords");
const form = document.querySelector("#wordForm");
const submitButton = document.querySelector("#submitButton");
const wordInput = document.querySelector("#wordInput");
const weightInput = document.querySelector("#weightInput");
let currentWords = [];

const palette = ["#0f766e", "#f97316", "#2563eb", "#dc2626", "#7c3aed", "#15803d"];

function normalizeWords(docs) {
  const merged = new Map();

  docs.forEach((doc) => {
    const text = String(doc.text ?? "").trim();
    const key = text.toLocaleLowerCase("zh-Hant");
    const weight = Number(doc.weight ?? 1);

    if (!text) {
      return;
    }

    if (!merged.has(key)) {
      merged.set(key, {
        text,
        weight: 0,
      });
    }

    merged.get(key).weight += Number.isFinite(weight) ? weight : 1;
  });

  return [...merged.values()].sort((left, right) => right.weight - left.weight);
}

function renderTopWords(words) {
  topWords.innerHTML = "";

  words.slice(0, 8).forEach((word) => {
    const item = document.createElement("li");
    const text = document.createElement("span");
    const score = document.createElement("strong");

    text.textContent = word.text;
    score.textContent = word.weight;

    item.append(text, score);
    topWords.append(item);
  });
}

function renderWordCloud(words) {
  if (words.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  const list = words.map((word) => [word.text, Math.max(16, word.weight * 3)]);

  WordCloud(canvas, {
    list,
    gridSize: Math.max(10, Math.round(canvas.width / 48)),
    weightFactor: 1,
    fontFamily: "'Space Grotesk', 'Noto Sans TC', sans-serif",
    color: () => palette[Math.floor(Math.random() * palette.length)],
    backgroundColor: "transparent",
    rotateRatio: 0.18,
    minRotation: -Math.PI / 6,
    maxRotation: Math.PI / 6,
    drawOutOfBound: false,
    shrinkToFit: true,
  });
}

function updateStatus(text, tone = "neutral") {
  statusBadge.textContent = text;
  statusBadge.dataset.tone = tone;
}

async function handleSubmit(event) {
  event.preventDefault();

  const text = wordInput.value.trim();
  const weight = Number(weightInput.value);

  if (!text || !Number.isFinite(weight) || weight < 1) {
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "送出中...";

  try {
    await addDoc(wordsRef, {
      text,
      weight,
      createdAt: serverTimestamp(),
    });

    form.reset();
    weightInput.value = "8";
    updateStatus("已送出", "success");
    wordInput.focus();
  } catch (error) {
    console.error(error);
    updateStatus("寫入失敗", "error");
    window.alert("寫入 Firestore 失敗，請稍後再試。");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "送出到 Firestore";
  }
}

function resizeCanvas() {
  const container = canvas.parentElement;
  const width = Math.max(320, Math.floor(container.clientWidth - 48));
  const height = width < 700 ? 420 : 620;

  canvas.width = width * window.devicePixelRatio;
  canvas.height = height * window.devicePixelRatio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  if (currentWords.length > 0) {
    renderWordCloud(currentWords);
  }
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
form.addEventListener("submit", handleSubmit);

const wordsQuery = query(wordsRef, orderBy("createdAt", "desc"));

onSnapshot(
  wordsQuery,
  (snapshot) => {
    const docs = snapshot.docs.map((doc) => doc.data());
    currentWords = normalizeWords(docs);
    renderTopWords(currentWords);
    renderWordCloud(currentWords);
    updateStatus("即時同步中", "success");
  },
  (error) => {
    console.error(error);
    updateStatus("讀取失敗", "error");
  },
);
