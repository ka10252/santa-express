# 배경음악

- 곡: "Jingle Bells" — lNPLUSMUSIC, https://pixabay.com/music/christmas-jingle-bells-445113/
- 라이선스: Pixabay Content License (무료, 출처 표기 필요 없음). Content ID 등록 곡이라 SNS 영상에 넣으면 저작권 신고가 올 수 있음 → 홍보 영상은 음소거로.
- 아이폰은 코드로 볼륨을 못 바꿔서 파일 자체를 줄여 둠:

```
ffmpeg -i lnplusmusic-jingle-bells-445113.mp3 -af "volume=-9dB" -map_metadata -1 -ac 2 -b:a 128k web/public/audio/bgm.mp3
```

원본 평균 -15.5 dB → 결과 평균 -25 dB (최고 -8 dB), 약 2 MB.
