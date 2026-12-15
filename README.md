# 東京旅行 V5｜管理者行程編輯＋旅伴自行註冊

## 功能
- 管理者可直接在每日行程頁編輯日期、時間、景點、說明、備註、地圖連結，新增或刪除行程；儲存到 Firestore 後全員同步。
- 旅伴以 Email、密碼及邀請碼自行註冊，不需管理者逐一在 Firebase Console 建立帳號。
- 旅伴可共用購物清單、商品照片及記帳；不可修改正式行程。
- 管理者由 firebase-config.js 的 ownerEmail 與 Firestore Rules 的管理者 Email 指定。

## Firebase 初次設定（管理者）
1. 建立 Firebase 專案與 Web App，Authentication 啟用 Email/Password。
2. 建立 Firestore Database（Production mode）。
3. firebase-config.js 填入 apiKey、authDomain、projectId、appId，並將 ownerEmail 改成管理者自己的 Email。
4. 先在 Firebase Console → Authentication → Users → Add user，建立管理者帳號（使用你自己的 Email 與自訂密碼）。
5. 在 Firestore 建立 settings 集合、invite 文件，欄位 code 設定一組不易猜測的邀請碼（建議 12 位以上隨機英數字）。
6. 將 firestore.rules 中 REPLACE_ADMIN_EMAIL 改成完全相同的管理者 Email，貼至 Firestore Rules 並 Publish。
7. Authentication → Settings → Authorized domains 加入 GitHub Pages 網域，例如 chiuefang14-ellen.github.io。
8. GitHub Pages 上傳 index.html、shared.js、firebase-config.js、firestore.rules、README.md、.nojekyll 至 repository 根目錄。

## 旅伴加入
1. 旅伴打開 GitHub Pages 網址，在購物/記帳頁填 Email、自己設定的密碼、管理者提供的邀請碼，按「註冊並加入旅行」。
2. 註冊完成後自動登入；之後使用相同 Email/密碼登入。
3. 不要把邀請碼放在公開網頁或 GitHub 原始碼。只私下傳給同行者；若外流，管理者可在 Firestore 的 settings/invite 文件更換 code。

## 權限
- 管理者：完整行程編輯、購物、記帳。
- 一般成員：讀取行程、共用購物清單、照片與記帳；不能新增/修改/刪除 trip 文件。
- Firestore Rules 以管理者 Email 與 members/{uid} 驗證權限。不要改成公開讀寫規則。

## 注意
- 網站靜態 HTML 與原有住宿地址可被任何取得 GitHub Pages 網址的人讀取；Firebase 登入只保護雲端購物/記帳與行程同步資料，不會保護靜態 HTML。
- 行程編輯器可編輯日期、時間、景點、說明、備註、地圖連結；地圖連結每行輸入「連結名稱|完整網址」。
- 原始行程先保留在 index.html。管理者第一次儲存任一行程時，會建立 trip/content 雲端版本；建議首次登入後進每日行程，按「編輯行程」再按「儲存日期及所有行程到雲端」，將完整原始行程發布到雲端。
- Firebase Spark 免費額度有限；超過配額服務可能暫停。上線前請雙裝置驗收。
