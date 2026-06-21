import { useEffect, useState, useRef } from 'react';
import { View, Text, Image, ScrollView, StyleSheet, ActivityIndicator, Dimensions, Pressable, Modal } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Button } from '../../components/ui/Button';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { ScreenLayout } from '../../components/layout/ScreenLayout';
import { colors, spacing, typography } from '../../theme';
import { fetchAuctionItem } from '../../services/loteApi';
import { getPieceImageSource, resolveRemoteImage } from '../../assets/auctionImages';
import { formatCurrency } from '../../utils/validation';
import { ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';

const { width: screenWidth } = Dimensions.get('window');
const containerWidth = screenWidth - spacing.lg * 2;

export function AuctionDetailScreen({ route, navigation }) {
  const { auctionId, itemId, id } = route.params;
  const resolvedAuctionId = auctionId || id;
  const { isGuest } = useAuth();
  const { showDialog } = useDialog();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [zoomVisible, setZoomVisible] = useState(false);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        if (itemId) {
          setItem(await fetchAuctionItem(resolvedAuctionId, itemId, { auth: !isGuest }));
        } else {
          navigation.replace('AuctionCatalog', { id: resolvedAuctionId });
        }
      } catch (error) {
        showDialog({
          title: 'Error',
          message: error instanceof ApiError ? error.message : 'No se pudo cargar la pieza',
          variant: 'error',
        });
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    })();
  }, [resolvedAuctionId, itemId, navigation, isGuest]);

  if (loading || !item) {
    return (
      <ScreenLayout shape="lightBlue" safe contentStyle={styles.center}>
        <ActivityIndicator color={colors.brown} />
      </ScreenLayout>
    );
  }

  const photos = item.fotos && item.fotos.length > 0
    ? item.fotos.map((photo) => resolveRemoteImage(photo.url))
    : [getPieceImageSource(item)];

  const renderGallery = () => {
    return (
      <View style={styles.galleryWrapper}>
        {/* Main Image Slider */}
        <View style={styles.mainImageContainer}>
          <ScrollView
            ref={scrollViewRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const contentOffset = e.nativeEvent.contentOffset.x;
              const viewSize = e.nativeEvent.layoutMeasurement.width;
              if (viewSize > 0) {
                const index = Math.round(contentOffset / viewSize);
                setActivePhotoIndex(index);
              }
            }}
            style={styles.mainImageScroll}
          >
            {photos.map((photo, index) => (
              <Pressable key={index} onPress={() => setZoomVisible(true)} style={styles.mainPressable}>
                <Image source={photo || getPieceImageSource(item)} style={styles.mainImage} resizeMode="cover" />
                <View style={styles.zoomBadge}>
                  <MaterialIcons name="zoom-in" size={18} color={colors.white} />
                  <Text style={styles.zoomText}>Zoom</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Thumbnails below */}
        {photos.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.thumbnailList}
            contentContainerStyle={styles.thumbnailListContent}
          >
            {photos.map((photo, index) => {
              const isActive = index === activePhotoIndex;
              return (
                <Pressable
                  key={index}
                  onPress={() => {
                    setActivePhotoIndex(index);
                    scrollViewRef.current?.scrollTo({ x: index * containerWidth, animated: true });
                  }}
                  style={[styles.thumbnailWrapper, isActive && styles.thumbnailActive]}
                >
                  <Image source={photo || getPieceImageSource(item)} style={styles.thumbnailImage} resizeMode="cover" />
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>
    );
  };

  const renderZoomModal = () => {
    const activePhoto = photos[activePhotoIndex] || getPieceImageSource(item);
    return (
      <Modal
        visible={zoomVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomVisible(false)}
      >
        <View style={styles.modalBackground}>
          <Pressable style={styles.modalCloseButton} onPress={() => setZoomVisible(false)}>
            <MaterialIcons name="close" size={28} color={colors.white} />
          </Pressable>
          <ScrollView
            maximumZoomScale={3.0}
            minimumZoomScale={1.0}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalScrollContent}
          >
            <Image source={activePhoto} style={styles.modalImage} resizeMode="contain" />
          </ScrollView>
        </View>
      </Modal>
    );
  };

  return (
    <ScreenLayout shape="lightBlue" safe>
      <ScreenHeader title="Detalle de pieza" shape="brown" onBack={() => navigation.goBack()} embedded />
      <ScrollView contentContainerStyle={styles.content}>
        {renderGallery()}
        {renderZoomModal()}

        <View style={styles.detailsContainer}>
          <Text style={styles.badge}>Pieza #{item.numero_pieza || item.id}</Text>
          {item.multipieza && (
            <View style={styles.multipieceBadge}>
              <MaterialIcons name="grid-on" size={14} color={colors.teal} />
              <Text style={styles.multipieceText}>Multipieza: {item.cantidad_piezas} elementos</Text>
            </View>
          )}
          {item.es_especial && (
            <View style={styles.specialBadge}>
              <MaterialIcons name="star" size={14} color={colors.brown} />
              <Text style={styles.specialText}>Ficha Especial (Arte / Diseño)</Text>
            </View>
          )}
        </View>

        <Text style={styles.title}>{item.titulo}</Text>
        <Text style={styles.description}>{item.descripcion_completa || item.descripcion}</Text>

        <View style={styles.metaSection}>
          <Text style={styles.metaLabel}>Dueño actual:</Text>
          <Text style={styles.metaValue}>{item.duenio_actual || 'Desconocido'}</Text>
        </View>

        {item.es_especial ? (
          <View style={styles.specialFicha}>
            <Text style={styles.specialTitle}>Ficha Técnica Especial</Text>
            {item.datos_relevantes ? (
              <View style={styles.fichaRow}>
                <Text style={styles.fichaLabel}>Características / Autoría:</Text>
                <Text style={styles.fichaValue}>{item.datos_relevantes}</Text>
              </View>
            ) : null}
            {item.historia ? (
              <View style={styles.fichaRow}>
                <Text style={styles.fichaLabel}>Historial y Contexto:</Text>
                <Text style={styles.fichaValue}>{item.historia}</Text>
              </View>
            ) : null}
          </View>
        ) : (
          item.historia ? (
            <View style={styles.metaSection}>
              <Text style={styles.metaLabel}>Historia:</Text>
              <Text style={styles.metaValue}>{item.historia}</Text>
            </View>
          ) : null
        )}

        <Text style={styles.price}>
          Precio base: {isGuest ? 'Registrate para ver' : formatCurrency(item.precio_base)}
        </Text>
        {!isGuest && (
          <Text style={styles.meta}>Puja actual: {formatCurrency(item.precio_actual)}</Text>
        )}
        <Text style={styles.previewNote}>
          Vista previa del lote. Para pujar tenés que ingresar a la sala en vivo desde el catálogo de la subasta.
        </Text>
        <Button
          title="Volver al catálogo"
          variant="outline"
          onPress={() => navigation.navigate('AuctionCatalog', { id: resolvedAuctionId })}
        />
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, paddingBottom: spacing.xl },
  image: { width: '100%', height: 240, borderRadius: 16, backgroundColor: colors.lavender },
  badge: { ...typography.captionMd, color: colors.teal, marginRight: spacing.sm },
  title: { ...typography.title, marginTop: spacing.sm, marginBottom: spacing.md },
  description: { ...typography.body, marginVertical: spacing.md, lineHeight: 22 },
  price: { ...typography.price, marginBottom: spacing.xs, marginTop: spacing.md },
  meta: { ...typography.captionMd, marginBottom: spacing.sm },
  previewNote: {
    ...typography.captionMd,
    lineHeight: 20,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    color: colors.teal,
  },
  galleryWrapper: {
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  mainImageContainer: {
    width: containerWidth,
    height: 240,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.lavender,
  },
  mainImageScroll: {
    flex: 1,
  },
  mainPressable: {
    width: containerWidth,
    height: 240,
    position: 'relative',
  },
  mainImage: {
    width: containerWidth,
    height: 240,
  },
  zoomBadge: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  zoomText: {
    ...typography.caption,
    color: colors.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  thumbnailList: {
    marginTop: spacing.xs,
  },
  thumbnailListContent: {
    gap: spacing.xs,
    alignItems: 'center',
  },
  thumbnailWrapper: {
    width: 60,
    height: 60,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    backgroundColor: colors.lavender,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailActive: {
    borderColor: colors.brown,
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
    padding: spacing.xs,
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: screenWidth,
    height: screenWidth * 1.3,
  },
  detailsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  multipieceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: `${colors.teal}15`,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  multipieceText: {
    ...typography.captionMd,
    color: colors.teal,
    fontWeight: 'bold',
  },
  specialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: `${colors.brown}15`,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  specialText: {
    ...typography.captionMd,
    color: colors.brown,
    fontWeight: 'bold',
  },
  metaSection: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginVertical: spacing.sm,
    alignItems: 'center',
  },
  metaLabel: {
    ...typography.body,
    fontWeight: 'bold',
    color: colors.text,
  },
  metaValue: {
    ...typography.body,
    color: colors.textMuted,
  },
  specialFicha: {
    backgroundColor: `${colors.brown}05`,
    borderWidth: 1,
    borderColor: `${colors.brown}22`,
    borderRadius: 12,
    padding: spacing.md,
    marginVertical: spacing.md,
  },
  specialTitle: {
    ...typography.body,
    fontWeight: 'bold',
    color: colors.brown,
    marginBottom: spacing.sm,
  },
  fichaRow: {
    marginBottom: spacing.xs,
  },
  fichaLabel: {
    ...typography.captionMd,
    fontWeight: 'bold',
    color: colors.text,
  },
  fichaValue: {
    ...typography.body,
    color: colors.textMuted,
    lineHeight: 20,
  },
});

