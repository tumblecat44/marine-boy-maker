export type StrokeId = 'freestyle' | 'butterfly' | 'backstroke' | 'breaststroke'

export type Stroke = {
  id: StrokeId
  name: string
  english: string
  short: string
  instruction: string
  setup: string
  process: [string, string, string]
  metrics: [string, string, string]
}

export const STROKES: Stroke[] = [
  {
    id: 'freestyle',
    name: '자유형',
    english: 'FREESTYLE',
    short: '팔을 길게, 좌우는 번갈아',
    instruction: '한 팔은 귀 옆까지 길게 뻗고, 반대 팔은 허벅지 쪽으로 보냅니다.',
    setup: '카메라를 정면에 두고 서서, 발은 골반 너비로 벌리세요.',
    process: ['정면으로 서기', '한 팔씩 한 바퀴', '점수 확인'],
    metrics: ['교차 리듬', '팔꿈치 길이', '몸통 중심'],
  },
  {
    id: 'butterfly',
    name: '접영',
    english: 'BUTTERFLY',
    short: '두 팔이 같은 높이로 크게',
    instruction: '양팔을 동시에 귀 옆으로 올리고, 갈비뼈부터 부드럽게 웨이브를 만듭니다.',
    setup: '무릎을 잠그지 말고, 두 팔이 모두 보이도록 한 걸음 물러서세요.',
    process: ['한 걸음 물러서기', '양팔 동시에 한 번', '점수 확인'],
    metrics: ['좌우 대칭', '오버헤드 도달', '웨이브 리듬'],
  },
  {
    id: 'backstroke',
    name: '배영',
    english: 'BACKSTROKE',
    short: '팔은 곧게, 어깨는 자연스럽게',
    instruction: '한 팔씩 새끼손가락 방향으로 넘기고, 몸통은 작게 번갈아 회전합니다.',
    setup: '정면으로 선 채 드라이랜드 팔 동작만 수행합니다. 뒤로 눕지 마세요.',
    process: ['정면으로 서기', '한 팔씩 넘기기', '점수 확인'],
    metrics: ['교차 리듬', '팔 수직선', '어깨 회전'],
  },
  {
    id: 'breaststroke',
    name: '평영',
    english: 'BREASTSTROKE',
    short: '모으고, 열고, 앞으로',
    instruction: '두 손을 가슴 앞에 모은 뒤 팔꿈치를 넓혀 물을 잡고 다시 앞으로 뻗습니다.',
    setup: '상체와 양손이 모두 화면에 보이도록 카메라 높이를 가슴에 맞추세요.',
    process: ['가슴 높이 맞추기', '모으고 열고 뻗기', '점수 확인'],
    metrics: ['손 모으기', '팔꿈치 폭', '전방 도달'],
  },
]

export const getStroke = (id: StrokeId) => STROKES.find((stroke) => stroke.id === id) ?? STROKES[0]

export const exampleMedia = (id: StrokeId) => ({
  video: `/examples/${id}.mp4?v=orig1`,
  poster: `/examples/${id}.jpg?v=orig1`,
})
