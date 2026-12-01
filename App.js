import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  ImageBackground,
  TouchableOpacity,
} from 'react-native';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';

// 날씨별 배경. image에 이미지 주소를 넣으면 사진 배경으로 바뀌어요.
const THEMES = {
  clear: { colors: ['#3d8bff', '#9fd3ff'], image: '' },
  night: { colors: ['#0b1d3a', '#25457a'], image: '' },
  cloud: { colors: ['#6f7f8f', '#b4bfca'], image: '' },
  fog: { colors: ['#8c97a3', '#c9d0d7'], image: '' },
  rain: { colors: ['#34465a', '#6a8096'], image: '' },
  snow: { colors: ['#6f8fb0', '#bcd0e3'], image: '' },
  storm: { colors: ['#262a36', '#505870'], image: '' },
};

// 날씨 코드 → 이모지, 설명, 배경
function wmo(code, isDay = 1) {
  if (code === 0) return isDay ? { e: '☀️', t: '맑음', th: 'clear' } : { e: '🌙', t: '맑음', th: 'night' };
  if (code <= 2) return { e: '🌤️', t: '구름 조금', th: isDay ? 'clear' : 'night' };
  if (code === 3) return { e: '☁️', t: '흐림', th: 'cloud' };
  if (code <= 48) return { e: '🌫️', t: '안개', th: 'fog' };
  if (code <= 57) return { e: '🌦️', t: '이슬비', th: 'rain' };
  if (code <= 67) return { e: '🌧️', t: '비', th: 'rain' };
  if (code <= 77) return { e: '❄️', t: '눈', th: 'snow' };
  if (code <= 82) return { e: '🌧️', t: '소나기', th: 'rain' };
  if (code <= 86) return { e: '🌨️', t: '눈', th: 'snow' };
  return { e: '⛈️', t: '뇌우', th: 'storm' };
}

function outfit(t) {
  if (t <= 0) return '두꺼운 패딩이 필요해요';
  if (t <= 9) return '코트나 두꺼운 겉옷을 챙기세요';
  if (t <= 16) return '가디건이나 자켓을 챙기세요';
  if (t <= 22) return '얇은 겉옷이 있으면 좋아요';
  if (t <= 27) return '반팔로 충분해요';
  return '시원하게 입으세요';
}

