#!/usr/bin/env python3
"""소개 사이트(site/) 제목에 쓰는 고운바탕 Bold를 줄여서 만든다.

앱 번들(public/studio/fonts)의 원본은 437KB라 제목 한 줄에 쓰기에는 무겁다.
KS X 1001 완성형 한글 2,350자와 ASCII·자주 쓰는 문장 부호만 남겨 site/assets/fonts에 쓴다.
고운바탕은 SIL OFL 1.1이고 Reserved Font Name이 없어 서브셋을 같은 이름으로 배포할 수 있다.
(본문 글꼴 Pretendard는 Reserved Font Name이 있어 직접 줄이지 않고 공식 CDN 배포본을 쓴다.)

필요: pip install fonttools brotli
실행: python3 scripts/subset-site-fonts.py
"""
from pathlib import Path

from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "studio" / "fonts" / "GowunBatang-Bold.woff2"
DST = ROOT / "site" / "assets" / "fonts" / "GowunBatang-Bold.subset.woff2"


def ksx1001_hangul() -> str:
    chars = []
    for lead in range(0xB0, 0xC9):
        for trail in range(0xA1, 0xFF):
            try:
                chars.append(bytes([lead, trail]).decode("euc-kr"))
            except UnicodeDecodeError:
                pass
    return "".join(chars)


def charset() -> str:
    ascii_ = "".join(chr(c) for c in range(0x20, 0x7F))
    extra = "·…‘’“”–—×©「」『』《》〈〉ㆍ"
    return ascii_ + extra + ksx1001_hangul()


def main() -> None:
    DST.parent.mkdir(parents=True, exist_ok=True)
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    font = subset.load_font(str(SRC), options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=charset())
    subsetter.subset(font)
    subset.save_font(font, str(DST), options)
    print(f"{DST.relative_to(ROOT)}  {SRC.stat().st_size // 1024}KB -> {DST.stat().st_size // 1024}KB")


if __name__ == "__main__":
    main()
