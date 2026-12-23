# MindOutline Web

## 1. Cấu hình Firebase
- Console > Project settings > Your apps > thêm **Web app** (cùng project với Android), dán firebaseConfig vào `firebase-config.js`.
- Authentication > bật Email/Password và Anonymous. Thêm tên miền của bạn vào Settings > Authorized domains.

## 2. Firestore Rules
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/documents/{documentId} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

## 3. Chạy và deploy
- Chạy thử: `python3 -m http.server 8000` (không mở trực tiếp file index.html).
- GitHub Pages / Cloudflare Pages: chép các file vào thư mục `mind/` của repo bosua.site rồi push. Không cần bước build. Địa chỉ: bosua.site/mind/

## Lưu ý đồng bộ
- Web và Android phải dùng cùng một email (tài khoản ẩn danh trên hai nơi là khác nhau).
- Web cập nhật real-time; app Android hiện chỉ đồng bộ khi bấm "Đồng bộ".
- Hai nơi cùng sửa một tài liệu: bản ghi sau ghi đè cả tài liệu.
