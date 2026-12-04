/*
  ============================================================
  earnings.mjs  =  미국 기업 실적 발표 일정 가져오기

  풀어야 했던 문제

    일꾼은 사용자의 관심 종목을 모릅니다. 브라우저에만 저장했기 때문입니다
    (공개 저장소라 어떤 종목을 보는지 올리지 않기로 했습니다).
    그런데 실적 발표일을 가져오려면 어떤 기업인지 알아야 합니다.

  푼 방법

    "그날 실적을 발표하는 기업 전체" 를 통째로 받아둡니다.
    일꾼은 누구 것인지 모른 채 명단만 올려두고,
    앱이 그중에서 내 관심 종목을 골라냅니다.
    개인 정보는 한 발짝도 밖으로 안 나갑니다.

  어디서

    야후 파이낸스의 실적 캘린더 화면입니다.
    세 번 두드려본 끝에 여기만 열렸습니다 —
      나스닥 API   타임아웃(두 번)
      야후 API     401 Invalid Crumb
      Finnhub      401 '키를 쓰세요'
      DART         키 없이는 안내 페이지만
      야후 화면    200. 서버가 표를 그려 보내줍니다

  ※ 한국 기업 실적은 못 가져옵니다.
     DART 열쇠가 있어야 하는데 아직 없습니다. 한국 쪽은 대신
     '실적' 이 들어간 뉴스를 관심 종목별로 모아 보여줍니다(앱에서).
  ============================================================
*/

const 야후_캘린더 = "https://finance.yahoo.com/calendar/earnings";

/*
  ⚠️ 이 파일을 쓰려면 Node 를 이렇게 띄워야 합니다.

      node --max-http-header-size=80000 stocks/collect/build.mjs

  야후가 쿠키를 잔뜩 붙여 보내는데, 그 응답 헤더가 Node 기본 한도
  (16KB)를 넘깁니다. 그러면 Node 는 받기를 거부하면서 'fetch failed'
  라고만 말합니다. 차단된 것처럼 보이지만 진짜 까닭은
  UND_ERR_HEADERS_OVERFLOW 입니다.

  cause 를 세 겹 따라가서야 보였습니다. 그냥 'fetch failed' 만 보고
  '야후가 막았구나' 하고 접을 뻔했습니다.

  (워크플로 .github/workflows/stocks-brief.yml 에 적어두었습니다)
*/

/* 우리가 누구인지 밝힙니다. 브라우저인 척 위장하지 않습니다. */
const 머리말 = {
  "User-Agent": "Mozilla/5.0 (compatible; DrY-Archive-Brief/1.0; +https://logos113.github.io/Project-begins/)",
  "Accept": "text/html,application/xhtml+xml,*/*",
  "Accept-Language": "en,ko;q=0.8",
};

/*
  며칠치를 가져올까.

  실적 발표는 보통 2~3일 전에 알면 충분합니다. 열흘이면 넉넉합니다.
  하루에 한 번씩 물어봐야 해서(야후가 날짜 범위를 안 받습니다)
  날짜를 늘릴수록 일꾼이 오래 걸립니다. 열흘이면 1분 안쪽입니다.
*/
const 가져올_날수 = 10;

/* 한 날짜에 몇 개까지. 실적 시즌에는 하루 200곳이 넘기도 합니다. */
const 하루_최대 = 100;

function 날짜더하기(글, 더할날) {
  const 때 = new Date(`${글}T12:00:00Z`);
  때.setUTCDate(때.getUTCDate() + 더할날);
  return 때.toISOString().slice(0, 10);
}

