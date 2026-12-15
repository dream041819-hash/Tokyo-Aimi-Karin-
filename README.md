# 東京旅行 V4｜GitHub Pages 多人版

## 1. Firebase（只需管理者設定一次）
1. 到 https://console.firebase.google.com/ 建立專案，新增 Web App，複製 Firebase config 的公開用戶端設定至 firebase-config.js。不要放服務帳戶金鑰或密碼。
2. Authentication → Sign-in method → Email/Password 啟用。Users → Add user，為每位同行者建立個別帳號，記下 UID，私下提供密碼。
3. Firestore Database → Create database（Production mode）。Rules 頁貼上 firestore.rules，將 REPLACE_UID_1、REPLACE_UID_2 改成真實 UID；更多旅伴就增加清單項目。Publish。不要使用公開讀寫規則。
4. Authentication → Settings → Authorized domains，加入 GitHub Pages 的網域（例如 chiuefang14-ellen.github.io）。

## 2. GitHub Pages
建立新 repository（例如 tokyo-trip），將 index.html、shared.js、firebase-config.js、.nojekyll 上傳到根目錄。Settings → Pages → Deploy from a branch → main / (root) → Save。網站網址以 GitHub 顯示為準。部署後分享網址給同行者，個別登入即可共用。

## 3. 使用與驗收
- 兩個不同帳號分別在手機與電腦登入；新增一筆商品及照片，確認另一端看到；再勾選、改照片、編輯與刪除。
- 新增一筆記帳，確認雙方總額和付款人統計；同一筆支出只登記一次。匯率預設 0.215，可各自調整，非即時匯率。
- 地瓜抹醬照片：登入後按「加入地瓜抹醬範例」一次，固定 ID 避免重複建立。
- 登出後不得讀取雲端清單；未列入 UID 的帳號應被拒絕。
- 未設定 Firebase 時只能使用本機預覽；原本本機購物清單、記帳不會自動搬到雲端。行前準備維持個人本機資料。
- 照片在瀏覽器壓縮成 JPEG 後存入各商品文件，不需額外啟用 Storage。Firestore 有文件大小、用量與配額限制；請留意 Firebase 控制台。兩人同時修改同欄位時最後寫入為準。
- GitHub Pages 公開網站的靜態行程可被任何取得網址的人讀取，請先確認可公開；依使用者需求保留完整住宿地址、房號及導航；知道網址不等於存取權限控制，發布前請確認可接受這些資訊被公開讀取。購物/記帳資料受 Firebase UID 規則保護。
- 共用版尚未連線真實 Firebase 專案，需完成上述雙裝置測試才能確認正式同步。未提供自動分帳結算，只統計每人付款。

官方說明：https://firebase.google.com/docs/auth/web/start 、https://firebase.google.com/docs/firestore/query-data/listen 、https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
