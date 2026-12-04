/*
  ============================================================
  tickers.js  =  한글 이름 ↔ 종목 기호(티커) 대응표

  왜 필요한가

    관심 종목에 '엔비디아' 라고 한글로 넣으면,
      뉴스 고르기  →  잘 됩니다. 한국 기사에 '엔비디아' 라고 나오니까요
      실적 일정    →  안 됩니다. 야후는 'NVDA / NVIDIA Corporation' 입니다

    그래서 둘을 이어주는 표를 둡니다.
    '엔비디아' 로 넣어도 NVDA 실적 발표일이 뜨게 하려는 것입니다.

  이 표에 없으면

    뉴스는 그대로 걸리고, 실적 일정만 안 나옵니다.
    티커를 같이 적어두면(예: "엔비디아 NVDA") 그것도 걸립니다.

  표를 늘리고 싶으면

    아래에 한 줄 더하면 됩니다. 왼쪽이 티커, 오른쪽이 '이렇게 불러도 된다' 는 이름들입니다.
      TSLA: ["테슬라", "Tesla"],

  ※ 한국 기업도 넣어두었습니다. 실적 일정은 아직 못 가져오지만
     (DART 열쇠가 필요합니다) 뉴스 고르기에는 쓰입니다 —
     '삼성전자' 로 넣어도 'Samsung' 기사가 걸리도록요.
  ============================================================
*/

const 종목이름표 = {
  // ---------- 미국 빅테크 ----------
  AAPL:  ["애플", "Apple"],
  MSFT:  ["마이크로소프트", "MS", "Microsoft"],
  GOOGL: ["구글", "알파벳", "Google", "Alphabet"],
  GOOG:  ["구글", "알파벳", "Google", "Alphabet"],
  AMZN:  ["아마존", "Amazon"],
  META:  ["메타", "페이스북", "Meta", "Facebook"],
  NVDA:  ["엔비디아", "NVIDIA"],
  TSLA:  ["테슬라", "Tesla"],
  AVGO:  ["브로드컴", "Broadcom"],
  AMD:   ["AMD", "에이엠디"],
  INTC:  ["인텔", "Intel"],
  MU:    ["마이크론", "Micron"],
  QCOM:  ["퀄컴", "Qualcomm"],
  TSM:   ["TSMC", "타이완반도체", "Taiwan Semiconductor"],
  ARM:   ["ARM", "암홀딩스"],
  ORCL:  ["오라클", "Oracle"],
  CRM:   ["세일즈포스", "Salesforce"],
  ADBE:  ["어도비", "Adobe"],
  NFLX:  ["넷플릭스", "Netflix"],
  PLTR:  ["팔란티어", "Palantir"],

  // ---------- 미국 그 밖 ----------
  BRK_B: ["버크셔", "Berkshire"],
  JPM:   ["JP모건", "JPMorgan"],
  V:     ["비자", "Visa"],
  MA:    ["마스터카드", "Mastercard"],
  WMT:   ["월마트", "Walmart"],
  COST:  ["코스트코", "Costco"],
  KO:    ["코카콜라", "Coca-Cola"],
  DIS:   ["디즈니", "Disney"],
  BA:    ["보잉", "Boeing"],
  LLY:   ["일라이릴리", "Eli Lilly"],
  NVO:   ["노보노디스크", "Novo Nordisk"],
  UNH:   ["유나이티드헬스", "UnitedHealth"],
  XOM:   ["엑슨모빌", "Exxon"],
  COIN:  ["코인베이스", "Coinbase"],
  MSTR:  ["마이크로스트래티지", "MicroStrategy", "Strategy"],
  UBER:  ["우버", "Uber"],
  ABNB:  ["에어비앤비", "Airbnb"],
  SBUX:  ["스타벅스", "Starbucks"],
  NKE:   ["나이키", "Nike"],
  SONY:  ["소니", "Sony"],
  TM:    ["도요타", "토요타", "Toyota"],

  /*
    ---------- 한국 ----------
    실적 일정은 아직 못 가져옵니다(DART 열쇠 필요).
    여기 적어두는 것은 뉴스 고르기 때문입니다 —
    '삼성전자' 로 등록해도 영문 기사가 함께 걸리도록요.
  */
  "005930.KS": ["삼성전자", "Samsung Electronics"],
  "000660.KS": ["SK하이닉스", "SK Hynix"],
  "373220.KS": ["LG에너지솔루션", "LG Energy"],
  "207940.KS": ["삼성바이오로직스", "Samsung Biologics"],
  "005380.KS": ["현대차", "현대자동차", "Hyundai Motor"],
  "000270.KS": ["기아", "Kia"],
  "035420.KS": ["네이버", "NAVER"],
  "035720.KS": ["카카오", "Kakao"],
  "051910.KS": ["LG화학", "LG Chem"],
  "006400.KS": ["삼성SDI", "Samsung SDI"],
  "105560.KS": ["KB금융", "KB Financial"],
  "055550.KS": ["신한지주", "Shinhan"],
  "068270.KS": ["셀트리온", "Celltrion"],
  "012330.KS": ["현대모비스", "Hyundai Mobis"],
  "028260.KS": ["삼성물산", "Samsung C&T"],
  "329180.KS": ["HD현대중공업", "HD Hyundai"],
  "042660.KS": ["한화오션", "Hanwha Ocean"],
  "010140.KS": ["삼성중공업", "Samsung Heavy"],

  // ---------- 코인 ----------
  // 종목은 아니지만 관심 종목에 'BTC' 라고 넣는 분이 있을 수 있습니다
  "BTC":  ["비트코인", "Bitcoin"],
  "ETH":  ["이더리움", "Ethereum"],
  "XRP":  ["리플", "Ripple", "XRP"],
  "SOL":  ["솔라나", "Solana"],
};

