const WORDS = {"Đóng":["Close","关闭"],"Đăng nhập":["Sign in","登录"],"Đăng nhập (không bắt buộc)":["Sign in (optional)","登录（可选）"],"Mật khẩu":["Password","密码"],"Mật khẩu (≥ 6 ký tự)":["Password (6+ characters)","密码（至少6位）"],"Tạo tài khoản":["Create account","注册"],"Dùng ẩn danh":["Use anonymously","匿名使用"],"Dùng cùng email với app Android để đồng bộ.":["Use the same email as the Android app to sync.","使用与安卓应用相同的邮箱进行同步。"],"Đăng xuất":["Sign out","退出"],"ẩn danh":["anonymous","匿名"],"Đăng xuất ẩn danh sẽ không vào lại được dữ liệu này. Tiếp tục?":["Signing out of an anonymous account loses access to this data. Continue?","退出匿名账户后将无法访问这些数据。继续？"],"Đồng bộ":["Sync","同步"],"Đã đồng bộ":["Synced","已同步"],"Đã đăng nhập":["Signed in","已登录"],"Chưa cấu hình Firebase":["Firebase is not configured","尚未配置 Firebase"],"Lỗi":["Error","错误"],"Tài liệu mới":["New document","新文档"],"＋ Tài liệu mới":["＋ New document","＋ 新文档"],"Tạo mới":["New","新建"],"Tìm tài liệu…":["Search documents…","搜索文档…"],"Không tên":["Untitled","无标题"],"ý":["ideas","条"],"Lưới":["Grid","网格"],"Hàng":["List","列表"],"▦ Lưới":["▦ Grid","▦ 网格"],"☰ Hàng":["☰ List","☰ 列表"],"Xóa":["Delete","删除"],"Hủy":["Cancel","取消"],"Lưu":["Save","保存"],"Online":["Online","在线"],"Offline":["Offline","离线"],"Đang đồng bộ…":["Syncing…","同步中…"],"Đang kết nối…":["Connecting…","连接中…"],"Chọn hoặc tạo tài liệu.":["Select or create a document.","请选择或新建文档。"],"👁 Bật":["👁 On","👁 开"],"👁 Ghi nhớ":["👁 Recall","👁 记忆"],"Thẻ":["Cards","卡片"],"Xuất Markdown":["Export Markdown","导出 Markdown"],"Phải":["Right","右侧"],"Tỏa phải":["Right tree","向右展开"],"Hai bên":["Balanced","两侧"],"Cây dọc":["Org chart","组织结构图"],"Xương cá":["Fishbone","鱼骨图"],"Ngang hàng":["Sibling","同级"],"Thụt lề":["Indent","缩进"],"Lùi lề":["Outdent","减少缩进"],"Lên":["Up","上移"],"Xuống":["Down","下移"],"＋ Thêm ý":["＋ Add idea","＋ 添加"],"Chạm để xem":["Tap to reveal","点按查看"],"Bấm để xem":["Click to reveal","点击查看"],"Flashcard nhánh này":["Flashcards for this branch","此分支的闪卡"],"Flashcard nhánh":["Branch flashcards","分支闪卡"],"Chưa nhớ":["Not yet","未记住"],"Tạm nhớ":["Almost","有点记得"],"Thuộc làu":["Mastered","已掌握"],"Thuộc":["Mastered","掌握"],"Quên":["Forgot","忘了"],"lần":["times","次"],"thẻ":["cards","张卡片"],"Hoàn thành!":["All done!","完成！"],"← Quay lại":["← Back","← 返回"],"Chạm để lật thẻ":["Tap to flip","点按翻面"],"Bấm để lật thẻ":["Click to flip","点击翻面"],"Chưa có thẻ. Hãy thêm ý con trước.":["No cards yet. Add sub-ideas first.","还没有卡片，请先添加子节点。"],"Chưa có thẻ. Hãy thêm ý con.":["No cards yet. Add sub-ideas.","还没有卡片，请添加子节点。"],"Cài đặt":["Settings","设置"],"Xanh rêu":["Forest Sage","森林绿"],"Đêm dịu":["Midnight Dark","午夜深色"],"Xanh biển":["Ocean Blue","海洋蓝"],"Giấy ấm":["Warm Paper","暖纸色"],"Anh đào":["Sakura Pastel","樱花粉"]};
const THEMES = [["Xanh rêu", "2F6B5B", "F5F7F9", "FFFFFF", "1E293B", "64748B", "E3F1EA"], ["Đêm dịu", "7DD3B0", "0F172A", "1E293B", "E2E8F0", "94A3B8", "24443B"], ["Xanh biển", "1D64B0", "F3F7FC", "FFFFFF", "10243E", "5B6B82", "DCEBFB"], ["Giấy ấm", "8A5A2B", "F6EFDD", "FCF7EA", "3B2F20", "7A6A54", "EEDFC0"], ["Anh đào", "A8487A", "FDF4F8", "FFFFFF", "3B2233", "80647A", "F8E1EE"]];
let lang = localStorage.getItem('lang') || 'vi', theme = +localStorage.getItem('theme') || 0;
export const tr = vi => (lang === 'vi' ? null : WORDS[vi]?.[lang === 'en' ? 0 : 1]) ?? vi;
export const locale = () => ({ vi: 'vi-VN', en: 'en-US', zh: 'zh-CN' })[lang];

const STATIC = [['#login p', 'textContent', 'Dùng cùng email với app Android để đồng bộ.'], ['#pass', 'placeholder', 'Mật khẩu (≥ 6 ký tự)'],
  ['#login button:not([type])', 'textContent', 'Đăng nhập'], ['#register', 'textContent', 'Tạo tài khoản'], ['#anon', 'textContent', 'Dùng ẩn danh'],
  ['#new', 'textContent', '＋ Tài liệu mới'], ['#search', 'placeholder', 'Tìm tài liệu…'], ['#eye', 'textContent', '👁 Ghi nhớ'], ['#del', 'textContent', 'Xóa'],
  ...['Tỏa phải', 'Hai bên', 'Cây dọc', 'Xương cá'].map((k, i) => [`#layout option:nth-child(${i + 1})`, 'textContent', k])];

export function initPrefs(onChange) {
  const pick = (value, options, set) => {
    const s = document.createElement('select');
    s.append(...options.map(([v, text]) => new Option(text, v)));
    s.value = value;
    s.onchange = () => { set(s.value); apply(); onChange(); };
    return s;
  };
  function apply() {
    const [, g, bg, card, ink, mut, tint] = THEMES[theme];
    Object.entries({ g, bg, card, ink, mut, tint }).forEach(([k, v]) => document.documentElement.style.setProperty('--' + k, '#' + v));
    document.documentElement.style.colorScheme = theme === 1 ? 'dark' : 'light';
    document.documentElement.lang = lang;
    STATIC.forEach(([sel, prop, key]) => document.querySelector(sel)[prop] = tr(key));
    document.getElementById('prefs').replaceChildren(
      pick(theme, THEMES.map((t, i) => [i, tr(t[0])]), v => localStorage.setItem('theme', theme = +v)),
      pick(lang, [['vi', 'Tiếng Việt'], ['en', 'English'], ['zh', '简体中文']], v => localStorage.setItem('lang', lang = v)));
  }
  apply();
}
