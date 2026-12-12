# 東北旅繪 · 夏日家族旅記

2026 年 8 月 13 日至 19 日。七天、17 篇札記與 81 張實拍照片。可依日期、主題選圖，在章節末查看原訂交通資料，或從「收藏」下載離線包和列印七日紀念冊。

## 本機使用

需要 Python 3.12。將家人通行密碼存在專案根目錄的 `.site-password`，勿提交此檔。

```powershell
python -m pip install -r requirements.txt
python scripts/lock_site.py
python -m http.server 8186 --bind 127.0.0.1 --directory _site
```

在瀏覽器開啟 [本機旅記](http://127.0.0.1:8186/)。只提供 `_site` 目錄。直接開 HTML 檔案無法使用完整功能。重新建置後，舊分頁若還顯示上一版，請重新整理讓 Service Worker 完成更新。

- 預設在分頁工作階段保留當版解密金鑰。勾選「在這台私人裝置記住我」才會持續保存金鑰。可以存取該瀏覽器資料的人也能使用此金鑰。共用裝置請登出。登出不會清掉加密快取、行前勾選或本機車次筆記。
- 收藏中的車次備忘與勾選沿用舊版瀏覽器的本機儲存，未加密，不跨裝置同步，請勿填入敏感資料。
- 完整離線包包含參考圖片、實拍原圖及縮圖。第一次請連網下載，等到完成提示再離線。外部地圖與天氣需連網。新版會換金鑰與快取，請重新登入及下載。
- 從「收藏」選「列印紀念冊 / 儲存 PDF」會準備全部章節。輸出的 PDF 含未加密的家人照片，請妥善保管。

## 編輯與驗證

- `_source/journal.json` 存放逐日札記。每個章節的 cover 是當天照片的索引，從 0 開始。照片放在 images，保留 file、alt、caption 與 topic。
- `_source/archive.html`、`addresses.json` 與 `archive.js` 保存舊版行程、地址、勾選及備忘。原始規劃與實際旅記分開呈現。
- `_source/index.html` 是公開封套，`pages.html` 是加密內頁。封面插畫 cover.webp 為生成插畫。樣式、相簿、導覽、解鎖分別在 book.css、viewer.js、book.js、unlock.js。
- 重新建置後執行 `python scripts/check_site.py` 驗證加密內容、圖片、容量與發布清單。產物位於忽略提交的 `_site/`。

## GitHub Pages

**原始倉庫含未加密的 images 與 _source，也包含歷史版本。若倉庫公開，任何人均可從 Git 讀取。** 網站加密僅保護建置後的內容，無法撤回舊下載。先確認原始碼倉庫、歷史與發布權限的可見範圍，再決定是否上傳。不要從來源分支直接發布網站。

在支援 Pages 的私人倉庫中，將 Pages 來源設為 GitHub Actions，在 Actions 的 repository secrets 設定 `SITE_PASSWORD`，使用足夠長且獨立的通行密碼。推送 main 或手動執行工作流程時，建置程式會使用 PBKDF2-SHA256 與 AES-GCM 加密札記、原圖和縮圖，驗證後只上傳 `_site`。缺少密碼會中止。請限制能修改工作流程與讀取私有原稿的人員。