/*
  어떤 글자(한글 이름이든 티커든)로 부르든 같은 종목인지 알아봅니다.

  돌려주는 것은 '이 종목을 가리키는 모든 이름' 입니다.
  예) 알아보기("엔비디아") → ["NVDA", "엔비디아", "NVIDIA"]

  표에 없으면 넣은 글자 하나만 돌려줍니다.
  그래도 뉴스 고르기에는 쓸 수 있습니다.
*/
function 종목_별명들(넣은글) {
  const 찾을것 = String(넣은글 || "").trim().toLowerCase();
  if (!찾을것) return [];

  for (const [티커, 이름들] of Object.entries(종목이름표)) {
    const 전부 = [티커, ...이름들];
    if (전부.some((ㅇ) => ㅇ.toLowerCase() === 찾을것)) {
      // 티커에 붙은 거래소 꼬리(.KS)는 떼고 보여줍니다
      return [...new Set(전부.map((ㅇ) => ㅇ))];
    }
  }
  return [넣은글.trim()];
}

/*
  그 종목의 '미국 시장 티커' 를 알려줍니다 (실적 일정을 맞춰볼 때 씁니다).
  한국 종목은 .KS 가 붙어 있어 야후 실적 캘린더에 없으므로 null 입니다.
*/
function 미국_티커(넣은글) {
  const 찾을것 = String(넣은글 || "").trim().toLowerCase();
  if (!찾을것) return null;

  for (const [티커, 이름들] of Object.entries(종목이름표)) {
    if ([티커, ...이름들].some((ㅇ) => ㅇ.toLowerCase() === 찾을것)) {
      // .KS 가 붙었거나 코인이면 미국 주식이 아닙니다
      if (티커.includes(".")) return null;
      if (["BTC", "ETH", "XRP", "SOL"].includes(티커)) return null;
      // BRK_B 처럼 밑줄로 적어둔 것은 야후에서 BRK-B 입니다
      return 티커.replace("_", "-");
    }
  }
  // 표에 없어도 영문 대문자로만 된 짧은 글자면 티커로 봅니다 (예: "NVDA")
  const 그대로 = String(넣은글).trim().toUpperCase();
  return /^[A-Z][A-Z0-9.\-]{0,8}$/.test(그대로) ? 그대로 : null;
}
