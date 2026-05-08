# Firebase 即時文字雲

使用 Firebase Firestore 製作的即時文字雲網頁，適合課堂暖身、回饋蒐集與投票活動。

## 功能

- 即時讀取 `wordcloud_words` 集合
- 送出關鍵字後立即寫入 Firestore
- 同詞自動累加權重
- 顯示熱門詞彙排行
- 可部署到 Firebase Hosting

## 本機開發

```bash
npm install
npm run dev
```

## 建置

```bash
npm run build
```

## 部署

```bash
npx firebase-tools deploy --only hosting,firestore:rules
```
