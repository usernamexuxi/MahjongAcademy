/** 패 이름(ko.tile)과 패 그림(glyphs)이 같은 글자를 쓰도록 한자는 여기 한 곳에만 둔다. */
export const HANJA_NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'] as const

/** 수패 무늬 순서는 엔진 kind 순서(만·통·삭)와 같다. */
export const SUIT_HANJA = ['萬', '筒', '索'] as const

/** 자패 순서는 엔진 kind 27~33(동남서북백발중)과 같다. */
export const HONOR_HANJA = ['東', '南', '西', '北', '白', '發', '中'] as const
