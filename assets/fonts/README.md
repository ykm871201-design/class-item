# 앱에 들어 있는 글꼴

모두 SIL Open Font License 1.1(OFL)이라 앱에 넣어 함께 배포할 수 있습니다. 저작권 표시와 라이선스 전문은 `licenses/`에 있습니다.
글꼴 파일만 따로 유료로 파는 것은 허용되지 않습니다.

| 글꼴 | 만든 곳 | 받은 곳 | 라이선스 |
|---|---|---|---|
| 프리텐다드 (Pretendard Variable) | 길형진 | npm `pretendard` 1.3.9 | `licenses/Pretendard-OFL.txt` |
| 나눔스퀘어라운드 | NAVER | hangeul.naver.com 웹폰트 묶음 | `licenses/NanumSquareRound-OFL.txt` |
| 고운돋움 | Yanghee Ryu | google/fonts `ofl/gowundodum` | `licenses/GowunDodum-OFL.txt` |
| 고운바탕 | Yanghee Ryu | google/fonts `ofl/gowunbatang` | `licenses/GowunBatang-OFL.txt` |
| 주아 | 우아한형제들 | google/fonts `ofl/jua` | `licenses/Jua-OFL.txt` |
| 도현 | 우아한형제들 | google/fonts `ofl/dohyeon` | `licenses/DoHyeon-OFL.txt` |
| 개구 | JIKJI | google/fonts `ofl/gaegu` | `licenses/Gaegu-OFL.txt` |

- 원본 TTF를 WOFF2로 압축만 했고 글자 모양·이름은 고치지 않았습니다 (프리텐다드는 제공된 WOFF2 그대로).
- 나눔스퀘어라운드·주아·도현·개구는 자주 쓰는 한글 약 2,400자만 들어 있습니다. 없는 글자(예: 뒴)는 프리텐다드로 나옵니다.
  나눔스퀘어라운드는 없는 글자가 빈칸으로 들어 있어 `src/renderer/fonts.css`의 `unicode-range`로 그 글자들을 뺐습니다.
