#!/usr/bin/env python3
"""Build the Fun Zone × Gauntlet Loop process PDF from local records."""

from pathlib import Path

from PIL import Image as PILImage
from reportlab.lib.colors import Color, HexColor
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    CondPageBreak,
    Frame,
    HRFlowable,
    Image,
    KeepTogether,
    ListFlowable,
    ListItem,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent.parent
GAUNTLET = ROOT / "gauntlet"
OUT_PDF = ROOT / "docs" / "꿀잼존-건틀릿-루프.pdf"
CACHE = Path("/tmp/funzone-gauntlet-pdf")
FONTS = Path("/tmp/pdf-fonts")

NAVY = HexColor("#07141c")
INK = HexColor("#e8f7fb")
MUTED = HexColor("#8aadb8")
LINE = HexColor("#1e3a46")
GOLD = HexColor("#ffcf33")
CYAN = HexColor("#9be7ff")
CARD = HexColor("#0c1d26")
LOSE = HexColor("#f25b65")
PAPER = HexColor("#f4efe4")
INK_DARK = HexColor("#142028")
MUTED_DARK = HexColor("#4d646c")
RULE = HexColor("#d7c9a8")
GOLD_DARK = HexColor("#8a6a00")
TEAL = HexColor("#0b6f7c")

W, H = A4
MARGIN_X = 18 * mm
MARGIN_TOP = 22 * mm
MARGIN_BOTTOM = 18 * mm


def register_fonts() -> None:
    pdfmetrics.registerFont(TTFont("KR", str(FONTS / "NotoSansKR-Regular.ttf")))
    pdfmetrics.registerFont(TTFont("KR-Bold", str(FONTS / "NotoSansKR-Bold.ttf")))
    pdfmetrics.registerFont(TTFont("KR-Black", str(FONTS / "NotoSansKR-Black.ttf")))


def rgb(hex_color: str) -> Color:
    return HexColor(hex_color)


def crop_pool(src: Path, dest: Path, top_ratio: float = 0.46) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    im = PILImage.open(src).convert("RGB")
    w, h = im.size
    cropped = im.crop((0, int(h * top_ratio), w, h))
    cropped.save(dest, "JPEG", quality=86, optimize=True)
    return dest


def fit_image(src: Path, dest: Path, max_w: int = 1600) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    im = PILImage.open(src).convert("RGB")
    if im.width > max_w:
        ratio = max_w / im.width
        im = im.resize((max_w, int(im.height * ratio)), PILImage.Resampling.LANCZOS)
    im.save(dest, "JPEG", quality=86, optimize=True)
    return dest


def prepare_images() -> dict[str, Path]:
    CACHE.mkdir(parents=True, exist_ok=True)
    return {
        "bar_a": fit_image(GAUNTLET / "bar/olympic-broadcast.jpg", CACHE / "bar-a.jpg"),
        "bar_b": fit_image(GAUNTLET / "bar/kart-juice.jpg", CACHE / "bar-b.jpg"),
        "w1": crop_pool(GAUNTLET / "wave-1.png", CACHE / "w1.jpg", 0.48),
        "w4": crop_pool(GAUNTLET / "wave-4.png", CACHE / "w4.jpg", 0.48),
        "w9": crop_pool(GAUNTLET / "wave-9.png", CACHE / "w9.jpg", 0.48),
        "w13": crop_pool(GAUNTLET / "wave-13.png", CACHE / "w13.jpg", 0.48),
        "final": crop_pool(GAUNTLET / "wave-final.png", CACHE / "final.jpg", 0.48),
        "cover": fit_image(GAUNTLET / "wave-final.png", CACHE / "cover.jpg", 1600),
    }


