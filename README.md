# Yesterday-weather

A simple weather app that tells you how today feels **compared to yesterday**.
Instead of "12°C", it says "3° colder than yesterday". 

어제와 비교해서 오늘 날씨를 알려주는 간단한 앱이에요.
"오늘 12도"보다 "어제보다 3도 낮아요"가 더 바로 와닿으니까요.

## Features

- Compares today's temperature with the same hour yesterday
- Compares humidity (more humid / less humid / about the same)
- Plain-language sentences in Korean
- Switch between major Korean cities (Seoul, Busan, Daegu, Incheon, Gwangju, Daejeon, Jeju)
- Current locations support

## Run it

1. Open [snack.expo.dev](https://snack.expo.dev)
2. Replace the contents of `App.js` with this repository's `App.js`
3. Scan the QR code with the Expo Go app on your phone
This app uses `expo-location` and `expo-linear-gradient`. In Snack, add both as dependencies.

## Data

Weather data from [Open-Meteo](https://open-meteo.com/).

## Roadmap

- [ ] What-to-wear hint ("Bring a jacket")
- [x] More cities and current-location support
- [ ] Home screen widget
- [ ] Morning notification

## Contributing

Issues and pull requests are welcome. 
이슈와 PR은 언제나 환영해요.

## License

MIT
