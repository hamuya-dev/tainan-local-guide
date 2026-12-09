(() => {
  "use strict";

  const STORAGE_LANG_KEY = "hamuya_guide_lang";
  const STORAGE_AUTH_KEY = "hamuya_guide_auth_at";
  const STORAGE_AUTH_TYPE_KEY = "hamuya_auth_type";
  const STORAGE_STAY_UNTIL_KEY = "hamuya_stay_until";
  const STORAGE_PROMO_USED_KEY = "hamuya_promo_used";
  const STORAGE_PROMO_SOURCE_KEY = "hamuya_promo_source";
  const STORAGE_PROMO_TRACKED_KEY = "hamuya_ga_promo_start_sent";
  const SESSION_GUEST_TRACKED_KEY = "hamuya_ga_guest_start_sent";
  const SESSION_SPOT_VIEWED_KEY = "hamuya_ga_spot_viewed_ids";
  const GUEST_NOTES_API_URL = "https://script.google.com/macros/s/AKfycbx9WZsJvkTnxlC9oXym7jroqNVYSGPEOQ3YIbWKMStyiGRjnbA50ybX_ysd0uuJkfLHZQ/exec";
  const PROMO_SOURCE_EVENTS = new Set([
    "promo_start",
    "click_official_site",
    "click_booking",
    "click_line",
    "map_view",
    "spot_view_on_map",
    "guest_note_open",
    "guest_note_submit",
    "spot_action",
    "spot_view",
  ]);
  const HAMUYA_COORDS = { lat: 22.995461, lng: 120.204605 };
  const AUTH_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours (3 days)
  const STAY_GRACE_TTL_MS = 72 * 60 * 60 * 1000; // 72 hours post-checkout grace period
  const STAY_TOKEN_PARAM_KEY = "g";
  const STAY_TOKEN_SALT = "hamuya-tainan-2026-stay-v1";
  const STAY_TOKEN_XOR_MASK = 0x5A3C96E1;
  const GUEST_PARAM_KEY = "guest";
  const GUEST_PARAM_VALUE = "hamuya";
  const PROMO_PARAM_KEY = "promo";
  const PROMO_PARAM_VALUE = "tainan2026";
  const SUPPORTED_LANGS = ["ja", "zh-TW", "en", "ko"];

  // Map UI language code -> data/spots.json key
  const DATA_LANG_KEY = {
    ja: "ja",
    "zh-TW": "zh",
    en: "en",
    ko: "ko",
  };

  const TIME_OPTIONS = ["morning", "lunch", "dinner", "late_night"];
  const CATEGORY_OPTIONS = ["local_food", "cafe_sweets", "bar", "sightseeing"];
  const DISTANCE_OPTIONS = ["walk_5", "walk_15", "bike_far"];

  const I18N = {
    ja: {
      pageTitle: "はむ家 台南ローカルガイド",
      appTitle: "はむ家 台南ローカルガイド",
      appSubtitle: "はむ家のリアルなおすすめ案内",
      headerBooking: "宿泊予約 ↗",
      filterTime: "時間帯",
      filterCategory: "ジャンル",
      filterDistance: "距離",
      all: "すべて",
      time: {
        morning: "朝",
        lunch: "昼",
        dinner: "夜",
        late_night: "深夜",
      },
      category: {
        local_food: "グルメ",
        cafe_sweets: "カフェ・スイーツ",
        bar: "お酒",
        sightseeing: "散歩・観光",
      },
      distance: {
        walk_5: "徒歩5分以内",
        walk_15: "徒歩6〜15分",
        bike_far: "自転車・少し遠く",
      },
      walkMinutesLabel: (m) => `はむ家から徒歩約${m}分`,
      filterPick: "特集",
      hamuPickFilter: "⭐ 迷ったらここ",
      hamuPickBadge: "⭐ はむ家推し",
      hamusanOshiLabel: "はむさんオシ",
      tags: {
        breakfast: "朝ごはん",
        late_night: "深夜OK",
        drinks: "お酒あり",
        solo_ok: "ひとりOK",
        first_tainan: "台南名物",
        jp_friendly: "日本語OK",
        vegetarian_ok: "ベジ対応",
        animal_cafe: "動物カフェ",
        retro: "レトロ・古民家",
        work_friendly: "作業・休憩OK",
        reservation: "予約推奨",
      },
      hoursNotice: "ⓘ 営業時間・定休日・料金などは変更される場合があります。最新情報はGoogleマップ等でご確認ください。",
      searchPlaceholder: "店名・料理名で検索（例：牛肉湯、豆花）",
      searchClearLabel: "検索ワードをクリア",
      resultsCount: (n) => `${n}件のスポット`,
      resetInline: "条件クリア",
      ownerNoteLabel: "はむ家の一言メモ",
      pointOrderLabel: "指差し注文ワード",
      pointExpand: "拡大表示",
      pointModalBadge: "お店の人に見せてください",
      pointModalClose: "閉じる",
      openMaps: "Googleマップで行く",
      viewOnMap: "地図で見る",
      readBlog: "ブログ記事を読む",
      watchYoutube: "YouTubeで見る",
      guestNotesTitle: "ゲストの一言メモ",
      guestNoteWriteBtn: "💬 一言メモを書く",
      guestNotePrompt: "美味しかったメニューやおすすめの時間帯など、次の旅人へのヒントを教えてください。",
      guestNoteApproval: "※内容確認後に掲載されます",
      guestNoteNicknameLabel: "ニックネーム（任意）",
      guestNoteNicknamePlaceholder: "未入力の場合は Guest になります",
      guestNoteCommentLabel: "一言メモ（必須）",
      guestNoteCommentPlaceholder: "例：朝9時ごろに行くと並ばずに入れました！おすすめメニューなど",
      guestNoteSubmit: "メモを送る",
      guestNoteSubmitting: "送信中...",
      guestNoteSuccess: "ありがとうございます！内容確認後に掲載されます。",
      guestNoteClose: "閉じる",
      guestNoteErrRequired: "一言メモを入力してください。",
      guestNoteErrTooLong: "300文字以内で入力してください。",
      guestNoteErrFailed: "送信できませんでした。通信状況をご確認のうえ、もう一度お試しください。",
      guestNoteShowMore: (n) => `もっと見る（ほか${n}件）`,
      guestNoteShowLess: "折りたたむ",
      emptyTitle: "条件に合うスポットが見つかりませんでした",
      emptyDesc: "検索ワードや時間帯・ジャンル・距離の絞り込み条件を変えてみてください。",
      resetEmpty: "フィルターをすべて解除",
      errorTitle: "スポットデータを読み込めませんでした",
      errorDesc: "通信状況を確認して、もう一度お試しください。",
      retryLoad: "再読み込み",
      footerLineBtn: "はむ家 公式LINE ↗",
      footerNote: "台南ゲストハウス はむ家（Hamuya / 哈木家）ローカルガイド v1.1",
      scrollToTop: "トップへ戻る",
      viewList: "リスト",
      viewMap: "マップ",
      backToList: "← リストに戻る",
      legendHome: "はむ家",
      legendPick: "はむ家推し",
      legendSpot: "スポット",
      mapPopupDetails: "詳細を見る",
      mapPopupMaps: "Googleマップで開く ↗",
      mapHomeTitle: "台南ゲストハウス はむ家",
      mapHomeDesc: "中西區忠義路二段158巷20弄39號",
      mapNoCoords: "現在絞り込み中のスポットには位置情報（緯度・経度）がまだ登録されていません。座標が登録され次第ここにピンが表示されます。",
      mapPartialCoords: (shown, total) => `${total}件中 ${shown}件を地図に表示中（位置情報登録済みのスポット）`,
      mapUnavailable: "地図を読み込めませんでした。通信状況をご確認のうえ、リスト表示をご利用ください。",
      mapLocateBtn: "現在地を表示",
      mapYouAreHere: "現在地",
      mapLocateError: "現在地を取得できませんでした。位置情報の設定をご確認ください。",
      mapLocateUnsupported: "このブラウザでは位置情報を利用できません。",
      authTitle: "はむ家 宿泊ゲスト専用ガイド",
      authDesc: "はむ家にご宿泊のゲスト専用ページです。館内に掲示されているQRコードをスキャンしてご利用ください。",
      authPromoExpiredTitle: "72時間のお試し期間が終了しました。",
      authPromoExpiredDesc: "はむ家の台南ローカルガイドはいかがでしたか？\nこちらは、はむ家にご宿泊のゲスト向けのガイドです。\n台南に遊びに来るときは、ぜひはむ家にも泊まりに来てくださいね！",
      authGuestExpiredTitle: "ご宿泊ありがとうございました！",
      authGuestExpiredDesc: "台南での滞在はいかがでしたか？\n宿泊ゲスト向けローカルガイドの利用期間が終了しました。\nまた台南でお会いできるのを楽しみにお待ちしています！",
      authPromoSiteBtn: "はむ家公式サイト ↗",
      authPromoBookingBtn: "空室・料金を見る ↗",
      authValidity: "※ QRコードをスキャンすると、そのまま3日間（72時間）ご利用いただけます",
    },
    "zh-TW": {
      pageTitle: "哈木家 台南在地指南",
      appTitle: "哈木家 台南在地指南",
      appSubtitle: "哈木家的私房口袋名單",
      headerBooking: "訂房 ↗",
      filterTime: "時段",
      filterCategory: "類型",
      filterDistance: "距離",
      all: "全部",
      time: {
        morning: "早",
        lunch: "午",
        dinner: "晚",
        late_night: "宵夜",
      },
      category: {
        local_food: "美食",
        cafe_sweets: "咖啡・甜點",
        bar: "酒吧・小酌",
        sightseeing: "散步・景點",
      },
      distance: {
        walk_5: "步行5分鐘內",
        walk_15: "步行6～15分鐘",
        bike_far: "騎車・稍遠",
      },
      walkMinutesLabel: (m) => `從哈木家步行約${m}分鐘`,
      filterPick: "精選",
      hamuPickFilter: "⭐ 不知道去哪？看這裡",
      hamuPickBadge: "⭐ 哈木家精選",
      hamusanOshiLabel: "哈木桑推薦",
      tags: {
        breakfast: "早餐",
        late_night: "宵夜・深夜",
        drinks: "有酒類",
        solo_ok: "適合獨旅",
        first_tainan: "台南經典",
        jp_friendly: "日文友善",
        vegetarian_ok: "素食友善",
        animal_cafe: "動物咖啡廳",
        retro: "老宅・復古",
        work_friendly: "適合休息・工作",
        reservation: "建議預約",
      },
      hoursNotice: "ⓘ 營業時間、公休日與價格等可能有所變動，出發前請以 Google 地圖等最新資訊為準。",
      searchPlaceholder: "搜尋店名或料理（例：牛肉湯、豆花）",
      searchClearLabel: "清除搜尋文字",
      resultsCount: (n) => `共 ${n} 個推薦地點`,
      resetInline: "清除篩選",
      ownerNoteLabel: "哈木家私房筆記",
      openMaps: "開啟 Google 地圖",
      viewOnMap: "在地圖上查看",
      readBlog: "閱讀部落格介紹",
      watchYoutube: "看 YouTube 影片",
      guestNotesTitle: "旅人小筆記",
      guestNoteWriteBtn: "💬 寫下小筆記",
      guestNotePrompt: "歡迎分享喜歡的餐點、推薦時段等給下一位旅人的小建議！",
      guestNoteApproval: "※經內容確認後將會公開顯示",
      guestNoteNicknameLabel: "暱稱（選填）",
      guestNoteNicknamePlaceholder: "未填寫將顯示為 Guest",
      guestNoteCommentLabel: "小筆記（必填）",
      guestNoteCommentPlaceholder: "例：早上 9 點來不用排隊，推薦必點餐點等",
      guestNoteSubmit: "送出小筆記",
      guestNoteSubmitting: "傳送中...",
      guestNoteSuccess: "感謝您的分享！經內容確認後將會公開顯示。",
      guestNoteClose: "關閉",
      guestNoteErrRequired: "請輸入小筆記內容。",
      guestNoteErrTooLong: "請控制在 300 字以內。",
      guestNoteErrFailed: "傳送失敗，請確認網路連線後再試一次。",
      guestNoteShowMore: (n) => `查看更多（還有 ${n} 則）`,
      guestNoteShowLess: "收合",
      emptyTitle: "找不到符合條件的地點",
      emptyDesc: "試試看更換搜尋關鍵字，或調整時段、類型、距離等篩選條件吧！",
      resetEmpty: "重設所有篩選",
      errorTitle: "無法載入地點資料",
      errorDesc: "請確認網路連線後再試一次。",
      retryLoad: "重新載入",
      footerLineBtn: "哈木家 官方 LINE ↗",
      footerNote: "台南旅宿 哈木家（Hamuya / はむ家）在地指南 v1.1",
      scrollToTop: "回到頂部",
      viewList: "列表",
      viewMap: "地圖",
      backToList: "← 返回列表",
      legendHome: "哈木家",
      legendPick: "哈木家精選",
      legendSpot: "推薦地點",
      mapPopupDetails: "查看詳情",
      mapPopupMaps: "在 Google 地圖開啟 ↗",
      mapHomeTitle: "台南民宿 哈木家",
      mapHomeDesc: "中西區忠義路二段158巷20弄39號",
      mapNoCoords: "目前篩選的地點尚未登錄經緯度座標，待補上座標後即可在此顯示圖釘。",
      mapPartialCoords: (shown, total) => `共 ${total} 個地點中已於地圖顯示 ${shown} 個（已登錄座標）`,
      mapUnavailable: "無法載入地圖，請確認網路連線或改用列表模式瀏覽。",
      mapLocateBtn: "顯示目前位置",
      mapYouAreHere: "目前位置",
      mapLocateError: "無法取得目前位置，請確認裝置的定位權限設定。",
      mapLocateUnsupported: "此瀏覽器不支援定位功能。",
      authTitle: "哈木家 住客專屬指南",
      authDesc: "此頁面為哈木家住客專屬指南。請掃描館內張貼的 QR Code 即可開啟使用。",
      authPromoExpiredTitle: "72小時體驗時間已結束。",
      authPromoExpiredDesc: "喜歡哈木家的台南在地指南嗎？\n這是專為入住哈木家的房客準備的在地指南。\n下次來台南玩的時候，歡迎也來哈木家住一晚喔！",
      authGuestExpiredTitle: "感謝您的入住！",
      authGuestExpiredDesc: "在台南的旅程還愉快嗎？\n住客專屬在地指南的使用期限已結束。\n期待下次再於台南與您相見！",
      authPromoSiteBtn: "哈木家官方網站 ↗",
      authPromoBookingBtn: "查看空房與房價 ↗",
      authValidity: "※ 掃描後即可直接使用 3 天（72 小時）",
    },
    en: {
      pageTitle: "Hamuya Tainan Guide",
      appTitle: "Hamuya Tainan Guide",
      appSubtitle: "Hamuya's Local Favorites",
      headerBooking: "Book ↗",
      filterTime: "Time",
      filterCategory: "Type",
      filterDistance: "Distance",
      all: "All",
      time: {
        morning: "Morning",
        lunch: "Lunch",
        dinner: "Dinner",
        late_night: "Late Night",
      },
      category: {
        local_food: "Food",
        cafe_sweets: "Cafe & Sweets",
        bar: "Drinks / Bar",
        sightseeing: "Walk & Sights",
      },
      distance: {
        walk_5: "Within a 5-min walk",
        walk_15: "6–15 min walk",
        bike_far: "Bike / A Little Farther",
      },
      walkMinutesLabel: (m) => `~${m} min walk from Hamuya`,
      filterPick: "Picks",
      hamuPickFilter: "⭐ Hamuya Picks",
      hamuPickBadge: "⭐ Hamuya Pick",
      hamusanOshiLabel: "Hamu-san's Pick",
      tags: {
        breakfast: "Breakfast",
        late_night: "Late Night",
        drinks: "Drinks",
        solo_ok: "Solo-Friendly",
        first_tainan: "Tainan Classic",
        jp_friendly: "Japanese-Friendly",
        vegetarian_ok: "Veg-Friendly",
        animal_cafe: "Animal Cafe",
        retro: "Retro / Old House",
        work_friendly: "Good for a Break / Work",
        reservation: "Reservation Recommended",
      },
      hoursNotice: "ⓘ Opening hours, closing days, and prices may change. Please check Google Maps for the latest info.",
      searchPlaceholder: "Search spot or food (e.g. beef soup)",
      searchClearLabel: "Clear search",
      resultsCount: (n) => (n === 1 ? "1 spot found" : `${n} spots found`),
      resetInline: "Clear filters",
      ownerNoteLabel: "Hamuya's Note",
      pointOrderLabel: "Show This to Order",
      pointExpand: "Fullscreen",
      pointModalBadge: "Show this screen to staff",
      pointModalClose: "Close",
      openMaps: "Open in Google Maps",
      viewOnMap: "View on Map",
      readBlog: "Read Blog Post",
      watchYoutube: "Watch on YouTube",
      guestNotesTitle: "Guest Notes",
      guestNoteWriteBtn: "💬 Leave a Note",
      guestNotePrompt: "Share your favorite dish, best time to visit, or tips for fellow travelers!",
      guestNoteApproval: "*Notes will appear after review.",
      guestNoteNicknameLabel: "Nickname (optional)",
      guestNoteNicknamePlaceholder: "Defaults to Guest if left blank",
      guestNoteCommentLabel: "Your Note (required)",
      guestNoteCommentPlaceholder: "e.g. Went around 9 AM with no line! Favorite dish or tip...",
      guestNoteSubmit: "Submit Note",
      guestNoteSubmitting: "Sending...",
      guestNoteSuccess: "Thank you! Your note will appear after review.",
      guestNoteClose: "Close",
      guestNoteErrRequired: "Please enter a note before submitting.",
      guestNoteErrTooLong: "Please keep your note within 300 characters.",
      guestNoteErrFailed: "Could not send your note. Please check your connection and try again.",
      guestNoteShowMore: (n) => `Show more (+${n})`,
      guestNoteShowLess: "Show less",
      emptyTitle: "No spots match your filters",
      emptyDesc: "Try another keyword or adjust your time, category, or distance filters.",
      resetEmpty: "Reset all filters",
      errorTitle: "Could not load spots",
      errorDesc: "Please check your connection and try again.",
      retryLoad: "Retry",
      footerLineBtn: "Hamuya Official LINE ↗",
      footerNote: "Hamuya Guesthouse (はむ家 / 哈木家) Tainan Local Guide v1.1",
      scrollToTop: "Back to top",
      viewList: "List",
      viewMap: "Map",
      backToList: "← Back to List",
      legendHome: "Hamuya",
      legendPick: "Hamuya Pick",
      legendSpot: "Spot",
      mapPopupDetails: "View Details",
      mapPopupMaps: "Open in Google Maps ↗",
      mapHomeTitle: "Hamuya Guesthouse",
      mapHomeDesc: "No. 39, Alley 20, Lane 158, Sec. 2, Zhongyi Rd.",
      mapNoCoords: "Coordinates (lat/lng) are not yet registered for the matching spots. Pins will appear here as coordinates are added.",
      mapPartialCoords: (shown, total) => `Showing ${shown} of ${total} matching spots on the map`,
      mapUnavailable: "Could not load the map. Please check your connection or switch to List view.",
      mapLocateBtn: "Show my location",
      mapYouAreHere: "You are here",
      mapLocateError: "Could not get your location. Please check your location settings.",
      mapLocateUnsupported: "Geolocation is not supported in this browser.",
      authTitle: "Hamuya Guests Only",
      authDesc: "This guide is exclusively for Hamuya Guesthouse guests. Please scan the QR code posted inside the guesthouse to unlock.",
      authPromoExpiredTitle: "Your 72-Hour Free Trial Has Ended.",
      authPromoExpiredDesc: "Hope you enjoyed Hamuya’s Tainan Local Guide!\nThis guide is exclusively for guests staying at Hamuya.\nNext time you visit Tainan, we’d love to welcome you at Hamuya!",
      authGuestExpiredTitle: "Thank You for Staying with Us!",
      authGuestExpiredDesc: "We hope you had a wonderful time in Tainan!\nYour guest access to the local guide has ended.\nWe look forward to welcoming you back to Tainan again!",
      authPromoSiteBtn: "Hamuya Official Website ↗",
      authPromoBookingBtn: "Check Availability & Rates ↗",
      authValidity: "Once scanned, access stays unlocked for 3 days (72 hours).",
    },
    ko: {
      pageTitle: "하무야 타이난 로컬 가이드",
      appTitle: "하무야 타이난 로컬 가이드",
      appSubtitle: "하무야의 진짜 단골 맛집·명소",
      headerBooking: "예약 ↗",
      filterTime: "시간대",
      filterCategory: "카테고리",
      filterDistance: "거리",
      all: "전체",
      time: {
        morning: "아침",
        lunch: "점심",
        dinner: "저녁",
        late_night: "심야",
      },
      category: {
        local_food: "맛집",
        cafe_sweets: "카페·디저트",
        bar: "술·바",
        sightseeing: "산책·관광",
      },
      distance: {
        walk_5: "도보 5분 이내",
        walk_15: "도보 6~15분",
        bike_far: "자전거 추천·조금 먼 곳",
      },
      walkMinutesLabel: (m) => `하무야에서 도보 약 ${m}분`,
      filterPick: "추천",
      hamuPickFilter: "⭐ 고민될 땐 여기",
      hamuPickBadge: "⭐ 하무야 추천",
      hamusanOshiLabel: "하무상 추천",
      tags: {
        breakfast: "아침 식사",
        late_night: "심야 영업",
        drinks: "주류 있음",
        solo_ok: "혼밥·혼술 OK",
        first_tainan: "타이난 명물",
        jp_friendly: "일본어 가능",
        vegetarian_ok: "채식 가능",
        animal_cafe: "동물 카페",
        retro: "레트로·고택",
        work_friendly: "휴식·작업 OK",
        reservation: "예약 권장",
      },
      hoursNotice: "ⓘ 영업시간, 휴무일 및 요금 등은 변경될 수 있습니다. 방문 전 Google 지도 등에서 최신 정보를 확인해 주세요.",
      searchPlaceholder: "가게명·메뉴 검색 (예: 우육탕, 또우화)",
      searchClearLabel: "검색어 지우기",
      resultsCount: (n) => `총 ${n}곳`,
      resetInline: "필터 초기화",
      ownerNoteLabel: "하무야 한마디",
      pointOrderLabel: "주문할 때 보여주세요",
      pointExpand: "크게 보기",
      pointModalBadge: "가게 직원에게 보여주세요",
      pointModalClose: "닫기",
      openMaps: "Google 지도에서 보기",
      viewOnMap: "지도에서 보기",
      readBlog: "블로그 글 보기",
      watchYoutube: "YouTube로 보기",
      guestNotesTitle: "게스트 한마디 메모",
      guestNoteWriteBtn: "💬 한마디 남기기",
      guestNotePrompt: "맛있었던 메뉴나 추천 시간대 등 다음 여행자를 위한 팁을 공유해 주세요!",
      guestNoteApproval: "※내용 확인 후 게시됩니다.",
      guestNoteNicknameLabel: "닉네임 (선택)",
      guestNoteNicknamePlaceholder: "미입력 시 Guest로 표시됩니다",
      guestNoteCommentLabel: "한마디 메모 (필수)",
      guestNoteCommentPlaceholder: "예: 오전 9시쯤 방문했더니 줄 없이 먹었어요! 추천 메뉴 등",
      guestNoteSubmit: "메모 보내기",
      guestNoteSubmitting: "전송 중...",
      guestNoteSuccess: "감사합니다! 내용 확인 후 게시됩니다.",
      guestNoteClose: "닫기",
      guestNoteErrRequired: "한마디 메모를 입력해 주세요.",
      guestNoteErrTooLong: "300자 이내로 입력해 주세요.",
      guestNoteErrFailed: "전송에 실패했습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.",
      guestNoteShowMore: (n) => `더 보기 (외 ${n}건)`,
      guestNoteShowLess: "접기",
      emptyTitle: "조건에 맞는 스팟을 찾지 못했어요",
      emptyDesc: "검색어나 시간대·장르·거리 필터를 변경해 보세요.",
      resetEmpty: "모든 필터 해제",
      errorTitle: "스팟 데이터를 불러오지 못했어요",
      errorDesc: "네트워크 연결을 확인한 뒤 다시 시도해 주세요.",
      retryLoad: "다시 불러오기",
      footerLineBtn: "하무야 공식 LINE ↗",
      footerNote: "타이난 게스트하우스 하무야(Hamuya / はむ家 / 哈木家) 로컬 가이드 v1.1",
      scrollToTop: "맨 위로",
      viewList: "목록",
      viewMap: "지도",
      backToList: "← 목록으로 돌아가기",
      legendHome: "하무야",
      legendPick: "하무야 추천",
      legendSpot: "스팟",
      mapPopupDetails: "자세히 보기",
      mapPopupMaps: "Google 지도에서 열기 ↗",
      mapHomeTitle: "타이난 게스트하우스 하무야",
      mapHomeDesc: "중서구 충이로 2단 158항 20농 39호",
      mapNoCoords: "현재 필터에 해당하는 스팟의 위치 좌표(위도·경도)가 아직 등록되지 않았습니다. 좌표가 추가되면 지도에 핀이 표시됩니다.",
      mapPartialCoords: (shown, total) => `총 ${total}곳 중 위치 정보가 등록된 ${shown}곳을 지도에 표시 중`,
      mapUnavailable: "지도를 불러올 수 없습니다. 네트워크 상태를 확인하거나 목록 보기를 이용해 주세요.",
      mapLocateBtn: "현재 위치 보기",
      mapYouAreHere: "현재 위치",
      mapLocateError: "현재 위치를 가져올 수 없습니다. 위치 정보 설정을 확인해 주세요.",
      mapLocateUnsupported: "이 브라우저에서는 위치 정보를 사용할 수 없습니다.",
      authTitle: "하무야 투숙객 전용 가이드",
      authDesc: "하무야 투숙객 전용 안내 페이지입니다. 숙소 내부에 게시된 QR 코드를 스캔하여 이용해 주세요.",
      authPromoExpiredTitle: "72시간 무료 체험 기간이 종료되었습니다.",
      authPromoExpiredDesc: "하무야의 타이난 로컬 가이드는 어떠셨나요?\n이 가이드는 하무야에 숙박하시는 게스트를 위한 안내입니다.\n타이난에 놀러 오실 때 꼭 하무야에도 머물러 주세요!",
      authGuestExpiredTitle: "숙박해 주셔서 감사합니다!",
      authGuestExpiredDesc: "타이난에서의 여행은 즐거우셨나요?\n투숙객 전용 로컬 가이드 이용 기간이 종료되었습니다.\n다음에 또 타이난에서 만나기를 기다리고 있겠습니다!",
      authPromoSiteBtn: "하무야 공식 웹사이트 ↗",
      authPromoBookingBtn: "빈방 및 요금 보기 ↗",
      authValidity: "※ QR 코드를 스캔하면 3일간(72시간) 바로 이용하실 수 있습니다.",
    },
  };

  const initialAuth = resolveInitialAuth();

  const state = {
    lang: detectInitialLang(),
    isAuthenticated: initialAuth.authenticated,
    authAt: initialAuth.authAt,
    authType: initialAuth.authType,
    stayUntil: initialAuth.stayUntil || null,
    promoSource: initialAuth.promoSource || getStoredPromoSource(),
    promoExpired: initialAuth.promoExpired,
    guestExpired: Boolean(initialAuth.guestExpired),
    spotsLoaded: false,
    spots: [],
    loadError: false,
    filters: {
      query: "",
      time: null,
      category: null,
      distance: null,
      pickOnly: false,
    },
    modalSpotId: null,
    noteModalSpotId: null,
    noteSubmitting: false,
    guestNotesBySpot: new Map(),
    expandedNotesSpotIds: new Set(),
    viewMode: "list",
  };

  let mapInstance = null;
  let spotMarkersLayer = null;
  let homeMarker = null;
  let userLocationMarker = null;
  let userAccuracyCircle = null;
  let isLocatingUser = false;
  let locateToastTimer = null;
  let highlightTimer = null;
  let spotMarkersById = new Map();
  let pendingMapFocusSpotId = null;
  let returnToSpotId = null;
  let returnToScrollY = null;

  const searchIndexCache = new WeakMap();
  const viewedSpotsInSession = loadViewedSpotsSet();

  // DOM References
  const dom = {
    appTitle: document.getElementById("app-title"),
    appSubtitle: document.getElementById("app-subtitle"),
    headerBookingBtn: document.getElementById("header-booking-btn"),
    scrollToTopBtn: document.getElementById("scroll-to-top-btn"),
    langButtons: Array.from(document.querySelectorAll(".lang-btn")),
    authGate: document.getElementById("auth-gate"),
    authTitle: document.getElementById("auth-title"),
    authDesc: document.getElementById("auth-desc"),
    authValidity: document.getElementById("auth-validity"),
    authPromoActions: document.getElementById("auth-promo-actions"),
    authSiteBtn: document.getElementById("auth-site-btn"),
    authBookingBtn: document.getElementById("auth-booking-btn"),
    appProtected: document.getElementById("app-protected"),
    searchInput: document.getElementById("search-input"),
    searchClear: document.getElementById("search-clear"),
    labelTime: document.getElementById("label-time"),
    labelCategory: document.getElementById("label-category"),
    labelDistance: document.getElementById("label-distance"),
    hamuPickRow: document.getElementById("hamu-pick-row"),
    labelPick: document.getElementById("label-pick"),
    hamusanOshiLabel: document.getElementById("hamusan-oshi-label"),
    filterTime: document.getElementById("filter-time"),
    filterCategory: document.getElementById("filter-category"),
    filterDistance: document.getElementById("filter-distance"),
    filterPick: document.getElementById("filter-pick"),
    resultsCount: document.getElementById("results-count"),
    resetInline: document.getElementById("reset-filters-inline"),
    viewSwitcher: document.querySelector(".view-switcher"),
    viewButtons: Array.from(document.querySelectorAll(".view-btn")),
    viewLabelList: document.getElementById("view-label-list"),
    viewLabelMap: document.getElementById("view-label-map"),
    mapSection: document.getElementById("map-section"),
    mapBackToListBtn: document.getElementById("map-back-to-list-btn"),
    mapLocateBtn: document.getElementById("map-locate-btn"),
    mapLocateToast: document.getElementById("map-locate-toast"),
    spotsMap: document.getElementById("spots-map"),
    legendHomeLabel: document.getElementById("legend-home-label"),
    legendPickLabel: document.getElementById("legend-pick-label"),
    legendSpotLabel: document.getElementById("legend-spot-label"),
    mapStatus: document.getElementById("map-status"),
    hoursNotice: document.getElementById("hours-notice"),
    spotsContainer: document.getElementById("spots-container"),
    emptyState: document.getElementById("empty-state"),
    emptyTitle: document.getElementById("empty-title"),
    emptyDesc: document.getElementById("empty-desc"),
    resetEmpty: document.getElementById("reset-filters-empty"),
    errorState: document.getElementById("error-state"),
    errorTitle: document.getElementById("error-title"),
    errorDesc: document.getElementById("error-desc"),
    retryLoadBtn: document.getElementById("retry-load-btn"),
    footerLineBtn: document.getElementById("footer-line-btn"),
    footerLineLabel: document.getElementById("footer-line-label"),
    footerNote: document.getElementById("footer-note"),
    pointModal: document.getElementById("point-modal"),
    pointModalBadge: document.getElementById("point-modal-badge"),
    pointModalShop: document.getElementById("point-modal-shop"),
    pointModalZh: document.getElementById("point-modal-zh"),
    pointModalSub: document.getElementById("point-modal-sub"),
    pointModalClose: document.getElementById("point-modal-close"),
    guestNoteModal: document.getElementById("guest-note-modal"),
    guestNoteModalBadge: document.getElementById("guest-note-modal-badge"),
    guestNoteModalTitle: document.getElementById("guest-note-modal-title"),
    guestNoteModalX: document.getElementById("guest-note-modal-x"),
    guestNoteForm: document.getElementById("guest-note-form"),
    guestNotePrompt: document.getElementById("guest-note-prompt"),
    guestNoteNicknameLabel: document.getElementById("guest-note-nickname-label"),
    guestNoteNickname: document.getElementById("guest-note-nickname"),
    guestNoteCommentLabel: document.getElementById("guest-note-comment-label"),
    guestNoteComment: document.getElementById("guest-note-comment"),
    guestNoteCounter: document.getElementById("guest-note-counter"),
    guestNoteWebsite: document.getElementById("guest-note-website"),
    guestNoteApproval: document.getElementById("guest-note-approval"),
    guestNoteError: document.getElementById("guest-note-error"),
    guestNoteSubmit: document.getElementById("guest-note-submit"),
    guestNoteSuccess: document.getElementById("guest-note-success"),
    guestNoteSuccessText: document.getElementById("guest-note-success-text"),
    guestNoteDoneClose: document.getElementById("guest-note-done-close"),
  };

  // Restricted mode applies to both promo trial users and checked-out guests in the 72h grace period
  function isPromoAccess() {
    return state.authType === "promo" || state.authType === "guest_grace";
  }

  function fnv1a32(str, seed) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    h ^= h >>> 16;
    h = Math.imul(h, 0x85EBCA6B) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xC2B2AE35) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }

  function decodeStayToken(token, now = Date.now()) {
    if (typeof token !== "string" || !/^[A-Za-z0-9_-]{12}$/.test(token)) return null;
    try {
      const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(b64);
      if (bin.length !== 9) return null;
      const bytes = new Uint8Array(9);
      for (let i = 0; i < 9; i += 1) bytes[i] = bin.charCodeAt(i);

      const masked =
        ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
      const stayUntilSec = (masked ^ STAY_TOKEN_XOR_MASK) >>> 0;

      const macA = fnv1a32(`${STAY_TOKEN_SALT}:${stayUntilSec}:a`, 0x811C9DC5);
      const macB = fnv1a32(`${stayUntilSec}:${STAY_TOKEN_SALT}:b`, 0x9E3779B1);
      const expected = [
        (macA >>> 24) & 0xFF,
        (macA >>> 16) & 0xFF,
        (macA >>> 8) & 0xFF,
        macA & 0xFF,
        (macB >>> 24) & 0xFF,
      ];
      let diff = 0;
      for (let j = 0; j < 5; j += 1) {
        diff |= bytes[4 + j] ^ expected[j];
      }
      if (diff !== 0) return null;

      const nowSec = Math.floor(now / 1000);
      if (stayUntilSec < 1700000000 || stayUntilSec > nowSec + 100 * 86400) {
        return null;
      }
      return stayUntilSec * 1000 + 999;
    } catch {
      return null;
    }
  }

  function getStoredStayUntil() {
    try {
      const raw = localStorage.getItem(STORAGE_STAY_UNTIL_KEY);
      if (!raw) return null;
      const val = Number.parseInt(raw, 10);
      return Number.isFinite(val) && val > 1700000000000 ? val : null;
    } catch {
      return null;
    }
  }

  function saveStaySession(stayUntilMs, now = Date.now()) {
    try {
      localStorage.setItem(STORAGE_STAY_UNTIL_KEY, String(stayUntilMs));
      localStorage.setItem(STORAGE_AUTH_KEY, String(now));
      localStorage.setItem(STORAGE_AUTH_TYPE_KEY, "guest_stay");
    } catch {
      // Ignore storage errors in private mode; session stays active in memory
    }
  }

  function clearStoredStayUntil() {
    try {
      localStorage.removeItem(STORAGE_STAY_UNTIL_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function evaluateStaySession(stayUntilMs, now = Date.now()) {
    if (now <= stayUntilMs) {
      return {
        stage: "stay",
        authenticated: true,
        authType: "guest",
        stayUntil: stayUntilMs,
        promoExpired: false,
        guestExpired: false,
      };
    }
    if (now <= stayUntilMs + STAY_GRACE_TTL_MS) {
      return {
        stage: "grace",
        authenticated: true,
        authType: "guest_grace",
        stayUntil: stayUntilMs,
        promoExpired: false,
        guestExpired: false,
      };
    }
    return {
      stage: "expired",
      authenticated: false,
      authType: null,
      stayUntil: stayUntilMs,
      promoExpired: false,
      guestExpired: true,
    };
  }

  function isValidAuthTimestamp(authAt, now = Date.now()) {
    return Number.isFinite(authAt) && authAt <= now + 60000 && now - authAt < AUTH_TTL_MS;
  }

  function hasPromoUsed() {
    try {
      return localStorage.getItem(STORAGE_PROMO_USED_KEY) === "true";
    } catch {
      return false;
    }
  }

  function getStoredAuthType() {
    try {
      const val = localStorage.getItem(STORAGE_AUTH_TYPE_KEY);
      return val === "promo" ? "promo" : "guest";
    } catch {
      return "guest";
    }
  }

  function getValidStoredAuthAt(now = Date.now()) {
    try {
      const raw = localStorage.getItem(STORAGE_AUTH_KEY);
      if (!raw) return null;
      const authAt = Number.parseInt(raw, 10);
      if (!isValidAuthTimestamp(authAt, now)) {
        localStorage.removeItem(STORAGE_AUTH_KEY);
        localStorage.removeItem(STORAGE_AUTH_TYPE_KEY);
        return null;
      }
      return authAt;
    } catch {
      return null;
    }
  }

  function sanitizePromoSource(raw) {
    if (typeof raw !== "string") return "";
    return raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 40);
  }

  function detectPromoSource(params) {
    const explicit = sanitizePromoSource(
      (params && (params.get("src") || params.get("utm_source"))) || ""
    );
    if (explicit) return explicit;
    try {
      const ref = document.referrer || "";
      if (ref) {
        const host = new URL(ref).hostname.toLowerCase();
        if (host.includes("instagram.com")) return "instagram";
        if (host.includes("threads.net") || host.includes("threads.com")) return "threads";
        if (host.includes("hamuguesthouse.com")) return "blog";
        if (host.includes("line.me")) return "line";
        if (host.includes("x.com") || host.includes("twitter.com") || host === "t.co") return "x";
        if (host.includes("facebook.com") || host.includes("fb.com")) return "facebook";
      }
    } catch {
      // Ignore referrer parse errors
    }
    return "qr_direct";
  }

  function getStoredPromoSource() {
    try {
      const saved = sanitizePromoSource(localStorage.getItem(STORAGE_PROMO_SOURCE_KEY) || "");
      return saved || null;
    } catch {
      return null;
    }
  }

  function savePromoSource(source) {
    const clean = sanitizePromoSource(source) || "qr_direct";
    try {
      localStorage.setItem(STORAGE_PROMO_SOURCE_KEY, clean);
    } catch {
      // Ignore storage errors
    }
    return clean;
  }

  function saveAuthSession(authType, now = Date.now(), promoSource = null) {
    try {
      localStorage.setItem(STORAGE_AUTH_KEY, String(now));
      localStorage.setItem(STORAGE_AUTH_TYPE_KEY, authType);
      if (authType === "promo") {
        localStorage.setItem(STORAGE_PROMO_USED_KEY, "true");
        if (promoSource) {
          savePromoSource(promoSource);
        }
      }
    } catch {
      // Ignore storage errors in private mode; session stays active in memory
    }
  }

  function stripAuthParamsFromUrl() {
    try {
      const url = new URL(window.location.href);
      let changed = false;
      for (const key of [STAY_TOKEN_PARAM_KEY, GUEST_PARAM_KEY, PROMO_PARAM_KEY, "src", "utm_source"]) {
        if (url.searchParams.has(key)) {
          url.searchParams.delete(key);
          changed = true;
        }
      }
      if (!changed) return;
      const cleanUrl = url.pathname + (url.search ? url.search : "") + (url.hash || "");
      window.history.replaceState(null, "", cleanUrl);
    } catch {
      // Ignore history API errors in restricted environments
    }
  }

  function resolveInitialAuth(now = Date.now()) {
    try {
      const params = new URLSearchParams(window.location.search);
      // 1. Dynamic stay-length QR (?g=<signed_token>) unlocks / overwrites with 3-stage control
      if (params.has(STAY_TOKEN_PARAM_KEY)) {
        const stayUntilMs = decodeStayToken(params.get(STAY_TOKEN_PARAM_KEY), now);
        stripAuthParamsFromUrl();
        if (stayUntilMs !== null) {
          saveStaySession(stayUntilMs, now);
          const evaluated = evaluateStaySession(stayUntilMs, now);
          return {
            authenticated: evaluated.authenticated,
            authAt: evaluated.authenticated ? now : null,
            authType: evaluated.authType,
            stayUntil: stayUntilMs,
            promoSource: null,
            promoExpired: false,
            guestExpired: evaluated.guestExpired,
            justStartedGuest: evaluated.authenticated,
            justStartedPromo: false,
          };
        }
      }
      // 2. Legacy in-house fixed QR (?guest=hamuya) always unlocks / overwrites
      if (params.get(GUEST_PARAM_KEY) === GUEST_PARAM_VALUE) {
        clearStoredStayUntil();
        saveAuthSession("guest", now);
        stripAuthParamsFromUrl();
        return {
          authenticated: true,
          authAt: now,
          authType: "guest",
          stayUntil: null,
          promoSource: null,
          promoExpired: false,
          guestExpired: false,
          justStartedGuest: true,
          justStartedPromo: false,
        };
      }
      // 3. Promo link (?promo=tainan2026) unlocks once per device for 72h
      if (params.get(PROMO_PARAM_KEY) === PROMO_PARAM_VALUE) {
        const detectedSource = detectPromoSource(params);
        stripAuthParamsFromUrl();
        const existingStayUntil = getStoredStayUntil();
        if (existingStayUntil !== null) {
          const stayEval = evaluateStaySession(existingStayUntil, now);
          if (stayEval.authenticated) {
            return {
              authenticated: true,
              authAt: now,
              authType: stayEval.authType,
              stayUntil: existingStayUntil,
              promoSource: null,
              promoExpired: false,
              guestExpired: false,
            };
          }
        }
        if (!hasPromoUsed()) {
          clearStoredStayUntil();
          saveAuthSession("promo", now, detectedSource);
          return {
            authenticated: true,
            authAt: now,
            authType: "promo",
            stayUntil: null,
            promoSource: detectedSource,
            promoExpired: false,
            guestExpired: false,
            justStartedGuest: false,
            justStartedPromo: true,
          };
        }
        // Promo already used: allow only if an existing valid session is still active (no extension)
        const existingAt = getValidStoredAuthAt(now);
        const storedSource = getStoredPromoSource() || detectedSource;
        if (existingAt !== null) {
          return {
            authenticated: true,
            authAt: existingAt,
            authType: getStoredAuthType(),
            stayUntil: null,
            promoSource: storedSource,
            promoExpired: false,
            guestExpired: false,
          };
        }
        return {
          authenticated: false,
          authAt: null,
          authType: null,
          stayUntil: null,
          promoSource: storedSource,
          promoExpired: true,
          guestExpired: false,
        };
      }
    } catch {
      // Fall through to stored session check
    }
    const storedStayUntil = getStoredStayUntil();
    if (storedStayUntil !== null) {
      const stayEval = evaluateStaySession(storedStayUntil, now);
      return {
        authenticated: stayEval.authenticated,
        authAt: stayEval.authenticated ? now : null,
        authType: stayEval.authType,
        stayUntil: storedStayUntil,
        promoSource: null,
        promoExpired: false,
        guestExpired: stayEval.guestExpired,
      };
    }
    const storedAt = getValidStoredAuthAt(now);
    const storedSource = getStoredPromoSource();
    if (storedAt !== null) {
      const storedType = getStoredAuthType();
      return {
        authenticated: true,
        authAt: storedAt,
        authType: storedType,
        stayUntil: null,
        promoSource: storedType === "promo" ? (storedSource || "qr_direct") : null,
        promoExpired: false,
        guestExpired: false,
      };
    }
    return {
      authenticated: false,
      authAt: null,
      authType: null,
      stayUntil: null,
      promoSource: storedSource,
      promoExpired: hasPromoUsed(),
      guestExpired: false,
    };
  }

  function checkAuthExpiration() {
    if (!state.isAuthenticated) return;
    const now = Date.now();

    // 3-stage stay session check (?g=<token>)
    const activeStayUntil = state.stayUntil !== null ? state.stayUntil : getStoredStayUntil();
    if (activeStayUntil !== null) {
      const evaluated = evaluateStaySession(activeStayUntil, now);
      if (!evaluated.authenticated) {
        state.isAuthenticated = false;
        state.authAt = null;
        state.authType = null;
        state.guestExpired = true;
        state.promoExpired = false;
        if (state.modalSpotId && !dom.pointModal.hidden) {
          closePointModal();
        }
        if (state.noteModalSpotId && dom.guestNoteModal && !dom.guestNoteModal.hidden) {
          closeGuestNoteModal();
        }
        render();
        return;
      }
      if (state.authType !== evaluated.authType) {
        state.authType = evaluated.authType;
        if (evaluated.authType === "guest_grace") {
          state.viewMode = "list";
          if (state.noteModalSpotId && dom.guestNoteModal && !dom.guestNoteModal.hidden) {
            closeGuestNoteModal();
          }
        }
        render();
      }
      return;
    }

    // Legacy fixed-QR / promo 72h TTL check
    const storedAt = getValidStoredAuthAt(now);
    const activeAt = storedAt !== null ? storedAt : state.authAt;
    if (!isValidAuthTimestamp(activeAt, now)) {
      const wasPromo = state.authType === "promo";
      state.isAuthenticated = false;
      state.authAt = null;
      state.authType = null;
      state.promoExpired = wasPromo || hasPromoUsed();
      state.guestExpired = false;
      if (state.modalSpotId && !dom.pointModal.hidden) {
        closePointModal();
      }
      if (state.noteModalSpotId && dom.guestNoteModal && !dom.guestNoteModal.hidden) {
        closeGuestNoteModal();
      }
      render();
    }
  }

  function detectInitialLang() {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      if (saved && SUPPORTED_LANGS.includes(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access errors in private mode
    }
    const browserLang = (navigator.language || "").toLowerCase();
    if (browserLang.startsWith("zh")) return "zh-TW";
    if (browserLang.startsWith("ko")) return "ko";
    if (browserLang.startsWith("en")) return "en";
    return "ja";
  }

  function loadViewedSpotsSet() {
    try {
      const raw = sessionStorage.getItem(SESSION_SPOT_VIEWED_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
      return new Set();
    }
  }

  function saveViewedSpotsSet() {
    try {
      sessionStorage.setItem(SESSION_SPOT_VIEWED_KEY, JSON.stringify([...viewedSpotsInSession]));
    } catch {
      // Ignore storage errors
    }
  }

  function trackEvent(eventName, params = {}) {
    try {
      if (typeof window.gtag !== "function") return;
      const payload = { ...params };
      const shouldAttachPromoSource =
        PROMO_SOURCE_EVENTS.has(eventName) &&
        (state.authType === "promo" || state.promoExpired) &&
        payload.promo_source === undefined;
      if (shouldAttachPromoSource) {
        payload.promo_source = state.promoSource || getStoredPromoSource() || "qr_direct";
      }
      window.gtag("event", eventName, payload);
    } catch {
      // Ignore analytics errors
    }
  }

  function trackSpotView(spot) {
    if (!spot || !spot.id) return;
    if (viewedSpotsInSession.has(spot.id)) return;
    viewedSpotsInSession.add(spot.id);
    saveViewedSpotsSet();
    const categoryVal = Array.isArray(spot.category)
      ? spot.category.join(",")
      : (spot.category || "");
    trackEvent("spot_view", {
      spot_id: spot.id,
      spot_name: (spot.name && spot.name.ja) || "",
      category: categoryVal,
      auth_type: state.authType || "none",
      lang: state.lang,
    });
  }

  function trackSpotAction(spot, actionType) {
    if (!spot) return;
    trackSpotView(spot);
    trackEvent("spot_action", {
      spot_id: spot.id || "",
      spot_name: (spot.name && spot.name.ja) || "",
      action_type: actionType,
      auth_type: state.authType || "none",
      lang: state.lang,
    });
  }

  function trackInitialAuthEvent(authResult) {
    if (authResult.justStartedPromo) {
      let alreadySent = false;
      try {
        alreadySent = localStorage.getItem(STORAGE_PROMO_TRACKED_KEY) === "true";
      } catch {
        alreadySent = false;
      }
      if (!alreadySent) {
        trackEvent("promo_start", {
          promo_code: PROMO_PARAM_VALUE,
          promo_source: state.promoSource || getStoredPromoSource() || "qr_direct",
          lang: state.lang,
        });
        try {
          localStorage.setItem(STORAGE_PROMO_TRACKED_KEY, "true");
        } catch {
          // Ignore storage errors
        }
      }
    } else if (authResult.justStartedGuest) {
      let alreadySent = false;
      try {
        alreadySent = sessionStorage.getItem(SESSION_GUEST_TRACKED_KEY) === "true";
      } catch {
        alreadySent = false;
      }
      if (!alreadySent) {
        trackEvent("guest_start", {
          lang: state.lang,
        });
        try {
          sessionStorage.setItem(SESSION_GUEST_TRACKED_KEY, "true");
        } catch {
          // Ignore storage errors
        }
      }
    }
  }

  function isSafeExternalUrl(url) {
    if (typeof url !== "string") return false;
    const trimmed = url.trim();
    return trimmed.startsWith("https://") || trimmed.startsWith("http://");
  }

  function getLocalizedField(fieldObj, lang) {
    if (!fieldObj || typeof fieldObj !== "object") return "";
    const key = DATA_LANG_KEY[lang] || "ja";
    return (fieldObj[key] || fieldObj.ja || fieldObj.zh || fieldObj.en || "").trim();
  }

  function normalizeSearchText(str) {
    if (typeof str !== "string") return "";
    return str.normalize("NFKC").toLowerCase();
  }

  function getSpotSearchHaystack(spot) {
    if (searchIndexCache.has(spot)) {
      return searchIndexCache.get(spot);
    }
    const parts = [];
    for (const field of ["name", "owner_note", "point_and_order"]) {
      const obj = spot[field];
      if (obj && typeof obj === "object") {
        Object.values(obj).forEach((val) => {
          if (typeof val === "string" && val.trim()) parts.push(val);
        });
      }
    }
    if (Array.isArray(spot.tags)) {
      spot.tags.forEach((tagId) => {
        if (typeof tagId !== "string") return;
        parts.push(tagId);
        SUPPORTED_LANGS.forEach((lang) => {
          const label = I18N[lang] && I18N[lang].tags ? I18N[lang].tags[tagId] : "";
          if (label) parts.push(label);
        });
      });
    }
    const haystack = normalizeSearchText(parts.join(" "));
    searchIndexCache.set(spot, haystack);
    return haystack;
  }

  function hasActiveFilters() {
    return Boolean(
      state.filters.query.trim() ||
      state.filters.time ||
      state.filters.category ||
      state.filters.distance ||
      state.filters.pickOnly
    );
  }

  function getSpotCategories(spot) {
    if (Array.isArray(spot.category)) {
      return spot.category.filter((c) => typeof c === "string" && c.trim() !== "");
    }
    if (typeof spot.category === "string" && spot.category.trim() !== "") {
      return [spot.category.trim()];
    }
    return [];
  }

  function getFilteredSpots() {
    const queryTokens = normalizeSearchText(state.filters.query)
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    return state.spots.filter((spot) => {
      if (spot.is_active === false) return false;
      if (state.filters.pickOnly && spot.hamu_pick !== true) {
        return false;
      }
      if (state.filters.time) {
        const slots = Array.isArray(spot.time_slots) ? spot.time_slots : [];
        if (!slots.includes(state.filters.time)) return false;
      }
      if (state.filters.category && !getSpotCategories(spot).includes(state.filters.category)) {
        return false;
      }
      if (state.filters.distance && spot.distance !== state.filters.distance) {
        return false;
      }
      if (queryTokens.length > 0) {
        const haystack = getSpotSearchHaystack(spot);
        if (!queryTokens.every((token) => haystack.includes(token))) {
          return false;
        }
      }
      return true;
    });
  }

  function createChip(label, isActive, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = isActive ? "chip is-active" : "chip";
    btn.textContent = label;
    btn.setAttribute("aria-pressed", String(isActive));
    btn.addEventListener("click", onClick);
    return btn;
  }

  function renderFilterGroup(container, options, currentVal, labelsMap, onSelect) {
    const t = I18N[state.lang];
    container.innerHTML = "";
    container.appendChild(
      createChip(t.all, currentVal === null, () => onSelect(null))
    );
    options.forEach((opt) => {
      const isSelected = currentVal === opt;
      container.appendChild(
        createChip(labelsMap[opt] || opt, isSelected, () => {
          onSelect(isSelected ? null : opt);
        })
      );
    });
  }

  function createSvgIcon(pathD) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.1");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("btn-icon");

    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", pathD);
    svg.appendChild(path);
    return svg;
  }

  function createYoutubeIcon() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("btn-icon", "btn-icon-youtube");

    const bg = document.createElementNS(ns, "path");
    bg.setAttribute(
      "d",
      "M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"
    );
    bg.setAttribute("fill", "#E52D27");
    svg.appendChild(bg);

    const play = document.createElementNS(ns, "polygon");
    play.setAttribute("points", "9.75,15.02 15.5,12 9.75,8.98");
    play.setAttribute("fill", "#FFFFFF");
    svg.appendChild(play);

    return svg;
  }

  function renderSpotCard(spot) {
    const t = I18N[state.lang];
    const dataKey = DATA_LANG_KEY[state.lang];

    const card = document.createElement("article");
    card.className = "spot-card";
    if (spot.id) {
      card.dataset.spotId = spot.id;
    }

    // Meta badges: hamu_pick, distance / walk_minutes, category, time slots
    const meta = document.createElement("div");
    meta.className = "spot-meta";

    if (spot.hamu_pick === true) {
      const pickBadge = document.createElement("span");
      pickBadge.className = "badge badge-pick";
      pickBadge.textContent = t.hamuPickBadge;
      meta.appendChild(pickBadge);
    }

    if (Number.isInteger(spot.walk_minutes) && spot.walk_minutes > 0) {
      const distBadge = document.createElement("span");
      distBadge.className = "badge badge-distance";
      distBadge.textContent = `🚶 ${t.walkMinutesLabel(spot.walk_minutes)}`;
      meta.appendChild(distBadge);
    } else if (spot.distance && t.distance[spot.distance]) {
      const distBadge = document.createElement("span");
      distBadge.className = "badge badge-distance";
      const iconPrefix = spot.distance === "bike_far" ? "🚲 " : "🚶 ";
      distBadge.textContent = `${iconPrefix}${t.distance[spot.distance]}`;
      meta.appendChild(distBadge);
    }

    getSpotCategories(spot).forEach((cat) => {
      if (!t.category[cat]) return;
      const catBadge = document.createElement("span");
      catBadge.className = "badge badge-category";
      catBadge.textContent = t.category[cat];
      meta.appendChild(catBadge);
    });

    if (Array.isArray(spot.time_slots)) {
      spot.time_slots.forEach((slot) => {
        if (!t.time[slot]) return;
        const timeBadge = document.createElement("span");
        timeBadge.className = "badge badge-time";
        timeBadge.textContent = t.time[slot];
        meta.appendChild(timeBadge);
      });
    }

    const spotNotes = !isPromoAccess() ? (state.guestNotesBySpot.get(spot.id) || []) : [];
    if (!isPromoAccess() && spotNotes.length > 0) {
      const notesBadge = document.createElement("span");
      notesBadge.className = "badge badge-notes";
      notesBadge.textContent = `💬 ${spotNotes.length}`;
      meta.appendChild(notesBadge);
    }
    card.appendChild(meta);

    // Language-independent internal tags rendered in current language
    if (Array.isArray(spot.tags) && spot.tags.length > 0) {
      const validTags = spot.tags.filter((tagId) => t.tags && t.tags[tagId]);
      if (validTags.length > 0) {
        const tagRow = document.createElement("div");
        tagRow.className = "spot-tags";
        validTags.forEach((tagId) => {
          const pill = document.createElement("span");
          pill.className = "tag-pill";
          pill.textContent = `#${t.tags[tagId]}`;
          tagRow.appendChild(pill);
        });
        card.appendChild(tagRow);
      }
    }

    // Spot Name (local zh + selected language)
    const heading = document.createElement("div");
    heading.className = "spot-heading";

    const localName = (spot.name && spot.name.zh ? spot.name.zh : "").trim();
    const translatedName = getLocalizedField(spot.name, state.lang);

    const h2 = document.createElement("h2");
    h2.className = "spot-name-local";
    h2.setAttribute("lang", "zh-Hant");
    h2.textContent = localName || translatedName;
    heading.appendChild(h2);

    if (translatedName && translatedName !== localName) {
      const subName = document.createElement("p");
      subName.className = "spot-name-translated";
      subName.textContent = translatedName;
      heading.appendChild(subName);
    }
    card.appendChild(heading);

    // Spot Photo (optional, lazy-loaded WebP)
    const imagePath = typeof spot.image === "string" ? spot.image.trim() : "";
    if (/^images\/spots\/[a-z0-9._-]+\.(?:webp|jpg|jpeg|png)$/i.test(imagePath)) {
      const photoWrap = document.createElement("div");
      photoWrap.className = "spot-photo-wrap";

      const photoImg = document.createElement("img");
      photoImg.className = "spot-photo";
      photoImg.src = `./${imagePath}`;
      photoImg.alt = translatedName || localName;
      photoImg.loading = "lazy";
      photoImg.decoding = "async";
      photoImg.addEventListener("error", () => {
        photoWrap.style.display = "none";
      });

      photoWrap.appendChild(photoImg);
      card.appendChild(photoWrap);
    }

    // Hamuya's Note
    const noteText = getLocalizedField(spot.owner_note, state.lang);
    if (noteText) {
      const noteBox = document.createElement("div");
      noteBox.className = "owner-note";

      const noteLabel = document.createElement("div");
      noteLabel.className = "owner-note-label";
      noteLabel.textContent = `🏠 ${t.ownerNoteLabel}`;
      noteBox.appendChild(noteLabel);

      const noteP = document.createElement("p");
      noteP.className = "owner-note-text";
      noteP.textContent = noteText;
      noteBox.appendChild(noteP);

      card.appendChild(noteBox);
    }

    // Point & Order Card (for non-zh-TW languages only; zh-TW users do not need point-and-order)
    const zhPhrase = (spot.point_and_order && spot.point_and_order.zh ? spot.point_and_order.zh : "").trim();
    const translatedPhrase = (spot.point_and_order && spot.point_and_order[dataKey] ? spot.point_and_order[dataKey] : "").trim();

    if (state.lang !== "zh-TW" && zhPhrase) {
      const pointBox = document.createElement("div");
      pointBox.className = "point-order-box";

      const pointHead = document.createElement("div");
      pointHead.className = "point-order-head";

      const pointLabel = document.createElement("span");
      pointLabel.className = "point-order-label";
      pointLabel.textContent = `☝️ ${t.pointOrderLabel}`;
      pointHead.appendChild(pointLabel);

      const expandBtn = document.createElement("button");
      expandBtn.type = "button";
      expandBtn.className = "point-expand-btn";
      expandBtn.textContent = `⛶ ${t.pointExpand}`;
      expandBtn.addEventListener("click", () => {
        trackSpotAction(spot, "point_card");
        openPointModal(spot);
      });
      pointHead.appendChild(expandBtn);

      pointBox.appendChild(pointHead);

      const zhP = document.createElement("p");
      zhP.className = "point-order-zh";
      zhP.setAttribute("lang", "zh-Hant");
      zhP.textContent = zhPhrase;
      pointBox.appendChild(zhP);

      if (state.lang !== "zh-TW" && translatedPhrase && translatedPhrase !== zhPhrase) {
        const transP = document.createElement("p");
        transP.className = "point-order-translation";
        transP.textContent = translatedPhrase;
        pointBox.appendChild(transP);
      }

      card.appendChild(pointBox);
    }

    // Action Buttons
    const actions = document.createElement("div");
    actions.className = "spot-actions";

    if (isSafeExternalUrl(spot.google_maps_url)) {
      const mapsLink = document.createElement("a");
      mapsLink.className = "btn btn-primary";
      mapsLink.href = spot.google_maps_url.trim();
      mapsLink.target = "_blank";
      mapsLink.rel = "noopener noreferrer";
      mapsLink.addEventListener("click", () => trackSpotAction(spot, "map"));
      mapsLink.appendChild(
        createSvgIcon("M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z")
      );
      const mapsText = document.createElement("span");
      mapsText.textContent = t.openMaps;
      mapsLink.appendChild(mapsText);
      actions.appendChild(mapsLink);
    }

    const youtubeUrl = typeof spot.youtube_url === "string"
      ? spot.youtube_url.trim()
      : "";

    const blogUrl = spot.blog_url && typeof spot.blog_url[dataKey] === "string"
      ? spot.blog_url[dataKey].trim()
      : "";

    const subActions = document.createElement("div");
    subActions.className = "spot-actions-sub";

    if (!isPromoAccess() && hasValidCoords(spot)) {
      const viewOnMapBtn = document.createElement("button");
      viewOnMapBtn.type = "button";
      viewOnMapBtn.className = "btn btn-map";
      viewOnMapBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        focusSpotOnMap(spot);
      });
      const pinIcon = document.createElement("span");
      pinIcon.className = "btn-emoji";
      pinIcon.setAttribute("aria-hidden", "true");
      pinIcon.textContent = "📍";
      const mapBtnText = document.createElement("span");
      mapBtnText.textContent = t.viewOnMap;
      viewOnMapBtn.appendChild(pinIcon);
      viewOnMapBtn.appendChild(mapBtnText);
      subActions.appendChild(viewOnMapBtn);
    }

    if (isSafeExternalUrl(youtubeUrl)) {
      const youtubeLink = document.createElement("a");
      youtubeLink.className = "btn btn-youtube";
      youtubeLink.href = youtubeUrl;
      youtubeLink.target = "_blank";
      youtubeLink.rel = "noopener noreferrer";
      youtubeLink.addEventListener("click", () => trackSpotAction(spot, "youtube"));
      youtubeLink.appendChild(createYoutubeIcon());
      const youtubeText = document.createElement("span");
      youtubeText.textContent = t.watchYoutube;
      youtubeLink.appendChild(youtubeText);
      subActions.appendChild(youtubeLink);
    } else if (isSafeExternalUrl(blogUrl)) {
      const blogLink = document.createElement("a");
      blogLink.className = "btn btn-secondary";
      blogLink.href = blogUrl;
      blogLink.target = "_blank";
      blogLink.rel = "noopener noreferrer";
      blogLink.addEventListener("click", () => trackSpotAction(spot, "blog"));
      blogLink.appendChild(
        createSvgIcon("M4 19.5A2.5 2.5 0 0 1 6.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z")
      );
      const blogText = document.createElement("span");
      blogText.textContent = t.readBlog;
      blogLink.appendChild(blogText);
      subActions.appendChild(blogLink);
    }

    if (subActions.childNodes.length > 0) {
      actions.appendChild(subActions);
    }

    if (actions.childNodes.length > 0) {
      card.appendChild(actions);
    }

    // Guest Notes (approved community tips, no star ratings; staying guests only)
    if (!isPromoAccess()) {
      card.appendChild(renderGuestNotesSection(spot, spotNotes));
    }

    return card;
  }

  function formatGuestNoteDate(raw) {
    if (!raw) return "";
    const str = String(raw).trim();
    if (!str) return "";
    if (/^\d{4}[./-]\d{1,2}[./-]\d{1,2}$/.test(str)) {
      return str.replace(/[-/]/g, ".");
    }
    const parsed = new Date(str);
    if (Number.isNaN(parsed.getTime())) return str.slice(0, 16);
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}.${m}.${d}`;
  }

  function renderGuestNotesSection(spot, notes) {
    const t = I18N[state.lang];
    const box = document.createElement("div");
    box.className = "guest-notes-box";

    const createWriteBtn = () => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "guest-note-write-btn";
      btn.textContent = t.guestNoteWriteBtn;
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        openGuestNoteModal(spot);
      });
      return btn;
    };

    if (!notes || notes.length === 0) {
      const emptyRow = document.createElement("div");
      emptyRow.className = "guest-notes-empty-row";
      emptyRow.appendChild(createWriteBtn());
      box.appendChild(emptyRow);
      return box;
    }

    const head = document.createElement("div");
    head.className = "guest-notes-head";

    const titleEl = document.createElement("div");
    titleEl.className = "guest-notes-title";
    titleEl.textContent = `📝 ${t.guestNotesTitle}`;
    const countPill = document.createElement("span");
    countPill.className = "guest-notes-count";
    countPill.textContent = String(notes.length);
    titleEl.appendChild(countPill);

    head.appendChild(titleEl);
    head.appendChild(createWriteBtn());
    box.appendChild(head);

    const INITIAL_VISIBLE = 3;
    const isExpanded = state.expandedNotesSpotIds.has(spot.id);
    const visibleNotes =
      notes.length > INITIAL_VISIBLE && !isExpanded
        ? notes.slice(0, INITIAL_VISIBLE)
        : notes;

    const listEl = document.createElement("div");
    listEl.className = "guest-notes-list";

    visibleNotes.forEach((note) => {
      const item = document.createElement("div");
      item.className = "guest-note-item";

      const metaRow = document.createElement("div");
      metaRow.className = "guest-note-meta";

      const authorEl = document.createElement("span");
      authorEl.className = "guest-note-author";
      authorEl.textContent = note.nickname || "Guest";
      metaRow.appendChild(authorEl);

      if (note.date) {
        const dateEl = document.createElement("span");
        dateEl.className = "guest-note-date";
        dateEl.textContent = note.date;
        metaRow.appendChild(dateEl);
      }

      const commentEl = document.createElement("p");
      commentEl.className = "guest-note-comment";
      commentEl.textContent = note.comment;

      item.appendChild(metaRow);
      item.appendChild(commentEl);
      listEl.appendChild(item);
    });

    box.appendChild(listEl);

    if (notes.length > INITIAL_VISIBLE) {
      const moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "guest-notes-more-btn";
      moreBtn.textContent = isExpanded
        ? t.guestNoteShowLess
        : t.guestNoteShowMore(notes.length - INITIAL_VISIBLE);
      moreBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (state.expandedNotesSpotIds.has(spot.id)) {
          state.expandedNotesSpotIds.delete(spot.id);
        } else {
          state.expandedNotesSpotIds.add(spot.id);
        }
        render();
      });
      box.appendChild(moreBtn);
    }

    return box;
  }

  function updateGuestNoteCounter() {
    if (!dom.guestNoteComment || !dom.guestNoteCounter) return;
    const len = dom.guestNoteComment.value.length;
    dom.guestNoteCounter.textContent = `${len} / 300`;
    dom.guestNoteCounter.classList.toggle("is-limit", len >= 280);
  }

  function renderGuestNoteModalTexts(spot) {
    if (!dom.guestNoteModal || !spot) return;
    const t = I18N[state.lang];
    const localName = (spot.name && spot.name.zh ? spot.name.zh : "").trim();
    const translatedName = getLocalizedField(spot.name, state.lang);
    const displayShop =
      translatedName && localName && translatedName !== localName
        ? `${translatedName} / ${localName}`
        : translatedName || localName;

    dom.guestNoteModalBadge.textContent = `📝 ${t.guestNotesTitle}`;
    dom.guestNoteModalTitle.textContent = displayShop;
    dom.guestNoteModalX.setAttribute("aria-label", t.guestNoteClose);
    dom.guestNotePrompt.textContent = t.guestNotePrompt;
    dom.guestNoteNicknameLabel.textContent = t.guestNoteNicknameLabel;
    dom.guestNoteNickname.placeholder = t.guestNoteNicknamePlaceholder;
    dom.guestNoteCommentLabel.textContent = t.guestNoteCommentLabel;
    dom.guestNoteComment.placeholder = t.guestNoteCommentPlaceholder;
    dom.guestNoteApproval.textContent = t.guestNoteApproval;
    dom.guestNoteSubmit.textContent = state.noteSubmitting
      ? t.guestNoteSubmitting
      : t.guestNoteSubmit;
    dom.guestNoteSuccessText.textContent = t.guestNoteSuccess;
    dom.guestNoteDoneClose.textContent = t.guestNoteClose;
    updateGuestNoteCounter();
  }

  function openGuestNoteModal(spot) {
    if (isPromoAccess() || !dom.guestNoteModal || !spot) return;
    if (state.modalSpotId) {
      closePointModal();
    }
    state.noteModalSpotId = spot.id;
    state.noteSubmitting = false;

    dom.guestNoteForm.hidden = false;
    dom.guestNoteSuccess.hidden = true;
    dom.guestNoteError.hidden = true;
    dom.guestNoteError.textContent = "";
    dom.guestNoteNickname.value = "";
    dom.guestNoteComment.value = "";
    if (dom.guestNoteWebsite) dom.guestNoteWebsite.value = "";
    dom.guestNoteSubmit.disabled = false;

    renderGuestNoteModalTexts(spot);
    dom.guestNoteModal.hidden = false;
    document.body.style.overflow = "hidden";
    dom.guestNoteModal.scrollTop = 0;
    window.requestAnimationFrame(() => {
      if (dom.guestNoteModal) dom.guestNoteModal.scrollTop = 0;
    });

    trackEvent("guest_note_open", {
      spot_id: spot.id,
      spot_name: (spot.name && spot.name.ja) || spot.id,
      auth_type: state.authType || "none",
      lang: state.lang,
    });
  }

  function closeGuestNoteModal() {
    if (!dom.guestNoteModal) return;
    state.noteModalSpotId = null;
    state.noteSubmitting = false;
    dom.guestNoteModal.hidden = true;
    if (!state.modalSpotId) {
      document.body.style.overflow = "";
    }
  }

  async function handleGuestNoteSubmit(event) {
    event.preventDefault();
    if (isPromoAccess() || state.noteSubmitting || !state.noteModalSpotId) return;

    const t = I18N[state.lang];
    const spot = state.spots.find((s) => s.id === state.noteModalSpotId);
    if (!spot) return;

    const nickname = (dom.guestNoteNickname.value || "").trim().slice(0, 30) || "Guest";
    const comment = (dom.guestNoteComment.value || "").trim();
    const website = dom.guestNoteWebsite ? dom.guestNoteWebsite.value : "";

    dom.guestNoteError.hidden = true;
    dom.guestNoteError.textContent = "";

    if (!comment) {
      dom.guestNoteError.textContent = t.guestNoteErrRequired;
      dom.guestNoteError.hidden = false;
      dom.guestNoteComment.focus();
      return;
    }
    if (comment.length > 300) {
      dom.guestNoteError.textContent = t.guestNoteErrTooLong;
      dom.guestNoteError.hidden = false;
      dom.guestNoteComment.focus();
      return;
    }

    state.noteSubmitting = true;
    dom.guestNoteSubmit.disabled = true;
    dom.guestNoteSubmit.textContent = t.guestNoteSubmitting;

    const spotNameForRecord = (spot.name && spot.name.ja) || (spot.name && spot.name.zh) || spot.id;

    try {
      const res = await fetch(GUEST_NOTES_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify({
          spot_id: spot.id,
          spot_name: spotNameForRecord,
          nickname,
          lang: state.lang,
          comment,
          website,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const rawText = await res.text();
      if (rawText) {
        try {
          const parsed = JSON.parse(rawText);
          if (parsed && parsed.ok === false) {
            throw new Error(parsed.error || "GAS rejected submission");
          }
        } catch (parseErr) {
          if (parseErr instanceof SyntaxError) {
            // Ignore non-JSON body if HTTP status was OK
          } else {
            throw parseErr;
          }
        }
      }

      trackEvent("guest_note_submit", {
        spot_id: spot.id,
        spot_name: spotNameForRecord,
        auth_type: state.authType || "none",
        lang: state.lang,
      });

      dom.guestNoteForm.hidden = true;
      dom.guestNoteSuccess.hidden = false;
      dom.guestNoteDoneClose.focus();
    } catch {
      dom.guestNoteError.textContent = t.guestNoteErrFailed;
      dom.guestNoteError.hidden = false;
    } finally {
      state.noteSubmitting = false;
      dom.guestNoteSubmit.disabled = false;
      dom.guestNoteSubmit.textContent = I18N[state.lang].guestNoteSubmit;
    }
  }

  async function loadGuestNotes() {
    if (!state.isAuthenticated || isPromoAccess() || !GUEST_NOTES_API_URL) return;
    try {
      const res = await fetch(GUEST_NOTES_API_URL, {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || data.ok !== true || !Array.isArray(data.notes)) return;

      const grouped = new Map();
      data.notes.forEach((raw) => {
        if (!raw || typeof raw !== "object") return;
        const spotId = String(raw.spot_id || raw.spotId || "").trim();
        const comment = String(raw.comment || raw.note || raw.message || "").trim();
        if (!spotId || !comment) return;
        const nickname = String(raw.nickname || "").trim() || "Guest";
        const date = formatGuestNoteDate(raw.created_at || raw.date || raw.timestamp || "");
        const lang = String(raw.lang || "").trim();
        if (!grouped.has(spotId)) grouped.set(spotId, []);
        grouped.get(spotId).push({ nickname, comment, date, lang });
      });

      state.guestNotesBySpot = grouped;
      if (state.spotsLoaded && grouped.size > 0) {
        render();
      }
    } catch {
      // Silently ignore offline or network errors so spot guide rendering is never blocked
    }
  }

  function openPointModal(spot) {
    if (state.lang === "zh-TW") return;
    trackSpotView(spot);
    state.modalSpotId = spot.id;
    renderPointModal(spot);
    dom.pointModal.hidden = false;
    document.body.style.overflow = "hidden";
    dom.pointModalClose.focus();
  }

  function renderPointModal(spot) {
    const t = I18N[state.lang];
    const dataKey = DATA_LANG_KEY[state.lang];
    const localName = (spot.name && spot.name.zh) || "";
    const zhPhrase = (spot.point_and_order && spot.point_and_order.zh) || "";
    const subPhrase = state.lang !== "zh-TW" && spot.point_and_order ? (spot.point_and_order[dataKey] || "") : "";

    dom.pointModalBadge.textContent = t.pointModalBadge;
    dom.pointModalShop.textContent = localName;
    dom.pointModalZh.textContent = zhPhrase;
    dom.pointModalSub.textContent = subPhrase;
    dom.pointModalSub.hidden = !subPhrase || subPhrase === zhPhrase;
    dom.pointModalClose.textContent = t.pointModalClose;
  }

  function closePointModal() {
    state.modalSpotId = null;
    dom.pointModal.hidden = true;
    document.body.style.overflow = "";
  }

  function resetFilters() {
    state.filters.query = "";
    state.filters.time = null;
    state.filters.category = null;
    state.filters.distance = null;
    state.filters.pickOnly = false;
    if (dom.searchInput) dom.searchInput.value = "";
    render();
  }

  function setLanguage(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    state.lang = lang;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // Ignore storage errors
    }
    render();
  }

  function hasValidCoords(spot) {
    return (
      spot &&
      typeof spot.lat === "number" &&
      Number.isFinite(spot.lat) &&
      typeof spot.lng === "number" &&
      Number.isFinite(spot.lng)
    );
  }

  function createPinIcon(kind) {
    if (kind === "home") {
      return window.L.divIcon({
        className: "custom-map-pin",
        html: '<div class="pin-marker-home" aria-hidden="true">🏠</div>',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16],
      });
    }
    if (kind === "pick") {
      return window.L.divIcon({
        className: "custom-map-pin",
        html: '<div class="pin-marker pin-marker-pick" aria-hidden="true"><span>★</span></div>',
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -28],
      });
    }
    return window.L.divIcon({
      className: "custom-map-pin",
      html: '<div class="pin-marker pin-marker-spot" aria-hidden="true"></div>',
      iconSize: [26, 26],
      iconAnchor: [13, 26],
      popupAnchor: [0, -24],
    });
  }

  function focusSpotOnMap(spot) {
    if (isPromoAccess() || !hasValidCoords(spot)) return;
    if (state.modalSpotId) {
      closePointModal();
    }
    returnToSpotId = spot.id;
    returnToScrollY = window.scrollY;
    trackEvent("spot_view_on_map", {
      spot_id: spot.id,
      spot_name: (spot.name && spot.name.ja) || spot.id,
      category: spot.category || "",
      auth_type: state.authType || "none",
      lang: state.lang,
    });
    pendingMapFocusSpotId = spot.id;
    state.viewMode = "map";
    render();
  }

  function returnToListFromMap() {
    const targetId = returnToSpotId;
    const fallbackScrollY = returnToScrollY;
    returnToSpotId = null;
    returnToScrollY = null;
    state.viewMode = "list";
    render();

    if (!targetId && !Number.isFinite(fallbackScrollY)) return;

    window.requestAnimationFrame(() => {
      const targetCard = targetId
        ? Array.from(dom.spotsContainer.children).find(
            (el) => el.dataset && el.dataset.spotId === targetId
          )
        : null;
      if (targetCard) {
        targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
        targetCard.classList.add("is-highlighted");
        if (highlightTimer) window.clearTimeout(highlightTimer);
        highlightTimer = window.setTimeout(() => {
          targetCard.classList.remove("is-highlighted");
        }, 2200);
      } else if (Number.isFinite(fallbackScrollY)) {
        window.scrollTo({ top: fallbackScrollY, behavior: "smooth" });
      }
    });
  }

  function jumpToSpotCard(spot) {
    if (!spot || !spot.id) return;
    returnToSpotId = null;
    returnToScrollY = null;
    trackSpotView(spot);
    state.viewMode = "list";
    render();
    window.requestAnimationFrame(() => {
      const targetCard = Array.from(dom.spotsContainer.children).find(
        (el) => el.dataset && el.dataset.spotId === spot.id
      );
      if (!targetCard) return;
      targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
      targetCard.classList.add("is-highlighted");
      if (highlightTimer) window.clearTimeout(highlightTimer);
      highlightTimer = window.setTimeout(() => {
        targetCard.classList.remove("is-highlighted");
      }, 2200);
    });
  }

  function createMapPopupContent(spot) {
    const t = I18N[state.lang];
    const localName = (spot.name && spot.name.zh ? spot.name.zh : "").trim();
    const translatedName = getLocalizedField(spot.name, state.lang);
    const noteText = getLocalizedField(spot.owner_note, state.lang);

    const wrap = document.createElement("div");
    wrap.className = "map-popup";

    const imagePath = typeof spot.image === "string" ? spot.image.trim() : "";
    if (/^images\/spots\/[a-z0-9._-]+\.(?:webp|jpg|jpeg|png)$/i.test(imagePath)) {
      const photoWrap = document.createElement("div");
      photoWrap.className = "map-popup-photo-wrap";
      const img = document.createElement("img");
      img.className = "map-popup-photo";
      img.src = `./${imagePath}`;
      img.alt = translatedName || localName;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", () => {
        photoWrap.style.display = "none";
      });
      photoWrap.appendChild(img);
      wrap.appendChild(photoWrap);
    }

    if (spot.hamu_pick === true) {
      const badge = document.createElement("span");
      badge.className = "map-popup-pick";
      badge.textContent = t.hamuPickBadge;
      wrap.appendChild(badge);
    }

    const titleEl = document.createElement("h3");
    titleEl.className = "map-popup-title";
    titleEl.textContent = translatedName || localName;
    wrap.appendChild(titleEl);

    if (localName && translatedName && localName !== translatedName) {
      const subEl = document.createElement("p");
      subEl.className = "map-popup-sub";
      subEl.setAttribute("lang", "zh-Hant");
      subEl.textContent = localName;
      wrap.appendChild(subEl);
    }

    if (noteText) {
      const descEl = document.createElement("p");
      descEl.className = "map-popup-desc";
      descEl.textContent = noteText;
      wrap.appendChild(descEl);
    }

    const actions = document.createElement("div");
    actions.className = "map-popup-actions";

    const detailBtn = document.createElement("button");
    detailBtn.type = "button";
    detailBtn.className = "map-popup-btn map-popup-btn-detail";
    detailBtn.textContent = t.mapPopupDetails;
    detailBtn.addEventListener("click", () => jumpToSpotCard(spot));
    actions.appendChild(detailBtn);

    if (isSafeExternalUrl(spot.google_maps_url)) {
      const mapsLink = document.createElement("a");
      mapsLink.className = "map-popup-btn map-popup-btn-maps";
      mapsLink.href = spot.google_maps_url.trim();
      mapsLink.target = "_blank";
      mapsLink.rel = "noopener noreferrer";
      mapsLink.textContent = t.mapPopupMaps;
      mapsLink.addEventListener("click", () => trackSpotAction(spot, "map"));
      actions.appendChild(mapsLink);
    }

    wrap.appendChild(actions);
    return wrap;
  }

  function ensureMapInitialized() {
    if (isPromoAccess()) return false;
    if (mapInstance) return true;
    if (!dom.spotsMap || typeof window.L === "undefined") return false;

    mapInstance = window.L.map(dom.spotsMap, {
      center: [HAMUYA_COORDS.lat, HAMUYA_COORDS.lng],
      zoom: 15,
      scrollWheelZoom: true,
      tap: true,
    });

    window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(mapInstance);

    spotMarkersLayer = window.L.layerGroup().addTo(mapInstance);

    homeMarker = window.L.marker([HAMUYA_COORDS.lat, HAMUYA_COORDS.lng], {
      icon: createPinIcon("home"),
      zIndexOffset: 500,
    }).addTo(mapInstance);

    return true;
  }

  function showMapLocateToast(message) {
    if (!dom.mapLocateToast) return;
    dom.mapLocateToast.textContent = message;
    dom.mapLocateToast.hidden = false;
    if (locateToastTimer) window.clearTimeout(locateToastTimer);
    locateToastTimer = window.setTimeout(() => {
      if (dom.mapLocateToast) dom.mapLocateToast.hidden = true;
    }, 4500);
  }

  function updateUserLocationPopup() {
    if (!userLocationMarker) return;
    const t = I18N[state.lang];
    const wrap = document.createElement("div");
    wrap.className = "map-popup";
    const titleEl = document.createElement("h3");
    titleEl.className = "map-popup-title";
    titleEl.textContent = `📍 ${t.mapYouAreHere}`;
    wrap.appendChild(titleEl);
    userLocationMarker.bindPopup(wrap, { maxWidth: 180 });
  }

  function locateUserOnMap() {
    if (isPromoAccess() || isLocatingUser) return;
    const t = I18N[state.lang];
    if (!ensureMapInitialized()) return;

    if (!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== "function") {
      showMapLocateToast(t.mapLocateUnsupported);
      return;
    }

    isLocatingUser = true;
    if (dom.mapLocateBtn) {
      dom.mapLocateBtn.classList.add("is-loading");
      dom.mapLocateBtn.disabled = true;
    }
    if (dom.mapLocateToast) dom.mapLocateToast.hidden = true;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        isLocatingUser = false;
        if (dom.mapLocateBtn) {
          dom.mapLocateBtn.classList.remove("is-loading");
          dom.mapLocateBtn.classList.add("is-active");
          dom.mapLocateBtn.disabled = false;
        }
        if (!mapInstance) return;

        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const rawAccuracy = Number(position.coords.accuracy);
        const radius = Number.isFinite(rawAccuracy)
          ? Math.min(Math.max(rawAccuracy, 12), 200)
          : 25;

        if (!userAccuracyCircle) {
          userAccuracyCircle = window.L.circle([lat, lng], {
            radius,
            color: "#1A73E8",
            weight: 1,
            opacity: 0.35,
            fillColor: "#4285F4",
            fillOpacity: 0.14,
            interactive: false,
          }).addTo(mapInstance);
        } else {
          userAccuracyCircle.setLatLng([lat, lng]);
          userAccuracyCircle.setRadius(radius);
        }

        if (!userLocationMarker) {
          const userIcon = window.L.divIcon({
            className: "user-location-pin",
            html: '<div class="user-location-dot" aria-hidden="true"></div>',
            iconSize: [18, 18],
            iconAnchor: [9, 9],
            popupAnchor: [0, -10],
          });
          userLocationMarker = window.L.marker([lat, lng], {
            icon: userIcon,
            zIndexOffset: 600,
          }).addTo(mapInstance);
        } else {
          userLocationMarker.setLatLng([lat, lng]);
        }

        updateUserLocationPopup();
        const targetZoom = Math.max(mapInstance.getZoom(), 16);
        mapInstance.flyTo([lat, lng], targetZoom, { duration: 0.7 });
      },
      () => {
        isLocatingUser = false;
        if (dom.mapLocateBtn) {
          dom.mapLocateBtn.classList.remove("is-loading");
          dom.mapLocateBtn.disabled = false;
        }
        showMapLocateToast(I18N[state.lang].mapLocateError);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  }

  function renderMapView(filtered) {
    const t = I18N[state.lang];
    if (dom.mapBackToListBtn) dom.mapBackToListBtn.textContent = t.backToList;
    if (dom.mapLocateBtn) {
      dom.mapLocateBtn.setAttribute("aria-label", t.mapLocateBtn);
      dom.mapLocateBtn.setAttribute("title", t.mapLocateBtn);
    }
    if (dom.legendHomeLabel) dom.legendHomeLabel.textContent = t.legendHome;
    if (dom.legendPickLabel) dom.legendPickLabel.textContent = t.legendPick;
    if (dom.legendSpotLabel) dom.legendSpotLabel.textContent = t.legendSpot;

    if (!ensureMapInitialized()) {
      if (dom.mapStatus) {
        dom.mapStatus.textContent = t.mapUnavailable;
        dom.mapStatus.hidden = false;
      }
      return;
    }

    // Update localized home marker popup
    if (homeMarker) {
      const homeWrap = document.createElement("div");
      homeWrap.className = "map-popup";
      const hTitle = document.createElement("h3");
      hTitle.className = "map-popup-title";
      hTitle.textContent = `🏠 ${t.mapHomeTitle}`;
      const hDesc = document.createElement("p");
      hDesc.className = "map-popup-desc";
      hDesc.textContent = t.mapHomeDesc;
      homeWrap.appendChild(hTitle);
      homeWrap.appendChild(hDesc);
      homeMarker.bindPopup(homeWrap, { maxWidth: 230 });
    }
    updateUserLocationPopup();

    spotMarkersLayer.clearLayers();
    spotMarkersById = new Map();
    const mappedSpots = filtered.filter(hasValidCoords);
    const boundsPoints = [[HAMUYA_COORDS.lat, HAMUYA_COORDS.lng]];

    mappedSpots.forEach((spot) => {
      const isPick = spot.hamu_pick === true;
      const marker = window.L.marker([spot.lat, spot.lng], {
        icon: createPinIcon(isPick ? "pick" : "spot"),
        zIndexOffset: isPick ? 300 : 100,
      });
      marker.bindPopup(() => createMapPopupContent(spot), { maxWidth: 230 });
      marker.on("popupopen", () => trackSpotView(spot));
      spotMarkersLayer.addLayer(marker);
      spotMarkersById.set(spot.id, { marker, spot });
      boundsPoints.push([spot.lat, spot.lng]);
    });

    if (dom.mapStatus) {
      if (filtered.length > 0 && mappedSpots.length === 0) {
        dom.mapStatus.textContent = t.mapNoCoords;
        dom.mapStatus.hidden = false;
      } else if (mappedSpots.length > 0 && mappedSpots.length < filtered.length) {
        dom.mapStatus.textContent = t.mapPartialCoords(mappedSpots.length, filtered.length);
        dom.mapStatus.hidden = false;
      } else {
        dom.mapStatus.hidden = true;
      }
    }

    const focusId = pendingMapFocusSpotId;
    pendingMapFocusSpotId = null;

    window.requestAnimationFrame(() => {
      if (!mapInstance) return;
      mapInstance.invalidateSize();
      if (focusId && spotMarkersById.has(focusId)) {
        const target = spotMarkersById.get(focusId);
        if (dom.mapSection) {
          dom.mapSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        mapInstance.setView([target.spot.lat, target.spot.lng], 17, { animate: true });
        target.marker.openPopup();
      } else if (mappedSpots.length > 0) {
        mapInstance.fitBounds(window.L.latLngBounds(boundsPoints), {
          padding: [34, 34],
          maxZoom: 16,
        });
      } else {
        mapInstance.setView([HAMUYA_COORDS.lat, HAMUYA_COORDS.lng], 15);
      }
    });
  }

  function setViewMode(mode) {
    if (mode !== "list" && mode !== "map") return;
    if (mode === "map" && isPromoAccess()) return;
    if (state.viewMode === mode) return;
    if (mode === "list") {
      returnToListFromMap();
      return;
    }
    state.viewMode = mode;
    if (mode === "map") {
      trackEvent("map_view", {
        auth_type: state.authType || "none",
        lang: state.lang,
        category: state.filters.category || "all",
        pick_only: state.filters.pickOnly,
        filtered_count: getFilteredSpots().length,
      });
    }
    render();
  }

  function updateScrollTopButton() {
    if (!dom.scrollToTopBtn) return;
    const shouldShow = state.isAuthenticated && window.scrollY >= 400;
    dom.scrollToTopBtn.hidden = !shouldShow;
  }

  function render() {
    const t = I18N[state.lang];

    // Document metadata & header
    document.documentElement.lang = state.lang;
    document.title = t.pageTitle;
    dom.appTitle.textContent = t.appTitle;
    dom.appSubtitle.textContent = t.appSubtitle;
    const isPromoMode = state.isAuthenticated && state.authType === "promo";
    if (dom.headerBookingBtn) {
      dom.headerBookingBtn.textContent = t.headerBooking;
      dom.headerBookingBtn.hidden = !isPromoMode;
    }
    if (dom.scrollToTopBtn) {
      dom.scrollToTopBtn.setAttribute("aria-label", t.scrollToTop);
    }
    if (dom.footerLineLabel) {
      dom.footerLineLabel.textContent = t.footerLineBtn;
    }
    dom.footerNote.textContent = t.footerNote;

    // Language buttons
    dom.langButtons.forEach((btn) => {
      const isSelected = btn.dataset.lang === state.lang;
      btn.setAttribute("aria-selected", String(isSelected));
    });

    // Lock screen localization & visibility (Pattern A: guest stay ended / Pattern B: promo expired / Pattern C: unauthenticated)
    if (state.guestExpired) {
      dom.authTitle.textContent = t.authGuestExpiredTitle;
      dom.authDesc.textContent = t.authGuestExpiredDesc;
      dom.authValidity.hidden = true;
      if (dom.authPromoActions) dom.authPromoActions.hidden = false;
      if (dom.authSiteBtn) dom.authSiteBtn.textContent = t.authPromoSiteBtn;
      if (dom.authBookingBtn) dom.authBookingBtn.textContent = t.authPromoBookingBtn;
    } else if (state.promoExpired) {
      dom.authTitle.textContent = t.authPromoExpiredTitle;
      dom.authDesc.textContent = t.authPromoExpiredDesc;
      dom.authValidity.hidden = true;
      if (dom.authPromoActions) dom.authPromoActions.hidden = false;
      if (dom.authSiteBtn) dom.authSiteBtn.textContent = t.authPromoSiteBtn;
      if (dom.authBookingBtn) dom.authBookingBtn.textContent = t.authPromoBookingBtn;
    } else {
      dom.authTitle.textContent = t.authTitle;
      dom.authDesc.textContent = t.authDesc;
      dom.authValidity.textContent = t.authValidity;
      dom.authValidity.hidden = false;
      if (dom.authPromoActions) dom.authPromoActions.hidden = true;
    }

    if (!state.isAuthenticated) {
      dom.authGate.hidden = false;
      dom.appProtected.hidden = true;
      dom.spotsContainer.innerHTML = "";
      updateScrollTopButton();
      return;
    }

    dom.authGate.hidden = true;
    dom.appProtected.hidden = false;
    updateScrollTopButton();

    // Search input labels & clear button state
    dom.searchInput.placeholder = t.searchPlaceholder;
    dom.searchInput.setAttribute("aria-label", t.searchPlaceholder);
    dom.searchClear.setAttribute("aria-label", t.searchClearLabel);
    dom.searchClear.hidden = state.filters.query.length === 0;

    // Filter labels & chips
    dom.labelTime.textContent = t.filterTime;
    dom.labelCategory.textContent = t.filterCategory;
    dom.labelDistance.textContent = t.filterDistance;
    dom.hoursNotice.textContent = t.hoursNotice;

    renderFilterGroup(dom.filterTime, TIME_OPTIONS, state.filters.time, t.time, (val) => {
      state.filters.time = val;
      render();
    });
    renderFilterGroup(dom.filterCategory, CATEGORY_OPTIONS, state.filters.category, t.category, (val) => {
      state.filters.category = val;
      render();
    });
    renderFilterGroup(dom.filterDistance, DISTANCE_OPTIONS, state.filters.distance, t.distance, (val) => {
      state.filters.distance = val;
      render();
    });

    // Show hamu_pick filter row only when at least one active spot has hamu_pick: true
    const hasHamuPicks = state.spots.some((s) => s.is_active !== false && s.hamu_pick === true);
    dom.hamuPickRow.hidden = !hasHamuPicks;
    if (hasHamuPicks) {
      dom.labelPick.textContent = t.filterPick;
      if (dom.hamusanOshiLabel) {
        dom.hamusanOshiLabel.textContent = t.hamusanOshiLabel;
      }
      dom.filterPick.innerHTML = "";
      dom.filterPick.appendChild(
        createChip(t.hamuPickFilter, state.filters.pickOnly, () => {
          state.filters.pickOnly = !state.filters.pickOnly;
          render();
        })
      );
    } else if (state.filters.pickOnly) {
      state.filters.pickOnly = false;
    }

    // Reset button text & List/Map view switcher (hidden in promo mode)
    const promoRestricted = isPromoAccess();
    if (promoRestricted && state.viewMode !== "list") {
      state.viewMode = "list";
    }
    dom.resetInline.textContent = t.resetInline;
    dom.resetInline.hidden = !hasActiveFilters();
    if (dom.viewSwitcher) dom.viewSwitcher.hidden = promoRestricted;
    if (dom.viewLabelList) dom.viewLabelList.textContent = t.viewList;
    if (dom.viewLabelMap) dom.viewLabelMap.textContent = t.viewMap;
    dom.viewButtons.forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.view === state.viewMode));
    });

    // Error state
    if (state.loadError) {
      dom.resultsCount.textContent = "";
      dom.spotsContainer.innerHTML = "";
      dom.spotsContainer.hidden = true;
      if (dom.mapSection) dom.mapSection.hidden = true;
      dom.emptyState.hidden = true;
      dom.errorTitle.textContent = t.errorTitle;
      dom.errorDesc.textContent = t.errorDesc;
      dom.retryLoadBtn.textContent = t.retryLoad;
      dom.errorState.hidden = false;
      return;
    }

    dom.errorState.hidden = true;

    const filtered = getFilteredSpots();
    dom.resultsCount.textContent = t.resultsCount(filtered.length);

    if (!promoRestricted && state.viewMode === "map") {
      dom.spotsContainer.hidden = true;
      dom.spotsContainer.innerHTML = "";
      dom.emptyState.hidden = true;
      if (dom.mapSection) {
        dom.mapSection.hidden = false;
        renderMapView(filtered);
      }
    } else {
      if (dom.mapSection) dom.mapSection.hidden = true;
      dom.spotsContainer.hidden = false;
      dom.spotsContainer.innerHTML = "";

      if (filtered.length === 0) {
        dom.emptyTitle.textContent = t.emptyTitle;
        dom.emptyDesc.textContent = t.emptyDesc;
        dom.resetEmpty.textContent = t.resetEmpty;
        dom.emptyState.hidden = false;
      } else {
        dom.emptyState.hidden = true;
        const frag = document.createDocumentFragment();
        filtered.forEach((spot) => frag.appendChild(renderSpotCard(spot)));
        dom.spotsContainer.appendChild(frag);
      }
    }

    // Update or close open modals if language changed
    if (state.modalSpotId && !dom.pointModal.hidden) {
      if (state.lang === "zh-TW") {
        closePointModal();
      } else {
        const activeSpot = state.spots.find((s) => s.id === state.modalSpotId);
        if (activeSpot) renderPointModal(activeSpot);
      }
    }
    if (state.noteModalSpotId && dom.guestNoteModal && !dom.guestNoteModal.hidden) {
      const noteSpot = state.spots.find((s) => s.id === state.noteModalSpotId);
      if (noteSpot) renderGuestNoteModalTexts(noteSpot);
    }
  }

  function shuffleSpots(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  async function loadSpots() {
    if (!state.isAuthenticated) return;
    state.loadError = false;
    try {
      const res = await fetch("./data/spots.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("Invalid spots data");
      state.spots = shuffleSpots(data);
      state.spotsLoaded = true;
    } catch (err) {
      console.error("Failed to load spots.json:", err);
      state.loadError = true;
    }
    render();
  }

  function bindEvents() {
    dom.langButtons.forEach((btn) => {
      btn.addEventListener("click", () => setLanguage(btn.dataset.lang));
    });

    dom.viewButtons.forEach((btn) => {
      btn.addEventListener("click", () => setViewMode(btn.dataset.view));
    });

    if (dom.mapBackToListBtn) {
      dom.mapBackToListBtn.addEventListener("click", returnToListFromMap);
    }
    if (dom.mapLocateBtn) {
      dom.mapLocateBtn.addEventListener("click", locateUserOnMap);
    }

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) checkAuthExpiration();
    });
    window.addEventListener("focus", checkAuthExpiration);
    window.setInterval(checkAuthExpiration, 60 * 1000);

    dom.searchInput.addEventListener("input", (e) => {
      state.filters.query = e.target.value;
      render();
    });

    dom.searchClear.addEventListener("click", () => {
      state.filters.query = "";
      dom.searchInput.value = "";
      render();
      dom.searchInput.focus();
    });

    dom.resetInline.addEventListener("click", resetFilters);
    dom.resetEmpty.addEventListener("click", resetFilters);
    dom.retryLoadBtn.addEventListener("click", loadSpots);

    window.addEventListener("scroll", updateScrollTopButton, { passive: true });
    if (dom.scrollToTopBtn) {
      dom.scrollToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    if (dom.headerBookingBtn) {
      dom.headerBookingBtn.addEventListener("click", () => {
        trackEvent("click_booking", {
          source_screen: "header",
          auth_type: state.authType || "none",
          lang: state.lang,
        });
      });
    }

    if (dom.authSiteBtn) {
      dom.authSiteBtn.addEventListener("click", () => {
        trackEvent("click_official_site", {
          source_screen: state.guestExpired
            ? "guest_expired"
            : state.promoExpired
              ? "promo_expired"
              : "auth_gate",
          auth_type: state.authType || "none",
          lang: state.lang,
        });
      });
    }

    if (dom.authBookingBtn) {
      dom.authBookingBtn.addEventListener("click", () => {
        trackEvent("click_booking", {
          source_screen: state.guestExpired
            ? "guest_expired"
            : state.promoExpired
              ? "promo_expired"
              : "auth_gate",
          auth_type: state.authType || "none",
          lang: state.lang,
        });
      });
    }

    if (dom.footerLineBtn) {
      dom.footerLineBtn.addEventListener("click", () => {
        trackEvent("click_line", {
          source_screen: "footer",
          auth_type: state.authType || "none",
          lang: state.lang,
        });
      });
    }

    dom.pointModalClose.addEventListener("click", closePointModal);
    dom.pointModal.addEventListener("click", (e) => {
      if (e.target && e.target.hasAttribute("data-close-modal")) {
        closePointModal();
      }
    });

    if (dom.guestNoteModal) {
      dom.guestNoteModal.addEventListener("click", (e) => {
        if (e.target && e.target.hasAttribute("data-close-note-modal")) {
          closeGuestNoteModal();
        }
      });
    }
    if (dom.guestNoteDoneClose) {
      dom.guestNoteDoneClose.addEventListener("click", closeGuestNoteModal);
    }
    if (dom.guestNoteComment) {
      dom.guestNoteComment.addEventListener("input", updateGuestNoteCounter);
    }
    if (dom.guestNoteForm) {
      dom.guestNoteForm.addEventListener("submit", handleGuestNoteSubmit);
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (dom.guestNoteModal && !dom.guestNoteModal.hidden) {
          closeGuestNoteModal();
        } else if (!dom.pointModal.hidden) {
          closePointModal();
        } else if (document.activeElement === dom.searchInput && state.filters.query) {
          state.filters.query = "";
          dom.searchInput.value = "";
          render();
        }
      }
    });
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch((err) => {
          console.warn("Service worker registration skipped:", err);
        });
      });
    }
  }

  bindEvents();
  registerServiceWorker();
  trackInitialAuthEvent(initialAuth);
  render();
  if (state.isAuthenticated) {
    loadSpots();
    if (!isPromoAccess()) {
      loadGuestNotes();
    }
  }
})();
