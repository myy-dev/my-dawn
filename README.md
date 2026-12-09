# my-dawn

새벽에 틀어두는 100개 장면입니다. 브라우저가 1920×1080 Canvas에 장면을 그립니다. 장면을 고른 뒤 **재생 길이 (초)**를 입력하면 그 시점에 멈춥니다. 칸이 비어 있으면 계속 반복됩니다. 파일에서 로컬 저장소를 지원하는 브라우저에서는 같은 위치에서 미리보기를 업데이트해도 장면별 재생 길이가 남습니다. 시간 설정 파일에서 장면의 기본 재생 길이를 바꾸면 새 기본값이 적용됩니다.

| 분류 | 장면 |
| --- | --- |
| 기존 10편 | 01–10 |
| 실내 | 11–25 |
| 물가 | 26–40 |
| 숲과 정원 | 41–55 |
| 밤하늘 | 56–70 |
| 도시와 교통 | 71–85 |
| 날씨와 전원 | 86–100 |

## 길이와 장면 편집

`timeline.json`에 장면별 설정이 있습니다.

| 설정 | 의미 |
| --- | --- |
| `durationSeconds` | 총 재생 시간. 예를 들어 `3600`이면 한 시간, `null`이면 계속 반복합니다. |
| `cycleSeconds` | 비나 물결 같은 화면 속 움직임이 한 바퀴 도는 시간입니다. |
| `loopSeconds` | (맨 위, 모든 장면 공통) 짧게 반복되는 환경음 한 루프의 길이(24초)입니다. `ambience.py`, `build_audio.py`, `tools/export.cjs`가 모두 이 값을 읽습니다. |

장면 100편은 모두 `sources/`에 있습니다. 장면 함수는 반복 주기의 진행도인 `phase`를 받아 한 프레임을 그립니다. 환경음은 `assets/audio/`의 음원(대부분 24초 WAV, 불꽃은 30분 m4a)을 반복하고 `assets/stills/`의 JPEG는 목록에서 사용합니다.

압축을 푼 폴더에서 다음 명령으로 미리보기를 만들 수 있습니다. 처음 한 번은 `npm install`로 three.js와 esbuild를 설치해야 합니다.

```sh
npm install
python3 build_preview.py
```

생성된 `my-dawn-preview.html`을 브라우저에서 열면 됩니다. 환경음을 바꾸려면 `ambience.py`를 편집하고 NumPy가 설치된 Python에서 `python3 build_audio.py`로 음원을 다시 생성한 뒤 미리보기를 다시 만들면 됩니다. 불꽃 장면(10)은 24초 루프가 아니라 30분 동안 반복 없이 이어지는 쇼라서, 소리도 `sources/10.cjs`의 불꽃 일정을 읽어 30분짜리로 만들고 ffmpeg로 `assets/audio/fireworks.m4a`에 압축합니다.

장면 파일이 함께 쓰는 코드는 `lib/`에 있습니다. `lib/paint.cjs`는 그리기 도구(노이즈, 별, 물결, 다각형 채우기 `fill`, 세로 그라데이션 `vertical`, 3D 점을 화면 좌표로 바꾸는 `screenOf` 등), `lib/stage.cjs`는 three.js 3D 무대, `lib/finish.cjs`는 모든 장면에 마지막으로 입히는 렌즈·번짐·비네트·픽셀 아트 처리입니다. `lib/`에 파일을 새로 만들면 `build_preview.py`의 `SHARED`에 등록해야 미리보기 페이지에서 불러올 수 있습니다.

## 장면 검사

`tools/labserver.py`로 저장소를 띄운 뒤(`python3 tools/labserver.py . 8766`), 만든 미리보기 페이지(`http://localhost:8766/my-dawn-preview.html`)의 브라우저 콘솔에서 `tools/lab.js`를 불러오면 `window.lab`에 검사 도구가 생깁니다. 결과 이미지는 `review/lab/`에 저장됩니다.

```js
const s = document.createElement('script'); s.src = '/tools/lab.js'; document.head.append(s);
const report = await lab.audit(['10']);      // 오류, 루프 이음매, 느린 프레임, 매번 다르게 그려지는지 검사
await lab.putJson(report, 'audit-10');
await lab.stills(['10']);                     // 목록용 스틸 이미지
```

저장한 검사 결과는 `python3 tools/check_audit.py review/lab/audit-10.json`으로 확인합니다. 실패 항목이 있으면 0이 아닌 값으로 끝납니다.

## 영상 출력

장면 하나를 유튜브에 올릴 MP4로 만듭니다. 미리보기와 같은 코드로 한 루프를 헤드리스 Chrome에서 프레임마다 그려 4K(픽셀을 2배로 키워 픽셀 아트가 번지지 않게)·30fps·H.264로 인코딩하고, 소리(완성본에서는 AAC 192k로 한 번만 압축)와 함께 원하는 길이만큼 반복합니다. Google Chrome(다른 위치면 `CHROME=<경로>`), ffmpeg, python3, `npm install`로 받는 esbuild, 불꽃처럼 긴 소리를 다시 만드는 장면에는 uv가 필요합니다.

```sh
node tools/export.cjs 10 --hours 8 --extra 4
```

`renders/<장면>/`에 한 루프 영상 `cycle.mp4`, 소리 `sound.wav`, 섬네일 `thumbnail.jpg`(1280×720), 완성본 `<장면>-<시간>h.mp4`(`--extra 4`면 `10-8h4s.mp4`)가 생깁니다. 소리는 마지막 2초 동안 줄어들며 끝납니다. 장면이나 인코딩 설정이 그대로면 한 루프는 다시 그리지 않고 재사용합니다. `--frames 300`을 붙이면 루프 앞부분 300프레임만 `trial.mp4`로 빠르게 시험 출력합니다. `--extra 4`는 길이에 4초를 더합니다(8시간 4초처럼 딱 떨어지지 않게). `--jobs`(동시에 그릴 조각 수. 조각 하나에 메모리가 약 3GB 들어서, 기본값은 6·코어 수·메모리에 맞는 수 중 가장 작은 값이고 코어 수를 넘을 수 없음), `--crf`(기본 18), `--preset`(기본 medium), `--fps`(기본 30)도 바꿀 수 있고, 길이는 `--hours`(기본 8)로 정합니다.

디스크 공간이 넉넉해야 합니다. 불꽃 장면 8시간 4초 영상은 약 11GB이고, 한 루프 영상이 약 0.6GB입니다. 다른 장면이나 빠른 preset은 훨씬 커질 수 있습니다(ultrafast로 1시간이면 십수 GB). 다시 출력하면 새 파일이 다 만들어질 때까지 이전 파일을 지우지 않으므로 잠시 두 배의 공간이 필요하고, 한 루프를 다시 그릴 때는 조각 파일까지 루프 영상의 약 세 배가 필요합니다(조각 파일은 출력이 끝날 때까지 시스템 디스크의 임시 폴더에 있습니다). 한 루프는 조각이 정확히 이어지도록 CPU로 그려서, 불꽃 장면 30분 루프에 약 20분이 걸립니다. 출력이 강제로 끊겨 `renders/<장면>/.export.lock`이 남아도 다음 실행이 알아서 정리하지만, "이미 출력 중"이라고 나오는데 실제로는 출력 중이 아니면 그 파일을 지우면 됩니다(잠금을 잡지 못했다고 나오면 메시지가 알려주는 `.export.lock.gate`를 지웁니다).
