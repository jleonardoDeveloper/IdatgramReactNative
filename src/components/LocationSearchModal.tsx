/**
 * Modal de búsqueda de ubicación usando Nominatim (OpenStreetMap)
 * No requiere API key. Permite buscar lugares y direcciones.
 */

import React, { useState, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

interface NominatimResult {
  place_id: number;
  display_name: string;
  name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    country?: string;
    state?: string;
  };
}

interface LocationSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (location: string) => void;
  initialValue?: string;
}

const formatDisplayName = (result: NominatimResult): string => {
  // Build a short friendly label: "Name, City, Country" or fallback to display_name truncated
  const parts: string[] = [];
  if (result.name) parts.push(result.name);
  const city =
    result.address?.city ||
    result.address?.town ||
    result.address?.village;
  if (city && city !== result.name) parts.push(city);
  if (result.address?.country) parts.push(result.address.country);
  if (parts.length > 0) return parts.join(', ');
  // Fallback: truncate long display_name at second comma
  const segments = result.display_name.split(',');
  return segments.slice(0, 3).join(',').trim();
};

const LocationSearchModal: React.FC<LocationSearchModalProps> = ({
  visible,
  onClose,
  onSelect,
  initialValue = '',
}) => {
  const [query, setQuery] = useState(initialValue);
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = async (text: string) => {
    if (text.trim().length < 2) {
      setResults([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(text.trim())}&format=json&addressdetails=1&limit=10`;
      const response = await fetch(url, {
        headers: {
          'Accept-Language': 'es,en',
          'User-Agent': 'IdatgramApp/1.0',
        },
      });
      if (!response.ok) throw new Error('Error de red');
      const data: NominatimResult[] = await response.json();
      setResults(data);
    } catch {
      setError('No se pudo conectar. Comprueba tu conexión.');
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangeText = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(text), 500);
  };

  const handleSelect = (result: NominatimResult) => {
    const label = formatDisplayName(result);
    onSelect(label);
    handleClose();
  };

  const handleClose = () => {
    setQuery(initialValue);
    setResults([]);
    setError(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView style={styles.container} edges={['top']}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Ubicación</Text>
            <View style={styles.cancelBtn} />
          </View>

          {/* Search bar */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color="#8e8e8e" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar lugar o dirección..."
              placeholderTextColor="#8e8e8e"
              value={query}
              onChangeText={handleChangeText}
              autoFocus
              returnKeyType="search"
              onSubmitEditing={() => {
                if (debounceRef.current) clearTimeout(debounceRef.current);
                search(query);
              }}
              clearButtonMode="while-editing"
            />
            {isLoading && (
              <ActivityIndicator size="small" color="#8e8e8e" style={styles.spinner} />
            )}
          </View>

          {/* Error */}
          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : null}

          {/* Results list */}
          <FlatList
            data={results}
            keyExtractor={(item) => String(item.place_id)}
            keyboardShouldPersistTaps="handled"
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={
              !isLoading && query.trim().length >= 2 && !error ? (
                <Text style={styles.emptyText}>Sin resultados para "{query}"</Text>
              ) : null
            }
            renderItem={({ item }) => {
              const label = formatDisplayName(item);
              const subtitle = item.display_name
                .split(',')
                .slice(1, 4)
                .join(',')
                .trim();
              return (
                <TouchableOpacity
                  style={styles.resultRow}
                  onPress={() => handleSelect(item)}
                  activeOpacity={0.7}
                >
                  <View style={styles.resultIcon}>
                    <Ionicons name="location-outline" size={20} color="#3797EF" />
                  </View>
                  <View style={styles.resultText}>
                    <Text style={styles.resultTitle} numberOfLines={1}>
                      {label}
                    </Text>
                    {subtitle ? (
                      <Text style={styles.resultSubtitle} numberOfLines={1}>
                        {subtitle}
                      </Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#dbdbdb',
  },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#000' },
  cancelBtn: { width: 70 },
  cancelText: { fontSize: 15, color: '#3797EF' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    paddingHorizontal: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    height: 40,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#000',
    paddingVertical: 0,
  },
  spinner: { marginLeft: 6 },
  errorText: {
    textAlign: 'center',
    color: '#e74c3c',
    marginTop: 16,
    fontSize: 14,
  },
  emptyText: {
    textAlign: 'center',
    color: '#8e8e8e',
    marginTop: 32,
    fontSize: 14,
  },
  separator: { height: 0.5, backgroundColor: '#dbdbdb', marginLeft: 52 },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  resultIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EAF4FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  resultText: { flex: 1 },
  resultTitle: { fontSize: 15, color: '#000', fontWeight: '500' },
  resultSubtitle: { fontSize: 13, color: '#8e8e8e', marginTop: 2 },
});

export default LocationSearchModal;