/*
  표 한 줄에서 종목을 꺼냅니다.

  줄 하나는 대략 이렇게 생겼습니다 (정찰로 확인한 모양):
    <tr ...>
      <td ...><a href="/quote/AAPL/">AAPL</a></td>
      <td ...>Apple Inc</td>
      ...
    </tr>

  ※ 심볼만 믿지 않습니다. 회사 이름이 있어야 '엔비디아' 같은 한글
     관심 종목과 이어줄 수 있습니다(앱의 대응표가 하는 일).
*/
export function 한줄_읽기(줄html) {
  const 심볼걸림 = 줄html.match(/\/quote\/([A-Z][A-Z0-9.\-]{0,8})[/"?]/);
  if (!심볼걸림) return null;
  const 심볼 = 심볼걸림[1];

  // 꺾쇠를 걷어내고 칸(td)마다 글자만 뽑습니다
  const 칸들 = [...줄html.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)]
    .map((ㄱ) => ㄱ[1]
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim())
    .filter(Boolean);

  /*
    회사 이름은 심볼 바로 다음 칸입니다.
    심볼과 같은 글자이거나 비어 있으면 이름이 없는 것으로 봅니다.
  */
  const 심볼자리 = 칸들.findIndex((ㄱ) => ㄱ === 심볼 || ㄱ.startsWith(`${심볼} `));
  const 이름 = 심볼자리 >= 0 && 칸들[심볼자리 + 1] ? 칸들[심볼자리 + 1] : "";

  /*
    언제 발표하나 — 장 전(Before Market Open) / 장 후(After Market Close).
    투자자에게는 이게 날짜만큼 중요합니다. 장 후 발표면 그날 밤에 움직입니다.
  */
  const 전체글 = 칸들.join(" ");
  let 때 = "";
  if (/Before Market Open/i.test(전체글)) 때 = "장 전";
  else if (/After Market Close/i.test(전체글)) 때 = "장 후";
  else if (/Time Not Supplied|TNS/i.test(전체글)) 때 = "";

  return {
    심볼,
    이름: 이름 && 이름 !== 심볼 ? 이름 : "",
    때,
  };
}

/* 한 날짜의 실적 발표 기업 목록 */
export function 하루_파싱(html) {
  const 줄들 = [...html.matchAll(/<tr[\s>][\s\S]*?<\/tr>/gi)].map((ㄱ) => ㄱ[0]);
  const 나온것 = [];
  const 본심볼 = new Set();

  for (const 줄 of 줄들) {
    const 하나 = 한줄_읽기(줄);
    if (!하나 || 본심볼.has(하나.심볼)) continue;
    본심볼.add(하나.심볼);
    나온것.push(하나);
    if (나온것.length >= 하루_최대) break;
  }
  return 나온것;
}

/*
  진짜 까닭을 적어둡니다.

  Node 의 fetch 는 연결이 안 되면 그냥 'fetch failed' 라고만 합니다.
  실제 이유는 cause 안에 들어 있습니다. 그걸 안 꺼내면
  '막혔는지, 주소가 틀렸는지, 인증서 문제인지' 를 알 수가 없습니다.
*/
function 까닭_캐내기(오류) {
  const 조각 = [오류?.name, 오류?.message].filter(Boolean);
  let 속 = 오류?.cause;
  for (let i = 0; i < 3 && 속; i += 1) {
    조각.push(속.code || 속.message || String(속));
    속 = 속.cause;
  }
  return [...new Set(조각)].join(" ← ").slice(0, 160);
}

async function 한번_불러오기(주소) {
  const 답 = await fetch(주소, {
    headers: 머리말,
    signal: AbortSignal.timeout(25000),
    redirect: "follow",
  });
  if (!답.ok) throw new Error(`응답 ${답.status}`);
  return 답.text();
}

async function 하루_가져오기(날짜) {
  /*
    두 가지 주소를 차례로 시도합니다.

    정찰할 때는 size 를 안 붙인 주소로 200 이 왔습니다.
    지금 쓰는 주소에는 &size=100 이 붙어 있는데, 그것 때문에 막히는지
    아니면 아예 닿지 않는지 가려내려고 둘 다 해봅니다.
  */
  const 주소들 = [
    `${야후_캘린더}?day=${날짜}&size=${하루_최대}`,
    `${야후_캘린더}?day=${날짜}`,
  ];

  const 까닭들 = [];
  for (const 주소 of 주소들) {
    try {
      const html = await 한번_불러오기(주소);
      return { 목록: 하루_파싱(html), html };
    } catch (오류) {
      까닭들.push(`${주소.includes("size") ? "size붙임" : "size없음"}: ${까닭_캐내기(오류)}`);
    }
  }
  throw new Error(까닭들.join(" / "));
}

/*
  앞으로 열흘치를 모읍니다.

  ※ 한 번에 다 보내지 않고 하나씩 차례로 물어봅니다.
     열 개를 동시에 던지면 남의 서버에 무례하고, 막힐 빌미가 됩니다.
     어차피 하루 한 번 도는 일꾼이라 몇십 초 더 걸려도 괜찮습니다.
*/
export async function 실적일정_가져오기(오늘, 날수 = 가져올_날수) {
  const 모은것 = [];
  const 실패한날 = [];
  let 첫줄보기 = null;      // 구조가 바뀌었을 때 들여다볼 표본

  for (let i = 0; i < 날수; i += 1) {
    const 날짜 = 날짜더하기(오늘, i);
    try {
      const { 목록, html } = await 하루_가져오기(날짜);

      /*
        첫날 것 한 줄을 적어둡니다.
        나중에 야후가 화면을 바꿔 하나도 못 읽게 되면, 이걸 보고 고칩니다.
        (아무것도 못 읽었을 때만 남깁니다 — 평소에는 자리만 차지합니다)
      */
      /*
        표본을 남기는 경우가 둘입니다.
          하나도 못 읽었을 때      → 구조가 통째로 바뀐 것
          '장 전/장 후' 를 못 읽을 때 → 그 칸만 모양이 다른 것

        두 번째를 넣은 이유 — 첫 실행에서 105건을 잘 읽었는데
        발표 시각만 전부 비어 있었습니다. 표본이 없으니 왜인지
        알 수가 없었습니다.
      */
      const 때를_하나도_못읽었나 = 목록.length > 0 && 목록.every((ㄱ) => !ㄱ.때);
      if (i === 0 && 때를_하나도_못읽었나 && !첫줄보기) {
        const 줄 = html.match(/<tr[\s>][\s\S]{0,900}?<\/tr>/i);
        첫줄보기 = `[때 못읽음] ${줄 ? 줄[0].replace(/\s+/g, " ").slice(0, 700) : "표 없음"}`;
      }

      if (i === 0 && 목록.length === 0 && !첫줄보기) {
        const 줄 = html.match(/<tr[\s>][\s\S]{0,700}?<\/tr>/i);
        첫줄보기 = 줄 ? 줄[0].replace(/\s+/g, " ").slice(0, 600) : "표를 찾지 못했습니다";
      }

      for (const 하나 of 목록) 모은것.push({ ...하나, 날짜 });
    } catch (오류) {
      실패한날.push({ 날짜, 까닭: String(오류.message).slice(0, 220) });
    }

    // 남의 서버에 숨 돌릴 틈을 줍니다
    if (i < 날수 - 1) await new Promise((r) => setTimeout(r, 400));
  }

  const 성공 = 모은것.length > 0;
  return {
    일정: 모은것,
    성공,
    상태: {
      이름: "미국 실적 발표 (야후)",
      성공,
      개수: 모은것.length,
      본날수: 날수 - 실패한날.length,
      실패한날,
      까닭: 성공 ? null
        : (실패한날.length === 날수
          ? "야후에 닿지 못했습니다"
          : "화면은 열렸는데 표를 못 읽었습니다 — 구조가 바뀐 듯합니다"),
      // 성공해도 '때' 를 못 읽었으면 표본을 남깁니다
      표본: 첫줄보기,
    },
  };
}

export { 날짜더하기, 가져올_날수 };
