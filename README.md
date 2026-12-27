# 9히어로즈 디펜스: 비호

'9히어로즈 디펜스'에서 영감을 받은 비공식 팬게임입니다. 1~9코스트 영웅에 10코스트 신규 영웅 **비호(飛虎)** 를 더했습니다.
Vite + TypeScript + HTML5 Canvas 2D로 만들었고, 런타임 의존성은 없습니다.

플레이: https://blackhsw00-commits.github.io/9heroes-defence-fan/

## 조작

| 동작 | 마우스/터치 | 키보드 |
| --- | --- | --- |
| 영웅 소환 | 하단 카드 | `1`~`9`, `0`(비호) |
| 일시정지 | 일시정지 버튼 | `Space` / `P` / `Esc` |
| 소리 | 스피커 버튼 | `M` |
| 전장 둘러보기(좁은 화면) | 전장 드래그, 미니맵 터치 | |

`치트` 버튼은 테스트용입니다. 켜져 있는 동안 코스트가 10으로 유지되고 쿨타임이 사라집니다.

## 개발

```bash
npm ci
npm run dev      # 개발 서버
npm run build    # 타입 검사 + 프로덕션 빌드
```

## 구조

```
src/data/      영웅·적·웨이브·전역 수치 (밸런스는 여기만 수정)
src/engine/    게임 루프, 전투 시뮬레이션(World), 렌더러, 카메라, 화면 대응, 입력
src/entities/  유닛, 비호 상태 머신, 투사체, 성, 캐릭터 그리기
src/ui/        HUD, 카드 바, 모달
src/utils/     효과음(Web Audio), 수학, 저장
```

`main` 브랜치에 푸시하면 GitHub Actions가 GitHub Pages로 배포합니다. 저장소 Settings → Pages의 Source가 **GitHub Actions**여야 합니다.
