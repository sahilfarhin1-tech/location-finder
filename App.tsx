import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Place = {
  title: string;
  subtitle: string;
  latitude: number;
  longitude: number;
};

export default function App() {
  const [query, setQuery] = useState('');
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [canOpenSettings, setCanOpenSettings] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    findMyLocation();
  }, []);

  async function findMyLocation() {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError('');
    setCanOpenSettings(false);

    try {
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission is required to find your position.');
        setCanOpenSettings(!canAskAgain);
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = position.coords;
      let address: Location.LocationGeocodedAddress | undefined;
      try {
        [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
      } catch {
        address = undefined;
      }
      if (currentRequest !== requestId.current) return;
      setPlace({
        title: [address?.name, address?.street].filter(Boolean).join(' ') || 'Your location',
        subtitle: [
          address?.city,
          address?.region,
          address?.postalCode,
          address?.country,
        ]
          .filter(Boolean)
          .join(', '),
        latitude,
        longitude,
      });
      setQuery('');
    } catch {
      if (currentRequest === requestId.current) {
        setError('We could not access your current location.');
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }

  async function searchPlace() {
    const searchText = query.trim();
    if (!searchText) {
      setError('Enter a place or address to search.');
      return;
    }

    const currentRequest = ++requestId.current;
    Keyboard.dismiss();
    setLoading(true);
    setError('');
    setCanOpenSettings(false);

    try {
      const results = await Location.geocodeAsync(searchText);
      if (!results.length) {
        setError('No matching location was found.');
        return;
      }

      const result = results[0];
      let address: Location.LocationGeocodedAddress | undefined;
      try {
        [address] = await Location.reverseGeocodeAsync(result);
      } catch {
        address = undefined;
      }
      if (currentRequest !== requestId.current) return;
      setPlace({
        title: [address?.name, address?.street].filter(Boolean).join(' ') || searchText,
        subtitle: [
          address?.city,
          address?.region,
          address?.postalCode,
          address?.country,
        ]
          .filter(Boolean)
          .join(', ') || searchText,
        latitude: result.latitude,
        longitude: result.longitude,
      });
    } catch {
      if (currentRequest === requestId.current) {
        setError('Location search is unavailable right now.');
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }

  function openSettings() {
    Linking.openSettings();
  }

  function openInMaps() {
    if (!place) return;
    const label = encodeURIComponent(place.title);
    const url =
      Platform.OS === 'ios'
        ? `http://maps.apple.com/?ll=${place.latitude},${place.longitude}&q=${label}`
        : `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;
    Linking.openURL(url);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.brand}>PINPOINT</Text>
          <Text style={styles.heading}>Where do you want to go?</Text>
        </View>

        <View style={styles.searchCard}>
          <View style={styles.searchRow}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={searchPlace}
              editable={!loading}
              placeholder="Search a place or address"
              placeholderTextColor="#8D96A4"
              returnKeyType="search"
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              onPress={searchPlace}
              disabled={loading}
              style={({ pressed }) => [
                styles.searchButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.searchButtonText}>Search</Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={findMyLocation}
            disabled={loading}
            style={({ pressed }) => [
              styles.locationButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.locationIcon}>⌖</Text>
            <Text style={styles.locationButtonText}>Use my current location</Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.statusCard}>
            <ActivityIndicator color="#C8FF32" />
            <Text style={styles.statusText}>Finding location...</Text>
          </View>
        ) : error ? (
          <View style={styles.statusCard}>
            <Text style={styles.errorText}>{error}</Text>
            {canOpenSettings ? (
              <Pressable
                accessibilityRole="button"
                onPress={openSettings}
                style={({ pressed }) => [
                  styles.settingsButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.settingsButtonText}>Open Settings</Text>
              </Pressable>
            ) : null}
          </View>
        ) : place ? (
          <View style={styles.resultCard}>
            <View style={styles.resultTop}>
              <View style={styles.pinBadge}>
                <Text style={styles.pinText}>●</Text>
              </View>
              <View style={styles.resultCopy}>
                <Text style={styles.resultTitle}>{place.title}</Text>
                <Text style={styles.resultSubtitle}>{place.subtitle}</Text>
              </View>
            </View>

            <View style={styles.coordinates}>
              <View>
                <Text style={styles.coordinateLabel}>LATITUDE</Text>
                <Text style={styles.coordinateValue}>{place.latitude.toFixed(5)}</Text>
              </View>
              <View>
                <Text style={styles.coordinateLabel}>LONGITUDE</Text>
                <Text style={styles.coordinateValue}>{place.longitude.toFixed(5)}</Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={openInMaps}
              style={({ pressed }) => [
                styles.mapsButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.mapsButtonText}>Open in Maps</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#10131A',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 28,
  },
  brand: {
    color: '#C8FF32',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 3,
    marginBottom: 14,
  },
  heading: {
    color: '#F7F8FA',
    fontSize: 40,
    lineHeight: 46,
    fontWeight: '800',
    maxWidth: 330,
  },
  searchCard: {
    backgroundColor: '#1A1F29',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#29303C',
    padding: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 58,
    color: '#F7F8FA',
    backgroundColor: '#10131A',
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  searchButton: {
    height: 58,
    borderRadius: 16,
    backgroundColor: '#C8FF32',
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  searchButtonText: {
    color: '#10131A',
    fontSize: 15,
    fontWeight: '800',
  },
  locationButton: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationIcon: {
    color: '#C8FF32',
    fontSize: 24,
    marginRight: 8,
  },
  locationButtonText: {
    color: '#DCE1EA',
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
  statusCard: {
    minHeight: 100,
    borderRadius: 24,
    backgroundColor: '#1A1F29',
    borderWidth: 1,
    borderColor: '#29303C',
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  statusText: {
    color: '#DCE1EA',
    marginTop: 10,
  },
  errorText: {
    color: '#FFB4A8',
    textAlign: 'center',
  },
  settingsButton: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#C8FF32',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    paddingHorizontal: 18,
  },
  settingsButtonText: {
    color: '#10131A',
    fontSize: 14,
    fontWeight: '900',
  },
  resultCard: {
    borderRadius: 24,
    backgroundColor: '#1A1F29',
    borderWidth: 1,
    borderColor: '#29303C',
    marginTop: 18,
    padding: 20,
  },
  resultTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pinBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#C8FF32',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinText: {
    color: '#10131A',
    fontSize: 17,
  },
  resultCopy: {
    flex: 1,
    marginLeft: 14,
  },
  resultTitle: {
    color: '#F7F8FA',
    fontSize: 18,
    fontWeight: '800',
  },
  resultSubtitle: {
    color: '#AAB2BF',
    marginTop: 5,
  },
  coordinates: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#29303C',
    marginTop: 20,
    paddingTop: 18,
  },
  coordinateLabel: {
    color: '#7F8997',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  coordinateValue: {
    color: '#F7F8FA',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
  },
  mapsButton: {
    height: 54,
    borderRadius: 16,
    backgroundColor: '#C8FF32',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  mapsButtonText: {
    color: '#10131A',
    fontSize: 16,
    fontWeight: '900',
  },
});