def styles() -> dict[str, ParagraphStyle]:
    return {
        "cover_kicker": ParagraphStyle(
            "cover_kicker",
            fontName="KR-Bold",
            fontSize=10,
            leading=14,
            textColor=GOLD,
            tracking=1.2,
        ),
        "cover_title": ParagraphStyle(
            "cover_title",
            fontName="KR-Black",
            fontSize=32,
            leading=40,
            textColor=INK,
        ),
        "cover_sub": ParagraphStyle(
            "cover_sub",
            fontName="KR",
            fontSize=12,
            leading=18,
            textColor=MUTED,
        ),
        "kicker": ParagraphStyle(
            "kicker",
            fontName="KR-Bold",
            fontSize=9,
            leading=13,
            textColor=TEAL,
            spaceBefore=2,
            spaceAfter=4,
        ),
        "h1": ParagraphStyle(
            "h1",
            fontName="KR-Black",
            fontSize=20,
            leading=26,
            textColor=INK_DARK,
            spaceAfter=8,
        ),
        "h2": ParagraphStyle(
            "h2",
            fontName="KR-Bold",
            fontSize=13.5,
            leading=19,
            textColor=INK_DARK,
            spaceBefore=12,
            spaceAfter=6,
        ),
        "body": ParagraphStyle(
            "body",
            fontName="KR",
            fontSize=10.2,
            leading=16.2,
            textColor=INK_DARK,
            alignment=TA_JUSTIFY,
            spaceAfter=7,
        ),
        "body_left": ParagraphStyle(
            "body_left",
            fontName="KR",
            fontSize=10.2,
            leading=16.2,
            textColor=INK_DARK,
            alignment=TA_LEFT,
            spaceAfter=7,
        ),
        "caption": ParagraphStyle(
            "caption",
            fontName="KR",
            fontSize=8.2,
            leading=12,
            textColor=MUTED_DARK,
            spaceBefore=3,
            spaceAfter=10,
        ),
        "quote": ParagraphStyle(
            "quote",
            fontName="KR",
            fontSize=10,
            leading=15.4,
            textColor=INK_DARK,
            leftIndent=10,
            rightIndent=6,
            spaceBefore=4,
            spaceAfter=8,
        ),
        "small": ParagraphStyle(
            "small",
            fontName="KR",
            fontSize=8.4,
            leading=12.4,
            textColor=MUTED_DARK,
            spaceAfter=4,
        ),
        "th": ParagraphStyle(
            "th",
            fontName="KR-Bold",
            fontSize=8.4,
            leading=12,
            textColor=INK_DARK,
        ),
        "td": ParagraphStyle(
            "td",
            fontName="KR",
            fontSize=8.2,
            leading=11.8,
            textColor=INK_DARK,
        ),
        "td_lose": ParagraphStyle(
            "td_lose",
            fontName="KR-Bold",
            fontSize=8.2,
            leading=11.8,
            textColor=HexColor("#9b2430"),
        ),
        "li": ParagraphStyle(
            "li",
            fontName="KR",
            fontSize=10.2,
            leading=15.6,
            textColor=INK_DARK,
        ),
        "footer": ParagraphStyle(
            "footer",
            fontName="KR",
            fontSize=8,
            leading=11,
            textColor=MUTED_DARK,
            alignment=TA_CENTER,
        ),
        "cover_meta": ParagraphStyle(
            "cover_meta",
            fontName="KR",
            fontSize=9,
            leading=13,
            textColor=MUTED,
        ),
    }


def paint_cover(canvas, doc) -> None:
    canvas.saveState()
    canvas.setFillColor(NAVY)
    canvas.rect(0, 0, W, H, fill=1, stroke=0)
    canvas.setFillColor(GOLD)
    canvas.rect(0, H - 6, W, 6, fill=1, stroke=0)
    canvas.setFillColor(HexColor("#041016"))
    canvas.rect(0, 0, W, 20 * mm, fill=1, stroke=0)
    canvas.setFillColor(LINE)
    canvas.rect(0, 20 * mm, W, 0.6, fill=1, stroke=0)
    canvas.setFillColor(MUTED)
    canvas.setFont("KR", 8)
    canvas.drawString(MARGIN_X, 8 * mm, "LaneSide  ·  발표 유인물")
    canvas.drawRightString(W - MARGIN_X, 8 * mm, "2026")
    canvas.restoreState()


