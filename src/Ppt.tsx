import { useCallback, useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import './ppt.css'

type Slide = {
  id: string
  kicker?: string
  tone: 'cover' | 'paper'
  body: ReactNode
}

const slides: Slide[] = [
  {
    id: 'cover',
    tone: 'cover',
    body: (
      <>
        <p className="ppt-kicker gold">HACKATHON PITCH · 2026</p>
        <h1 className="ppt-display">
          MARINE BOY<br />MAKER
        </h1>
        <p className="ppt-lede">
          물 없이 수영을 연습한다.
          <br />
          카메라가 코치고, 자세가 속도가 된다.
        </p>
        <figure className="ppt-hero">
          <img src="/deck/learn.png" alt="학습존에서 카메라로 자세를 보는 화면" />
        </figure>
        <ul className="ppt-facts">
          <li>
            <strong>학습존</strong>
            <span>지금 고칠 한 가지</span>
          </li>
          <li>
            <strong>꿀잼존</strong>
            <span>25m 드라이랜드 레이스</span>
          </li>
          <li>
            <strong>100% LOCAL</strong>
            <span>영상은 기기를 안 떠남</span>
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'agenda',
    kicker: '목차',
    tone: 'paper',
    body: (
      <>
        <h2>오늘 말할 것.</h2>
        <ol className="ppt-agenda">
          <li>
            <b>문제</b>
            <span>수영을 잘하고 싶은데, 수영장에 가야만 한다.</span>
          </li>
          <li>
            <b>왜 만들었나</b>
            <span>집에서도 영법을 고치고 확인하고 싶었다.</span>
          </li>
          <li>
            <b>솔루션</b>
            <span>거실 카메라로 코칭하고, 같은 폼으로 레이스한다.</span>
          </li>
          <li>
            <b>기능</b>
            <span>학습존 · 꿀잼존 · 로컬 포즈.</span>
          </li>
          <li>
            <b>시연</b>
            <span>바로 열어볼 수 있다.</span>
          </li>
        </ol>
      </>
    ),
  },
  {
    id: 'problem',
    kicker: '01  /  문제',
    tone: 'paper',
    body: (
      <>
        <h2 className="ppt-wide">수영을 잘하고 싶은데,<br />무조건 수영장에 가야 한다.</h2>
        <p className="ppt-body">
          영법은 반복이다. 그런데 반복하려면 수영장에 가야 한다. 문이 닫히면 연습이 끝난다.
        </p>
        <ul className="ppt-pains">
          <li>
            <b>거리</b>
            <span>가까운 풀이 없다. 가는 데 한 타임이 든다.</span>
          </li>
          <li>
            <b>비용</b>
            <span>입장료, 강습, 레인 예약. 매일 갈 수가 없다.</span>
          </li>
          <li>
            <b>코치</b>
            <span>혼자 가면 팔이 맞는지 틀린지 모른다.</span>
          </li>
          <li>
            <b>시간</b>
            <span>밤늦게, 비 오는 날, 10분이 남아도 풀은 안 열린다.</span>
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'why',
    kicker: '02  /  왜 만들었나',
    tone: 'paper',
    body: (
      <>
        <h2>집에서도 팔은 저을 수 있다.<br />맞는지 모를 뿐이다.</h2>
        <p className="ppt-body">
          드라이랜드 연습은 이미 있다. 거울 앞에서 자유형 팔을 돌린다. 문제는 피드백이 없다는 것.
          물에 들어가기 전에 고칠 수 있으면, 수영장은 “확인하는 곳”이 된다.
        </p>
        <div className="ppt-split">
          <article>
            <small>BEFORE</small>
            <h3>수영장 = 연습의 전부</h3>
            <p>자세를 보려면 물에 들어가야 한다. 코치가 없으면 같은 실수를 반복한다.</p>
          </article>
          <article>
            <small>AFTER</small>
            <h3>거실 = 매일 연습</h3>
            <p>카메라가 관절을 읽고, 지금 고칠 한 가지를 말한다. 풀은 나중에 가면 된다.</p>
          </article>
        </div>
      </>
    ),
  },
  {
    id: 'solution',
    kicker: '03  /  솔루션',
    tone: 'paper',
    body: (
      <>
        <h2>거실 카메라로 영법을 고치고,<br />같은 자세로 25m를 뛴다.</h2>
        <p className="ppt-body">
          Marine Boy Maker는 물 없는 수영 코치다. 웹캠이 33개 관절을 읽는다.
          학습존에서 폼을 고치고, 꿀잼존에서 그 폼이 속도가 된다. 영상은 서버로 나가지 않는다.
        </p>
        <ol className="ppt-steps">
          <li>
            <b>영법을 고른다.</b> 자유형 · 접영 · 배영 · 평영.
          </li>
          <li>
            <b>카메라를 켠다.</b> 전신이 보이면 점수가 뜬다.
          </li>
          <li>
            <b>한 가지만 고친다.</b> 코치 큐가 다음 동작을 말한다.
          </li>
          <li>
            <b>레이스에 넣는다.</b> 자세가 좋을수록 25m가 빨라진다.
          </li>
        </ol>
      </>
    ),
  },
  {
    id: 'zones',
    kicker: '04  /  두 개의 존',
    tone: 'paper',
    body: (
      <>
        <h2>배우고, 바로 뛴다.</h2>
        <div className="ppt-pair">
          <figure>
            <img src="/deck/learn.png" alt="학습존" />
            <figcaption>학습존 — 자세 점수, 한 줄 큐, 오늘의 드릴. 사람 뒤에 수영장이 깔린다.</figcaption>
          </figure>
          <figure>
            <img src="/deck/lobby.png" alt="꿀잼존 로비" />
            <figcaption>꿀잼존 — 6레인 25m. 영법과 레인을 고르고, 카메라로 출발한다.</figcaption>
          </figure>
        </div>
      </>
    ),
  },
  {
    id: 'learn',
    kicker: '05  /  학습존',
    tone: 'paper',
    body: (
      <>
        <h2>지금 고칠 한 가지만 말한다.</h2>
        <div className="ppt-feature-grid">
          <article>
            <small>영법</small>
            <h3>4종</h3>
            <p>자유형, 접영, 배영, 평영. 고르면 드릴과 세팅이 바뀐다.</p>
          </article>
          <article>
            <small>포즈</small>
            <h3>33점</h3>
            <p>MediaPipe가 관절을 읽는다. 교차 리듬, 팔꿈치, 몸통을 본다.</p>
          </article>
          <article>
            <small>코치</small>
            <h3>한 줄</h3>
            <p>“오른팔을 귀 옆까지 더 길게.” 점수판이 아니라 다음 동작.</p>
          </article>
          <article>
            <small>배경</small>
            <h3>가상 풀</h3>
            <p>사람만 남기고 뒤에 수영장을 깐다. 물 밖에서 물속처럼.</p>
          </article>
        </div>
      </>
    ),
  },
  {
    id: 'race',
    kicker: '06  /  꿀잼존',
    tone: 'paper',
    body: (
      <>
        <h2>자세 점수가 곧 속도다.</h2>
        <div className="ppt-pair">
          <figure>
            <img src="/deck/race.png" alt="25m 레이스 중계 화면" />
            <figcaption>6레인 결승. 내 폼이 좋으면 추월하고, 흐트러지면 밀린다.</figcaption>
          </figure>
          <div className="ppt-race-list">
            <p>카메라가 90° 돌아가 내 레인에 들어간다.</p>
            <p>카운트다운 3 · 2 · 1 · GO.</p>
            <p>25m를 끊으면 순위와 기록이 남는다.</p>
            <p>최고 기록은 이 브라우저에만 저장된다.</p>
            <p>카메라 없이 데모 레이스도 된다.</p>
          </div>
        </div>
      </>
    ),
  },
  {
    id: 'tech',
    kicker: '07  /  어떻게 도나',
    tone: 'paper',
    body: (
      <>
        <h2>웹캠 → 관절 → 점수 → 큐 / 레이스.</h2>
        <ol className="ppt-flow">
          <li>
            <b>카메라</b>
            <span>브라우저에서 바로 켠다. 설치 없음.</span>
          </li>
          <li>
            <b>MediaPipe Pose</b>
            <span>33개 랜드마크. GPU 없으면 CPU로 떨어진다.</span>
          </li>
          <li>
            <b>영법 스코어</b>
            <span>선택한 스트로크 규칙으로 0–100과 메트릭 3개를 낸다.</span>
          </li>
          <li>
            <b>출력</b>
            <span>학습존은 한 줄 큐. 꿀잼존은 그 점수가 추진력.</span>
          </li>
        </ol>
        <p className="ppt-note">모델과 연산은 로컬. 서버로 영상을 보내지 않는다.</p>
      </>
    ),
  },
  {
    id: 'diff',
    kicker: '08  /  한 줄로',
    tone: 'paper',
    body: (
      <>
        <h2>수영 앱이 아니라,<br />물 밖에서 쓰는 코치다.</h2>
        <table className="ppt-table">
          <thead>
            <tr>
              <th>다른 것들</th>
              <th>Marine Boy Maker</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>영상 보고 따라 하기. 맞는지 모름.</td>
              <td>내 관절을 읽고 지금 고칠 한 가지를 말함.</td>
            </tr>
            <tr>
              <td>수영장·웨어러블이 있어야 함.</td>
              <td>웹캠 있는 브라우저면 됨.</td>
            </tr>
            <tr>
              <td>연습과 게임이 따로 있음.</td>
              <td>같은 폼이 바로 25m 속도가 됨.</td>
            </tr>
            <tr>
              <td>영상이 클라우드로 감.</td>
              <td>100% 로컬. 기기를 안 떠남.</td>
            </tr>
          </tbody>
        </table>
      </>
    ),
  },
  {
    id: 'demo',
    kicker: '09  /  시연',
    tone: 'paper',
    body: (
      <>
        <h2>지금 바로 열 수 있다.</h2>
        <div className="ppt-links">
          <a href="/">학습존 열기</a>
          <a href="/?gauntlet=learn">카메라 없이 학습 미리보기</a>
          <a href="/?gauntlet=1">25m 레이스 열기</a>
          <a href="/?gauntlet=shot">레이스 중간 샷</a>
        </div>
        <p className="ppt-note">화살표 또는 스페이스로 장 넘김. 왼쪽 클릭은 이전, 오른쪽은 다음.</p>
      </>
    ),
  },
  {
    id: 'end',
    tone: 'cover',
    body: (
      <>
        <p className="ppt-kicker gold">MARINE BOY MAKER</p>
        <h1 className="ppt-display">
          수영장에 가기 전에<br />이미 연습한다.
        </h1>
        <p className="ppt-lede">
          물 없이 영법을 고치고, 같은 자세로 25m를 뛴다.
        </p>
        <p className="ppt-meta">localhost:5173 · 학습존 / · 레이스 /?gauntlet=1</p>
      </>
    ),
  },
]

const readHash = () => {
  const raw = Number(window.location.hash.replace('#', ''))
  if (!Number.isFinite(raw) || raw < 1) return 0
  return Math.min(slides.length - 1, Math.floor(raw) - 1)
}

export function Ppt() {
  const [index, setIndex] = useState(readHash)

  const go = useCallback((next: number) => {
    setIndex(Math.max(0, Math.min(slides.length - 1, next)))
  }, [])

  useEffect(() => {
    document.title = 'Marine Boy Maker — Hackathon Pitch'
    const onHash = () => setIndex(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const want = `#${index + 1}`
    if (window.location.hash !== want) {
      history.replaceState(null, '', `/ppt${want}`)
    }
  }, [index])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' || event.key === ' ' || event.key === 'PageDown' || event.key === 'j') {
        event.preventDefault()
        go(index + 1)
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp' || event.key === 'k') {
        event.preventDefault()
        go(index - 1)
      } else if (event.key === 'Home') {
        go(0)
      } else if (event.key === 'End') {
        go(slides.length - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, index])

  const onStageClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement
    if (target.closest('a, button, table')) return
    const x = event.clientX / window.innerWidth
    go(x < 0.22 ? index - 1 : index + 1)
  }

  const slide = slides[index]

  return (
    <div className={`ppt ppt-${slide.tone}`}>
      <header className="ppt-chrome">
        <a className="ppt-brand" href="/">Marine Boy Maker</a>
        <span>해커톤 발표</span>
        <span>{String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}</span>
      </header>

      <main className="ppt-stage" onClick={onStageClick}>
        {slides.map((item, i) => (
          <section
            key={item.id}
            className={`ppt-slide ${item.tone} ${i === index ? 'on' : ''}`}
            aria-hidden={i !== index}
          >
            {item.kicker && <p className="ppt-kicker">{item.kicker}</p>}
            {item.body}
          </section>
        ))}
      </main>

      <nav className="ppt-nav" aria-label="슬라이드">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0}>이전</button>
        <ol>
          {slides.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                className={i === index ? 'current' : ''}
                aria-current={i === index}
                aria-label={`${i + 1}번 슬라이드`}
                onClick={() => go(i)}
              />
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => go(index + 1)} disabled={index === slides.length - 1}>다음</button>
      </nav>
    </div>
  )
}
