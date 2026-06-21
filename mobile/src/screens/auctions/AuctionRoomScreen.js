import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  Linking,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { ScreenLayout } from '../../components/layout/ScreenLayout';
import { Surface } from '../../components/m3/Surface';
import { colors, spacing, typography } from '../../theme';
import { fetchAuction, placeBid, joinAuction, leaveAuction } from '../../services/loteApi';
import { joinAuctionRoom } from '../../services/auctionSocket';
import { getAuctionImageSource } from '../../assets/auctionImages';
import { formatCurrency } from '../../utils/validation';
import { ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';

const STREAM_URL_FALLBACK = 'https://www.youtube.com/watch?v=live';

function formatCountdown(secondsLeft) {
  if (secondsLeft <= 0) return '00:00';
  
  if (secondsLeft >= 86400) {
    const d = Math.floor(secondsLeft / 86400);
    const h = Math.floor((secondsLeft % 86400) / 3600);
    const m = Math.floor((secondsLeft % 3600) / 60);
    return `${d}d ${h}h ${m}m`;
  }
  
  if (secondsLeft >= 3600) {
    const h = Math.floor(secondsLeft / 3600);
    const m = Math.floor((secondsLeft % 3600) / 60);
    const s = secondsLeft % 60;
    return `${h}h ${m}m ${s}s`;
  }
  
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AuctionRoomScreen({ route, navigation }) {
  const { id } = route.params;
  const { isGuest, openAuthEntry, user } = useAuth();
  const { showDialog } = useDialog();
  const [auction, setAuction] = useState(null);
  const [monto, setMonto] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!isGuest) return;
    showDialog({
      title: 'Modo invitado',
      message: 'Necesitás registrarte y verificar tu identidad para participar en subastas en vivo.',
      variant: 'info',
      buttons: [
        { text: 'Volver', style: 'outline', onPress: () => navigation.goBack() },
        { text: 'Registrarme', style: 'primary', onPress: () => openAuthEntry('RegisterStep1') },
      ],
    });
    navigation.goBack();
  }, [isGuest, navigation, openAuthEntry, showDialog]);

  async function loadAuction() {
    try {
      const data = await fetchAuction(id);
      setAuction(data);
      setMonto(String(data.precio_actual + data.incremento_minimo));
      if (data.fecha_fin) {
        const diff = Math.max(0, Math.floor((new Date(data.fecha_fin).getTime() - Date.now()) / 1000));
        setSecondsLeft(diff > 0 ? diff : 45 * 60);
      }
    } catch (err) {
      showDialog({
        title: 'Error',
        message: err instanceof ApiError ? err.message : 'No se pudo cargar la sala',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        await joinAuction(id);
      } catch (err) {
        if (active) {
          showDialog({
            title: 'No podés ingresar',
            message: err instanceof ApiError ? err.message : 'No se pudo conectar a la subasta',
            variant: 'warning',
            buttons: [{ text: 'Volver', style: 'primary', onPress: () => navigation.goBack() }],
          });
        }
        return;
      }
      if (active) await loadAuction();
    })();

    const unsubscribe = joinAuctionRoom({ auctionId: id, userId: user?.id }, (payload) => {
      setAuction(payload);
      if (payload?.fecha_fin) {
        const diff = Math.max(0, Math.floor((new Date(payload.fecha_fin).getTime() - Date.now()) / 1000));
        setSecondsLeft(diff > 0 ? diff : 0);
      }
    });

    const leaveOnExit = navigation.addListener('beforeRemove', () => {
      leaveAuction(id).catch(() => {});
    });

    return () => {
      active = false;
      unsubscribe();
      leaveOnExit();
      leaveAuction(id).catch(() => {});
    };
  }, [id, navigation, showDialog]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [id]);

  function quickBid(extra) {
    if (!auction) return;
    setMonto(String(auction.precio_actual + extra));
    setError('');
  }

  async function handleBid() {
    const value = Number(monto);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Ingresá un monto válido');
      return;
    }

    const base = Number(auction.precio_base) || 0;
    const mejor = Number(auction.precio_actual) || base;
    const cat = String(auction.categoria_codigo || '').toLowerCase();
    const catUsr = String(user?.categoria || '').toLowerCase();
    const isOroPlatino = cat === 'oro' || cat === 'platino' || catUsr === 'oro' || catUsr === 'platino';

    // Validaciones locales según reglas de negocio
    if (!isOroPlatino) {
      const minBid = mejor + Math.ceil(base * 0.01);
      const maxBid = mejor + Math.floor(base * 0.20);

      if (value < minBid) {
        setError(`Mínimo requerido: ${formatCurrency(minBid)} (oferta + 1% base)`);
        return;
      }
      if (value > maxBid) {
        setError(`Máximo permitido: ${formatCurrency(maxBid)} (oferta + 20% base)`);
        return;
      }
    } else {
      // Subastas Oro/Platino u ofertadores Oro/Platino solo requieren que sea mayor a la última oferta
      if (value <= mejor) {
        setError(`La oferta debe superar los ${formatCurrency(mejor)}`);
        return;
      }
    }

    setSubmitting(true);
    try {
      await placeBid(id, value, auction?.pieza_actual?.id);
      await loadAuction();
      setError('');
      showDialog({
        title: '¡Puja registrada!',
        message: `Tu oferta de ${formatCurrency(value)} quedó activa en la subasta.`,
        variant: 'success',
        buttons: [
          { text: 'Seguir pujando', style: 'outline' },
          {
            text: 'Ver mis pujas',
            style: 'primary',
            onPress: () => navigation.navigate('Tabs', { screen: 'Activities' }),
          },
        ],
      });
    } catch (err) {
      if (err instanceof ApiError && err.errors?.monto) {
        setError(err.errors.monto);
      } else {
        showDialog({
          title: 'No se pudo pujar',
          message: err instanceof ApiError ? err.message : 'Intentá de nuevo en unos segundos.',
          variant: 'error',
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  function openStream() {
    const url = auction?.streaming_url || STREAM_URL_FALLBACK;
    Linking.openURL(url).catch(() => {
      showDialog({
        title: 'Streaming',
        message: 'No se pudo abrir el enlace. Intentá más tarde.',
        variant: 'warning',
      });
    });
  }

  if (loading || !auction) {
    return (
      <ScreenLayout shape="lightBlue" safe contentStyle={styles.center}>
        <ActivityIndicator color={colors.brown} />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout shape="lightBlue" safe contentStyle={styles.layout}>
      <ScreenHeader
        title="Sala en vivo"
        subtitle={auction.titulo}
        shape="brown"
        onBack={() => navigation.goBack()}
        embedded
      />

      <View style={styles.body}>
        <Surface style={styles.liveCard}>
          <View style={styles.liveRow}>
            <View style={styles.liveBadge}>
              <MaterialIcons name="circle" size={8} color={colors.white} />
              <Text style={styles.liveText}>EN VIVO</Text>
            </View>
            <View style={styles.timerWrap}>
              <MaterialIcons name="timer" size={16} color={colors.ochre} />
              <Text style={styles.timerText}>{formatCountdown(secondsLeft)}</Text>
            </View>
          </View>

          <View style={styles.pieceRow}>
            <Image source={getAuctionImageSource(auction)} style={styles.image} resizeMode="cover" />
            <View style={styles.pieceInfo}>
              <Text style={styles.pieceTitle} numberOfLines={2}>
                {auction.titulo}
              </Text>
              <Text style={styles.pieceMeta}>{auction.categoria}</Text>

              {auction.pieza_actual?.multipieza ? (
                <Text style={styles.multipiezaText}>
                  📦 Ítem multipieza ({auction.pieza_actual.cantidad_piezas} piezas)
                </Text>
              ) : null}

              {auction.pieza_actual?.es_especial ? (
                <Text style={styles.specialBadgeText}>
                  ✨ Ficha Especial (Arte/Diseño)
                </Text>
              ) : null}

              {auction.pieza_actual?.duenio_actual ? (
                <Text style={styles.ownerText}>
                  👤 Dueño actual: {auction.pieza_actual.duenio_actual}
                </Text>
              ) : null}

              <Text style={styles.currentLabel}>Mejor oferta</Text>
              <Text style={styles.currentValue}>{formatCurrency(auction.precio_actual)}</Text>
              {auction.puja_lider ? (
                <Text style={styles.leaderText} numberOfLines={1}>
                  Líder: {auction.puja_lider.nombre} {auction.puja_lider.apellido}
                </Text>
              ) : null}
            </View>
          </View>

          {auction.pieza_actual?.es_especial && auction.pieza_actual.datos_relevantes ? (
            <View style={styles.specialDetailsBox}>
              <Text style={styles.specialDetailsTitle}>Ficha Técnica Especial:</Text>
              <Text style={styles.specialDetailsBody}>{auction.pieza_actual.datos_relevantes}</Text>
              {auction.pieza_actual.historia ? (
                <Text style={styles.specialDetailsHistory}>Origen / Historial: {auction.pieza_actual.historia}</Text>
              ) : null}
            </View>
          ) : null}

          <Pressable style={styles.streamLink} onPress={openStream}>
            <MaterialIcons name="live-tv" size={18} color={colors.teal} />
            <Text style={styles.streamText}>Ver transmisión</Text>
            <MaterialIcons name="chevron-right" size={20} color={colors.textMuted} />
          </Pressable>

          <Text style={styles.hint}>
            Las pujas se actualizan en tiempo real. Salí de la sala cuando termines de participar.
          </Text>
        </Surface>

        {auction.historial_pujas && auction.historial_pujas.length > 0 && (
          <Surface style={styles.historyCard}>
            <Text style={styles.sectionLabel}>Historial de Ofertas</Text>
            <ScrollView style={styles.historyScroll} contentContainerStyle={styles.historyScrollContent} nestedScrollEnabled>
              {auction.historial_pujas.map((p, idx) => (
                <View key={p.id || idx} style={styles.historyRow}>
                  <Text style={styles.historyName}>
                    👤 {p.nombre} {p.apellido?.[0] || ''}.
                  </Text>
                  <Text style={styles.historyAmount}>{formatCurrency(p.monto)}</Text>
                </View>
              ))}
            </ScrollView>
          </Surface>
        )}

        <Surface style={styles.bidCard}>
          <Text style={styles.sectionLabel}>Tu puja</Text>
          <View style={styles.quickRow}>
            {[auction.incremento_minimo, auction.incremento_minimo * 2, auction.incremento_minimo * 5].map(
              (inc) => (
                <Button
                  key={inc}
                  title={`+${formatCurrency(inc)}`}
                  variant="outline"
                  onPress={() => quickBid(inc)}
                  style={styles.quickBtn}
                  disabled={submitting}
                />
              )
            )}
          </View>
          <Input
            label="Monto a ofertar"
            value={monto}
            onChangeText={setMonto}
            keyboardType="numeric"
            error={error}
            onSubmitEditing={handleBid}
            editable={!submitting}
          />
          <Button title="Pujar" onPress={handleBid} loading={submitting} />
        </Surface>
      </View>
      {submitting && (
        <View style={styles.uiLockOverlay}>
          <ActivityIndicator size="large" color={colors.white} />
          <Text style={styles.uiLockText}>Procesando oferta y confirmando transacción...</Text>
        </View>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  layout: { flex: 1 },
  body: {
    flex: 1,
    padding: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  liveCard: { gap: spacing.sm },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.ochre,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: 8,
  },
  liveText: { ...typography.caption, fontSize: 11, color: colors.white },
  timerWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timerText: { ...typography.label, color: colors.ochre, fontSize: 14 },
  pieceRow: { flexDirection: 'row', gap: spacing.md },
  image: {
    width: 96,
    height: 96,
    borderRadius: 12,
    backgroundColor: colors.lavender,
  },
  pieceInfo: { flex: 1, justifyContent: 'center' },
  pieceTitle: { ...typography.bodyBold, color: colors.brown, fontSize: 16 },
  pieceMeta: { ...typography.captionMd, color: colors.teal, fontSize: 12, marginTop: 2 },
  currentLabel: { ...typography.captionMd, fontSize: 11, marginTop: spacing.xs },
  currentValue: { ...typography.price, fontSize: 22, color: colors.brown },
  leaderText: { ...typography.captionMd, fontSize: 12, marginTop: 2 },
  streamLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  streamText: { ...typography.label, color: colors.teal, flex: 1 },
  hint: { ...typography.captionMd, fontSize: 12, lineHeight: 17, color: colors.textMuted },
  bidCard: { gap: spacing.sm },
  sectionLabel: { ...typography.label, color: colors.textMuted },
  quickRow: { flexDirection: 'row', gap: spacing.xs },
  quickBtn: { flex: 1, minHeight: 40, paddingVertical: spacing.sm },
  multipiezaText: { ...typography.captionMd, color: colors.brown, fontSize: 11, marginTop: 2, fontWeight: 'bold' },
  specialBadgeText: { ...typography.captionMd, color: colors.teal, fontSize: 11, marginTop: 2, fontWeight: 'bold' },
  ownerText: { ...typography.captionMd, color: colors.textMuted, fontSize: 11, marginTop: 2 },
  specialDetailsBox: {
    backgroundColor: `${colors.teal}10`,
    borderRadius: 8,
    padding: spacing.sm,
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: `${colors.teal}22`,
  },
  specialDetailsTitle: { ...typography.bodyBold, color: colors.teal, fontSize: 12 },
  specialDetailsBody: { ...typography.captionMd, color: colors.text, fontSize: 11 },
  specialDetailsHistory: { ...typography.captionMd, color: colors.textMuted, fontSize: 10, marginTop: 2 },
  historyCard: { gap: spacing.xs, flex: 1, maxHeight: 150 },
  historyScroll: { maxHeight: 110 },
  historyScrollContent: { gap: spacing.xs },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  historyName: { ...typography.captionMd, color: colors.text },
  historyAmount: { ...typography.bodyBold, color: colors.brown, fontSize: 13 },
  uiLockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    gap: spacing.md,
  },
  uiLockText: { ...typography.bodyBold, color: colors.white, fontSize: 16, textAlign: 'center', paddingHorizontal: spacing.xl },
});