def paint_body(canvas, doc) -> None:
    canvas.saveState()
    canvas.setFillColor(PAPER)
    canvas.rect(0, 0, W, H, fill=1, stroke=0)
    canvas.setFillColor(NAVY)
    canvas.rect(0, H - 11 * mm, W, 11 * mm, fill=1, stroke=0)
    canvas.setFillColor(GOLD)
    canvas.rect(0, H - 11 * mm, W, 1.4, fill=1, stroke=0)
    canvas.setFillColor(INK)
    canvas.setFont("KR", 8)
    canvas.drawString(MARGIN_X, H - 7.2 * mm, "건틀릿 루프  ·  자기 숙제를 채점하지 않는 방법")
    canvas.setFillColor(MUTED)
    canvas.drawRightString(W - MARGIN_X, H - 7.2 * mm, "LaneSide 꿀잼존")
    canvas.setFillColor(NAVY)
    canvas.rect(0, 0, W, 12 * mm, fill=1, stroke=0)
    canvas.setFillColor(MUTED)
    canvas.setFont("KR", 8)
    canvas.drawString(MARGIN_X, 5 * mm, "건틀릿 루프와 꿀잼존 이야기")
    canvas.setFillColor(GOLD)
    canvas.drawRightString(W - MARGIN_X, 5 * mm, str(doc.page))
    canvas.restoreState()


def img(path: Path, width: float) -> Image:
    im = PILImage.open(path)
    w, h = im.size
    height = width * h / w
    return Image(str(path), width=width, height=height)


def rule() -> HRFlowable:
    return HRFlowable(width="100%", thickness=0.6, color=RULE, spaceBefore=2, spaceAfter=10)


def card_table(rows, col_widths, style_cmds=None) -> Table:
    table = Table(rows, colWidths=col_widths)
    cmds = [
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("BACKGROUND", (0, 0), (-1, -1), HexColor("#fffdf7")),
        ("BOX", (0, 0), (-1, -1), 0.5, RULE),
        ("LINEBELOW", (0, 0), (-1, -2), 0.4, HexColor("#eadfca")),
    ]
    if style_cmds:
        cmds.extend(style_cmds)
    table.setStyle(TableStyle(cmds))
    return table