// 동 이름 찾기 (기기 → 실패하면 OpenStreetMap)
async function getPlaceName(lat, lon) {
  try {
    const r = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
    const a = r && r[0];
    if (a && a.district) {
      const gu = a.subregion || a.city || '';
      return gu ? `${gu} ${a.district}` : a.district;
    }
  } catch (e) {}
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=ko&lat=${lat}&lon=${lon}`,
      { headers: { 'User-Agent': 'Yesterday-weather-app' } }
    );
    const j = await res.json();
    const ad = j.address || {};
    const dong = ad.suburb || ad.neighbourhood || ad.quarter || ad.village || ad.town;
    const gu = ad.city_district || ad.borough || ad.county || ad.city || '';
    if (dong) return gu ? `${gu} ${dong}` : dong;
    if (gu) return gu;
  } catch (e) {}
  return '내 위치';
}

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const ROW = 52;
const PAST = 7;

function Bg({ theme, children }) {
  if (theme.image) {
    return (
      <ImageBackground source={{ uri: theme.image }} style={styles.flex} resizeMode="cover">
        <View style={[styles.flex, { backgroundColor: 'rgba(0,0,0,0.25)' }]}>{children}</View>
      </ImageBackground>
    );
  }
  return (
    <LinearGradient colors={theme.colors} style={styles.flex}>
      {children}
    </LinearGradient>
  );
}

export default function App() {
  const [place, setPlace] = useState('');
  const [info, setInfo] = useState(null);
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState('');
  const scrollRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    setNotice('');

    let lat = 37.5665;
    let lon = 126.978;
    let name = '서울';

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        lat = pos.coords.latitude;
        lon = pos.coords.longitude;
        name = await getPlaceName(lat, lon);
      } else {
        setNotice('위치 권한이 없어 서울 기준으로 보여드려요');
      }
    } catch (e) {
      setNotice('위치를 확인하지 못해 서울 기준으로 보여드려요');
    }

    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        '&current=temperature_2m,relative_humidity_2m,weather_code,is_day' +
        '&hourly=temperature_2m,relative_humidity_2m' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
        `&past_days=${PAST}&forecast_days=10&timezone=Asia%2FSeoul`;
      const j = await (await fetch(url)).json();

      const cur = j.current;
      const hi = j.hourly.time.indexOf(cur.time.slice(0, 13) + ':00');
      const dT = hi >= 24 ? Math.round(cur.temperature_2m - j.hourly.temperature_2m[hi - 24]) : 0;
      const dH = hi >= 24 ? Math.round(cur.relative_humidity_2m - j.hourly.relative_humidity_2m[hi - 24]) : 0;
      const t = Math.round(cur.temperature_2m);

      const main =
        Math.abs(dT) <= 1
          ? '어제와 비슷한 기온이에요'
          : `어제보다 ${Math.abs(dT)}도 ${dT > 0 ? '높아요' : '낮아요'}`;
      const sub =
        Math.abs(dH) <= 5
          ? '습도는 어제와 비슷해요'
          : `습도는 어제보다 ${dH > 0 ? '높아요' : '낮아요'}`;
      let hint = outfit(t);
      if (dT <= -4) hint += ' (어제보다 쌀쌀하니 한 겹 더!)';
      if (dT >= 4) hint += ' (어제보다 따뜻하니 한 겹 덜!)';

      const w = wmo(cur.weather_code, cur.is_day);

      const list = j.daily.time.map((d, i) => {
        const dt = new Date(d + 'T00:00:00');
        let label = `${dt.getMonth() + 1}/${dt.getDate()} (${DAYS[dt.getDay()]})`;
        if (i === PAST - 1) label = '어제';
        if (i === PAST) label = '오늘';
        if (i === PAST + 1) label = '내일';
        return {
          label,
          past: i < PAST,
          today: i === PAST,
          emoji: wmo(j.daily.weather_code[i]).e,
          min: Math.round(j.daily.temperature_2m_min[i]),
          max: Math.round(j.daily.temperature_2m_max[i]),
          rain: j.daily.precipitation_probability_max[i],
        };
      });

      setPlace(name);
      setInfo({ t, main, sub, hint, w });
      setDays(list);
    } catch (e) {
      setError(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const theme = info ? THEMES[info.w.th] : THEMES.cloud;

  return (
    <Bg theme={theme}>
      <View style={styles.wrap}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.small}>내 위치의 날씨를 불러오는 중...</Text>
          </View>
        ) : error || !info ? (
          <View style={styles.center}>
            <Text style={styles.sub}>날씨를 불러오지 못했어요</Text>
            <TouchableOpacity style={styles.btn} onPress={load}>
              <Text style={styles.btnText}>다시 시도</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.head}>
              <Text style={styles.place}>📍 {place}</Text>
              {notice ? <Text style={styles.small}>{notice}</Text> : null}
              <Text style={styles.big}>
                {info.w.e} {info.t}°
              </Text>
              <Text style={styles.small}>{info.w.t}</Text>
              <Text style={styles.main}>{info.main}</Text>
              <Text style={styles.sub}>{info.sub}</Text>
              <View style={styles.hintBox}>
                <Text style={styles.hintText}>👕 {info.hint}</Text>
              </View>
            </View>

            <View style={styles.card}>
              <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                onContentSizeChange={() =>
                  scrollRef.current && scrollRef.current.scrollTo({ y: (PAST - 1) * ROW, animated: false })
                }
              >
                {days.map((d, i) => (
                  <View
                    key={i}
                    style={[styles.row, d.today && styles.rowToday, d.past && { opacity: 0.6 }]}
                  >
                    <Text style={[styles.dLabel, d.today && styles.bold]}>{d.label}</Text>
                    <Text style={styles.dEmoji}>{d.emoji}</Text>
                    <Text style={styles.dRain}>{d.rain != null ? `💧${d.rain}%` : ''}</Text>
                    <Text style={styles.dTemp}>
                      {d.min}° / <Text style={styles.bold}>{d.max}°</Text>
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          </>
        )}
      </View>
    </Bg>
  );
}

const shadow = {
  textShadowColor: 'rgba(0,0,0,0.35)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 4,
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { flex: 1, paddingTop: 60, paddingHorizontal: 16, paddingBottom: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  head: { alignItems: 'center', marginBottom: 16 },
  place: { fontSize: 20, color: '#fff', fontWeight: '600', ...shadow },
  big: { fontSize: 56, color: '#fff', fontWeight: 'bold', marginTop: 4, ...shadow },
  main: { fontSize: 26, color: '#fff', fontWeight: 'bold', marginTop: 8, textAlign: 'center', ...shadow },
  sub: { fontSize: 17, color: '#fff', marginTop: 6, textAlign: 'center', ...shadow },
  small: { fontSize: 14, color: '#fff', marginTop: 4, textAlign: 'center', ...shadow },
  hintBox: {
    marginTop: 14,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  hintText: { fontSize: 15, color: '#223', textAlign: 'center' },
  card: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: 20,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  row: { height: ROW, flexDirection: 'row', alignItems: 'center' },
  rowToday: { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 12 },
  dLabel: { width: 82, fontSize: 15, color: '#fff', paddingLeft: 6 },
  dEmoji: { width: 40, fontSize: 22, textAlign: 'center' },
  dRain: { flex: 1, fontSize: 13, color: '#dbe9ff', textAlign: 'center' },
  dTemp: { width: 90, fontSize: 15, color: '#fff', textAlign: 'right', paddingRight: 6 },
  bold: { fontWeight: 'bold' },
  btn: { marginTop: 16, backgroundColor: '#fff', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20 },
  btnText: { fontSize: 16, color: '#223', fontWeight: '600' },
});
