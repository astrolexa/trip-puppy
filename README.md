# Trip Puppy：多人共同編輯的旅遊行程網站

為一趟 15 天的荷蘭、芬蘭冬季旅行（2026/12/19 – 2027/01/03）製作的行程規劃網站。兩位旅伴可以同時編輯每日行程、記錄訂位狀態與花費，出發後在手機上查看當天行程與地圖。

- 線上展示：**https://trip-puppy.vercel.app**
- 展示帳號：`demo`／`demo1234`（唯讀，可瀏覽全部功能，無法修改資料）

![改版後的桌面版畫面](docs/images/after-desktop.jpg)

## 功能

- **時間軸行程**：每日一欄，活動依時間排序；可新增、編輯、刪除、快速新增備註。
- **訂位狀態追蹤**：尚須訂位、已訂位、已付款、須尋找四種狀態，首頁統計各狀態數量。
- **花費統計**：每筆活動可記錄金額與幣別（EUR／TWD／USD），自動加總每日與全程花費。
- **地圖**：側欄嵌入 Google 地圖，點選活動即顯示該地點。
- **匯出**：將行程匯出成圖片或 PDF，離線時也能查看。
- **個人化**：淺色／深色模式、三種強調色、自訂頭像。

## 架構

```mermaid
flowchart LR
    subgraph Client[瀏覽器]
        P[Next.js App Router 頁面<br/>React 19]
    end
    subgraph Vercel
        R[Route Handlers<br/>/api/auth, /api/itinerary, /api/trip, /api/upload]
        A[auth.ts<br/>JWT（httpOnly cookie）+ bcrypt]
    end
    DB[(Neon PostgreSQL<br/>Prisma 7)]
    BL[(Vercel Blob<br/>上傳圖片)]

    P -- fetch --> R
    R --> A
    R -- Prisma Client --> DB
    R -- put() --> BL
```

**資料模型**：`Trip` 1─N `ItineraryDay` 1─N `Activity`，以及 `User`。刪除行程或某一天時，以 `onDelete: Cascade` 一併刪除底下的活動。

| 技術 | 用途 |
|---|---|
| Next.js 16（App Router）、React 19、TypeScript | 前端與 API |
| Prisma 7 + `@prisma/adapter-pg` | 資料存取 |
| PostgreSQL（Neon） | 資料庫 |
| jsonwebtoken、bcryptjs | 登入與密碼雜湊 |
| html2canvas、jsPDF | 匯出圖片與 PDF |
| Vercel、Vercel Blob | 部署與圖片儲存 |

## 設計決策

**1. 樣式整理：保留極光配色，改用語意化色彩變數**

第一版的顏色直接寫在各元件中，淺色與深色模式也各自維護一套覆寫樣式，調整一個顏色要改很多地方。整理時保留極光主題的深藍底色與青綠漸層，把顏色抽成語意化的 CSS 變數（`--bg`、`--surface`、`--accent`、`--danger`……），淺色與深色只差在變數值，元件樣式只需一份，樣式表因此從 2,028 行減少到約 1,700 行。

整理過程也修正了一個字體問題：切換主題時程式會覆寫 `<html>` 的 class，連帶移除了字型變數，導致英文與數字退回瀏覽器預設的襯線字體。現在統一使用 Helvetica／系統無襯線字體，不再依賴該 class。

| 改版前 | 目前版本 |
|---|---|
| ![改版前](docs/images/before-desktop.jpg) | ![目前版本](docs/images/after-desktop.jpg) |

<p>
  <img src="docs/images/after-login.jpg" width="68%" alt="登入頁">
  <img src="docs/images/after-mobile.jpg" width="28%" alt="手機版">
</p>

**2. 唯讀展示帳號**

網站存放的是真實行程，公開展示時不能讓訪客修改。`demo` 帳號可以登入並使用所有檢視功能；所有會修改資料的 API（新增、編輯、刪除、上傳）都會先檢查身分，`demo` 一律回傳 403。

**3. 機密資料不放在程式碼中**

- 帳號密碼由環境變數 `SEED_USERS` 在 seed 時建立，資料庫只保存 bcrypt 雜湊。
- `JWT_SECRET` 為必填環境變數，未設定時直接報錯，不使用預設值。
- 上傳 API 需要登入，只接受 5MB 以內的圖片。

**4. 從 Zeabur 遷移到 Vercel + Neon**

原部署平台 Zeabur 停止服務，改用 Vercel 部署、Neon 提供 PostgreSQL。遷移步驟：

1. 以 `pg_dump` 備份原資料庫。
2. 匯入 Neon 後，核對行程、天數、活動筆數是否一致。
3. Vercel 的檔案系統是唯讀的，上傳功能改用 Vercel Blob；有設定 `BLOB_READ_WRITE_TOKEN` 時存到 Blob，本機開發則仍寫入 `public/uploads`。

## 本機執行

```bash
cp .env.example .env            # 填入 JWT_SECRET 等設定
docker compose up -d            # 啟動 PostgreSQL 18
npm install
npx prisma db push              # 建立資料表
npx prisma db seed              # 建立帳號與範例行程
npm run dev                     # http://localhost:3000
```

| 環境變數 | 說明 |
|---|---|
| `DATABASE_URL` | PostgreSQL 連線字串 |
| `JWT_SECRET` | 簽署登入 cookie 的隨機字串 |
| `SEED_USERS` | seed 時建立的編輯帳號，格式 `name:password,name:password` |
| `DEMO_PASSWORD` | 唯讀展示帳號的密碼（預設 `demo1234`） |
| `BLOB_READ_WRITE_TOKEN` | 設定後上傳圖片改存 Vercel Blob |

## 檔案結構

```
src/app/            頁面與 API（App Router）
  api/              auth、itinerary、trip、upload、user
src/components/     行程卡片、每日欄位、地圖側欄、編輯視窗等元件
src/lib/            Prisma client、驗證
src/styles/         CSS Modules
prisma/             schema 與 seed
```