def build() -> None:
    register_fonts()
    pics = prepare_images()
    s = styles()
    content_w = W - 2 * MARGIN_X

    doc = BaseDocTemplate(
        str(OUT_PDF),
        pagesize=A4,
        title="건틀릿 루프 — 자기 숙제를 채점하지 않는 방법",
        author="LaneSide",
        subject="Gauntlet Loop handout with Fun Zone as one worked example",
        creator="LaneSide",
    )
    cover_frame = Frame(
        MARGIN_X,
        24 * mm,
        content_w,
        H - 46 * mm,
        id="cover",
        showBoundary=0,
    )
    body_frame = Frame(
        MARGIN_X,
        MARGIN_BOTTOM + 4 * mm,
        content_w,
        H - MARGIN_TOP - MARGIN_BOTTOM - 6 * mm,
        id="body",
        showBoundary=0,
    )
    doc.addPageTemplates(
        [
            PageTemplate(id="cover", frames=cover_frame, onPage=paint_cover),
            PageTemplate(id="body", frames=body_frame, onPage=paint_body),
        ]
    )

    story = []

    # --- Cover ---
    story.append(Paragraph("HANDOUT  ·  GAUNTLET LOOP", s["cover_kicker"]))
    story.append(Spacer(1, 10))
    story.append(Paragraph("자기 숙제를<br/>채점하지 않는 방법", s["cover_title"]))
    story.append(Spacer(1, 8))
    story.append(
        Paragraph(
            "건틀릿 루프가 무엇인지,<br/>"
            "그리고 꿀잼존 화면이 그 방법으로 어떻게 바뀌었는지.",
            s["cover_sub"],
        )
    )
    story.append(Spacer(1, 12))
    story.append(img(pics["cover"], content_w))
    story.append(Spacer(1, 8))
    fact_style = ParagraphStyle(
        "cover_fact",
        fontName="KR-Bold",
        fontSize=10,
        leading=14,
        textColor=INK,
        alignment=TA_CENTER,
    )
    fact_sub = ParagraphStyle(
        "cover_fact_sub",
        fontName="KR",
        fontSize=8,
        leading=11,
        textColor=MUTED,
        alignment=TA_CENTER,
    )
    facts = Table(
        [
            [
                Paragraph("방법", fact_style),
                Paragraph("한 번의 시도", fact_style),
                Paragraph("예시 문장", fact_style),
            ],
            [
                Paragraph("막대 + 별도 크리틱", fact_sub),
                Paragraph("13번 다시 그린 레이스", fact_sub),
                Paragraph("같은 방식을 쓸 때", fact_sub),
            ],
        ],
        colWidths=[content_w / 3.0] * 3,
    )
    facts.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ("LINEAFTER", (0, 0), (1, -1), 0.4, LINE),
    ]))
    story.append(facts)
    story.append(NextPageTemplate("body"))
    story.append(PageBreak())

    # --- 1. What you walk away with ---
    story.append(Paragraph("01  /  이 글에서 다루는 것", s["kicker"]))
    story.append(Paragraph("방법, 한 번의 시도, 예시 문장.", s["h1"]))
    story.append(rule())
    story.append(
        Paragraph(
            "건틀릿 루프는 에이전트와 함께 화면이나 글을 다듬는 방식입니다. "
            "만드는 쪽이 스스로 점수를 매기지 않고, 이미 존재하는 좋은 예시와 "
            "결과물을 나란히 놓아 비교합니다. 차이가 보이면 그중 가장 큰 것부터 고칩니다. "
            "이 과정을 여러 번 반복합니다.",
            s["body"],
        )
    )
    take_rows = [
        [
            Paragraph("<b>구성</b>", s["th"]),
            Paragraph("<b>내용</b>", s["th"]),
        ],
        [
            Paragraph("방법", s["td"]),
            Paragraph("목표, 실제 비교 대상(막대), 만드는 쪽과 따로 보는 채점자.", s["td"]),
        ],
        [
            Paragraph("시도", s["td"]),
            Paragraph("LaneSide 꿀잼존. 카메라로 수영해 25m 레이스를 하는 화면을 열세 번 다시 그렸습니다.", s["td"]),
        ],
        [
            Paragraph("예시", s["td"]),
            Paragraph("같은 방식을 쓸 때 자주 쓰는 문장을 마지막에 적어 두었습니다.", s["td"]),
        ],
    ]
    story.append(card_table(take_rows, [22 * mm, content_w - 22 * mm], [
        ("BACKGROUND", (0, 0), (-1, 0), HexColor("#efe6d2")),
        ("BACKGROUND", (0, 1), (0, -1), HexColor("#f7f1e4")),
    ]))
    story.append(Spacer(1, 6))
    story.append(
        Paragraph(
            "이름은 Matt Shumer가 2026년 7월에 붙였습니다. "
            "짧은 설명만 주고 Three.js 슈터를 여러 시간 동안 만들게 한 뒤, "
            "실제 콜 오브 듀티 화면과 나란히 비교하게 한 실험에서 나왔습니다. "
            "그 게임이 콜 오브 듀티를 이기지는 못했습니다. "
            "옆에 둔 예시의 역할은 이기게 하는 것이라기보다, "
            "“이 정도면 괜찮다”에서 일찍 멈추지 않게 하는 쪽에 가깝습니다.",
            s["body"],
        )
    )

    # --- 2. The loop ---
    story.append(Paragraph("02  /  루프가 도는 방식", s["kicker"]))
    story.append(Paragraph("비교할 수 있는 실제 기준을 옆에 둡니다.", s["h1"]))
    story.append(rule())
    steps = [
        "<b>목표와 막대.</b> 무엇을 만들지 정하고, 눈으로 대조할 수 있는 실제 예시를 옆에 둡니다. “멋지게” 같은 말은 비교하기 어렵습니다.",
        "<b>조각으로 나눔.</b> 일을 작은 단위로 나눕니다. 그 단위는 에이전트가 고르는 경우가 많습니다.",
        "<b>빌더가 만듦.</b> 만드는 쪽이 조각 하나를 고칩니다. 화면을 그리고, 실제로 돌아가는 결과를 남깁니다.",
        "<b>다른 쪽이 봄.</b> 채점하는 쪽은 만드는 과정의 설명을 보지 않습니다. 결과물과 예시를 나란히 놓고 어느 쪽이 나은지 고릅니다.",
        "<b>다시 고침.</b> 가장 큰 차이 하나를 다시 고칩니다. 횟수는 미리 정하지 않는 편이 많고, 만족하거나 시간이 끝나면 멈춥니다.",
    ]
    story.append(
        ListFlowable(
            [ListItem(Paragraph(item, s["li"]), leftIndent=12, bulletColor=TEAL) for item in steps],
            bulletType="1",
            start="1",
            leftIndent=16,
            spaceBefore=2,
            spaceAfter=8,
        )
    )
    story.append(
        Paragraph(
            "핵심은 만드는 쪽과 채점하는 쪽이 다르다는 점입니다. "
            "만든 사람은 자신이 왜 그렇게 했는지 잘 기억하고, 그 선택을 쉽게 설명합니다. "
            "그래서 채점은 다른 쪽이, 설명서가 아니라 결과물 자체를 보고 하는 편이 낫습니다.",
            s["body"],
        )
    )

    story.append(Paragraph("비교 대상이 갖추면 좋은 점", s["h2"]))
    bar_need = [
        [
            Paragraph("<b>조건</b>", s["th"]),
            Paragraph("<b>비교하기 쉬운 예</b>", s["th"]),
            Paragraph("<b>비교하기 어려운 예</b>", s["th"]),
        ],
        [
            Paragraph("이름 있음", s["td"]),
            Paragraph("특정 중계 화면, 특정 사이트의 특정 페이지", s["td"]),
            Paragraph("“프리미엄한 느낌”, “AAA 퀄리티”", s["td"]),
        ],
        [
            Paragraph("가져올 수 있음", s["td"]),
            Paragraph("사진, 링크, 실행해서 찍는 화면", s["td"]),
            Paragraph("머릿속 취향, 크리틱이 상상한 레퍼런스", s["td"]),
        ],
        [
            Paragraph("나란히 고를 수 있음", s["td"]),
            Paragraph("둘을 옆에 두고 “어느 쪽이 나은가”", s["td"]),
            Paragraph("10점 만점. 점수는 매 라운드 올라간다", s["td"]),
        ],
    ]
    story.append(card_table(bar_need, [32 * mm, (content_w - 32 * mm) / 2, (content_w - 32 * mm) / 2], [
        ("BACKGROUND", (0, 0), (-1, 0), HexColor("#efe6d2")),
    ]))
    story.append(Spacer(1, 8))
    story.append(
        Paragraph(
            "잘 안 되는 경우도 있습니다. 비교 대상이 흐리면 채점하는 쪽이 기준을 지어내기 쉽습니다. "
            "만드는 쪽이 스스로를 채점하면 점수가 조금씩 올라가는 경향이 있습니다. "
            "횟수를 미리 정해 두면, 아직 차이가 남아 있는데도 멈추게 됩니다. "
            "시간과 범위를 정해 두는 것도 이 방식의 일부입니다.",
            s["body"],
        )
    )

    # --- 3. Our one run ---
    story.append(CondPageBreak(70 * mm))
    story.append(Paragraph("03  /  한 번의 시도: 꿀잼존", s["kicker"]))
    story.append(Paragraph("목표 하나, 비교 대상 둘.", s["h1"]))
    story.append(rule())
    story.append(
        Paragraph(
            "꿀잼존은 LaneSide의 레이스 화면입니다. 카메라로 수영 자세를 재고, "
            "그 점수로 25m를 달립니다. 이번에 다듬은 부분은 그 안의 수영장 그림이었습니다. "
            "시작 버튼, 카메라, 결승 화면은 그대로 두었습니다. "
            "범위를 좁히면 채점하는 쪽이 어디를 보면 되는지 더 분명해집니다.",
            s["body"],
        )
    )

    brief_rows = [
        [
            Paragraph("<b>우리가 준 것</b>", s["th"]),
            Paragraph("<b>문장</b>", s["th"]),
        ],
        [
            Paragraph("목표", s["td"]),
            Paragraph(
                "25m 올림픽 결승 중계처럼 보이게. 브라우저 레이서의 속도감. 색칠한 진행 막대가 아니게.",
                s["td"],
            ),
        ],
        [
            Paragraph("막대 A", s["td"]),
            Paragraph("실제 수영 중계 스틸. 물, 로프, 바닥 T마크, 반쯤 잠긴 몸, 스플래시.", s["td"]),
        ],
        [
            Paragraph("막대 B", s["td"]),
            Paragraph("카트 레이서 스틸. 추적 카메라, 물보라, 속도, 대비.", s["td"]),
        ],
        [
            Paragraph("판정", s["td"]),
            Paragraph("둘을 나란히 놓고 어느 쪽이 나은지 고릅니다. 예시가 나으면 한 번 더 고칩니다.", s["td"]),
        ],
        [
            Paragraph("한도", s["td"]),
            Paragraph("대략 4시간. 횟수는 정해 두지 않았고, 시간이 끝나 멈췄습니다.", s["td"]),
        ],
    ]
    story.append(card_table(brief_rows, [28 * mm, content_w - 28 * mm], [
        ("BACKGROUND", (0, 0), (-1, 0), HexColor("#efe6d2")),
        ("BACKGROUND", (0, 1), (0, -1), HexColor("#f7f1e4")),
    ]))
    story.append(Spacer(1, 8))
    story.append(
        Paragraph(
            "비교 대상을 둘로 나눈 이유는 이렇습니다. "
            "중계 화면만 있으면 도표처럼 정돈된 그림에서 멈추기 쉽고, "
            "카트 화면만 있으면 반짝이는 효과에서 멈추기 쉽습니다. "
            "A는 수영장처럼 보이는지, B는 레이스처럼 움직이는지를 봅니다.",
            s["body"],
        )
    )
    bar_w = (content_w - 8) / 2
    bar_table = Table(
        [
            [img(pics["bar_a"], bar_w), img(pics["bar_b"], bar_w)],
            [
                Paragraph("A. 올림픽 중계 스틸 — 물 부피, 로프 원통, 바닥 T마크, 반쯤 잠긴 몸.", s["caption"]),
                Paragraph("B. 카트 레이서 — 추적감, 물보라, 반사, 속도.", s["caption"]),
            ],
        ],
        colWidths=[bar_w + 4, bar_w + 4],
    )
    bar_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, 0), 8),
        ("LEFTPADDING", (1, 0), (1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    story.append(bar_table)

    # --- 4. What changed ---
    story.append(CondPageBreak(110 * mm))
    story.append(Paragraph("04  /  화면이 바뀐 자리", s["kicker"]))
    story.append(Paragraph("매번, 가장 큰 차이 하나만 고쳤습니다.", s["h1"]))
    story.append(rule())
    story.append(
        Paragraph(
            "화면을 열세 번 다시 그렸습니다. "
            "사람이 “전체적으로 더 예쁘게”라고 말하지는 않았습니다. "
            "채점하는 쪽이 예시 옆에서 가장 큰 차이를 하나 고르면, 만드는 쪽이 그것만 고쳤습니다. "
            "열세 번 모두 예시 쪽이 더 낫다고 나왔습니다. "
            "이 방식에서는 그런 결과가 흔합니다. 차이가 남아 있는 한 다음 조각이 정해집니다.",
            s["body"],
        )
    )

    waves = [
        ("처음", "흰 판 위에 알약처럼 생긴 몸. 진행 막대처럼 읽힘."),
        ("물", "색, 깊이, 빛, 거품을 여러 번 칠함. 크리틱: 그래도 페인트 판."),
        ("선수", "킥과 팔을 넣음. 크리틱이 다시 물을 지목."),
        ("로프·마크", "점줄이 줄이 되고, 바닥 T가 굵어짐."),
        ("마침", "약 4시간 뒤에 멈췄습니다. 양쪽 예시 모두 우리 화면보다 낫다고 나왔습니다. 남은 차이는 여전히 물이었습니다."),
    ]
    wave_rows = [[
        Paragraph("<b>구간</b>", s["th"]),
        Paragraph("<b>무슨 일이 있었나</b>", s["th"]),
    ]]
    for piece, note in waves:
        wave_rows.append([
            Paragraph(piece, s["td"]),
            Paragraph(note, s["td"]),
        ])
    story.append(card_table(wave_rows, [28 * mm, content_w - 28 * mm], [
        ("BACKGROUND", (0, 0), (-1, 0), HexColor("#efe6d2")),
        ("BACKGROUND", (0, -1), (-1, -1), HexColor("#f3e4d8")),
    ]))
    story.append(Spacer(1, 8))
    story.append(
        Paragraph(
            "같은 중계 화면 안에서 수영장 그림만 바뀌었습니다. 로비와 카메라와 결승 화면은 그대로입니다.",
            s["body"],
        )
    )

    half = (content_w - 8) / 2
    compare = Table(
        [
            [img(pics["w1"], half), img(pics["final"], half)],
            [
                Paragraph("웨이브 1. 흰 판 + 캡슐. 크리틱: 마른 트랙 위 물고기.", s["caption"]),
                Paragraph("최종. 터콰이즈 풀, 밀집 로프, T밴드, 반잠수 몸.", s["caption"]),
            ],
        ],
        colWidths=[half + 4, half + 4],
    )
    compare.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (0, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    story.append(compare)

    mid = Table(
        [
            [img(pics["w4"], half), img(pics["w9"], half)],
            [
                Paragraph("웨이브 4. 물이 빛은 받지만 선수는 아직 알약.", s["caption"]),
                Paragraph("웨이브 9. 몸·킥·스플래시. 수면은 여전히 판.", s["caption"]),
            ],
        ],
        colWidths=[half + 4, half + 4],
    )
    mid.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (0, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))
    story.append(mid)

    # --- 5. What it taught ---
    story.append(CondPageBreak(95 * mm))
    story.append(Paragraph("05  /  이 한 판에서 보인 것", s["kicker"]))
    story.append(Paragraph("예시를 이기지는 못했습니다. 화면은 바뀌었습니다.", s["h1"]))
    story.append(rule())
    story.append(
        Paragraph(
            "올림픽 중계 쪽이 낫다고 나온 이유는, 물이 깊이가 있는 수면이라기보다 "
            "칠해 둔 면처럼 보였고, 몸이 물에 잠긴 선수라기보다 붙여 둔 그림처럼 보였기 때문입니다. "
            "카트 화면 쪽이 낫다고 나온 이유는, 속도감이나 젖은 반사, "
            "무게가 느껴지는 물보라가 적어 레이스가 멈춘 그림처럼 보였기 때문입니다.",
            s["body"],
        )
    )

    moved_rows = [
        [
            Paragraph("<b>13번 만에 생긴 것</b>", s["th"]),
            Paragraph("<b>끝까지 안 생긴 것</b>", s["th"]),
        ],
        [
            Paragraph("알약 몸 → 팔과 킥이 읽히는 선수", s["td"]),
            Paragraph("물을 통과해 보는 깊이", s["td"]),
        ],
        [
            Paragraph("띄엄띄엄 점 → 줄처럼 이어진 로프", s["td"]),
            Paragraph("질량 있는 스프레이, 속도감", s["td"]),
        ],
        [
            Paragraph("연필 낙서 → 물밑 T마크", s["td"]),
            Paragraph("낮 수영장 조명. 다음 구멍은 여전히 물", s["td"]),
        ],
    ]
    story.append(card_table(moved_rows, [content_w / 2, content_w / 2], [
        ("BACKGROUND", (0, 0), (-1, 0), HexColor("#efe6d2")),
    ]))
    story.append(Spacer(1, 8))
    story.append(
        Paragraph(
            "다음으로 손댄 부분은 채점 결과가 골랐습니다. "
            "물, 선수, 다시 물, 속도, 다시 선수, 로프, 바닥 마크 순이었습니다. "
            "Shumer의 실험도 콜 오브 듀티를 이기지 못한 채 멈췄습니다. "
            "기준이 높아도 물이 평평한 면처럼 보이는 문제는 끝까지 남았습니다. "
            "이 방식은 취향을 대신하기보다, 다음에 어디를 손볼지 고르는 데 가깝습니다.",
            s["body"],
        )
    )

    # --- 6. Tomorrow ---
    story.append(CondPageBreak(95 * mm))
    story.append(Paragraph("06  /  같은 방식을 쓸 때", s["kicker"]))
    story.append(Paragraph("흔히 준비하는 세 가지와, 예시 문장입니다.", s["h1"]))
    story.append(rule())
    todo = [
        "<b>목표 한 문장.</b> 화면이든 글이든, 무엇이 되면 끝인지 적어 둡니다.",
        "<b>비교 대상.</b> 지금 열어서 나란히 볼 수 있는 사진이나 링크. 이름이 있는 실제 예시입니다.",
        "<b>시간이나 범위.</b> 몇 시간 동안, 또는 어디까지만 손볼지입니다.",
    ]
    story.append(
        ListFlowable(
            [ListItem(Paragraph(item, s["li"]), leftIndent=12, bulletColor=TEAL) for item in todo],
            bulletType="1",
            start="1",
            leftIndent=16,
            spaceBefore=2,
            spaceAfter=8,
        )
    )
    story.append(
        Paragraph(
            "파일을 고치고 화면을 볼 수 있는 에이전트에서 쓰는 방식입니다. "
            "결과물을 열어 예시와 비교할 수 있을 때 잘 맞습니다. "
            "아래는 그때 자주 쓰는 문장의 예입니다.",
            s["body_left"],
        )
    )
    story.append(
        Paragraph(
            "이 목표를 건틀릿 루프로 진행해 주세요: [목표].<br/>"
            "비교 대상은 이것입니다: [사진 또는 링크]. 나란히 놓고 어느 쪽이 나은지 골라 주세요.<br/>"
            "일을 작은 조각으로 나누고, 조각마다 만드는 쪽과 "
            "그 과정을 모르는 채점자를 따로 두어 주세요. 채점자는 설명이 아니라 실제 결과물을 봅니다. "
            "가장 큰 차이 하나만 다시 고칩니다. 횟수는 정하지 않아도 됩니다. "
            "우리 쪽이 낫거나, 시간이 끝날 때까지 이어 주세요. 구체적인 구조는 에이전트가 정해도 됩니다.",
            s["quote"],
        )
    )
    story.append(
        Paragraph(
            "원문은 somethingbig.ai/gauntlet-loop 에 있습니다.",
            s["caption"],
        )
    )
    story.append(Spacer(1, 10))
    closer = [
        [
            Paragraph("<b>한 줄로 정리하면</b>", s["th"]),
        ],
        [
            Paragraph(
                "이미 있는 좋은 예시를 옆에 두고, 만드는 쪽과 채점하는 쪽을 나눕니다. "
                "가장 큰 차이부터 고치고, 횟수보다 시간과 범위를 정해 둡니다.",
                s["td"],
            ),
        ],
    ]
    story.append(card_table(closer, [content_w], [
        ("BACKGROUND", (0, 0), (-1, 0), HexColor("#efe6d2")),
    ]))

    doc.build(story)
    print(f"wrote {OUT_PDF}")


if __name__ == "__main__":
    build()
