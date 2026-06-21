import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl, Modal, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { ScreenLayout } from '../../components/layout/ScreenLayout';
import { Button } from '../../components/ui/Button';
import { ListTile } from '../../components/m3/ListTile';
import { Surface } from '../../components/m3/Surface';
import { colors, spacing, typography, radius } from '../../theme';
import { fetchMyItems, respondItemConditions, fetchItemTracking } from '../../services/loteApi';
import { ApiError } from '../../services/api';
import { GuestGate } from '../../components/auth/GuestGate';
import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';
import { formatCurrency } from '../../utils/validation';

const statusIcons = {
  pendiente: 'hourglass-empty',
  aceptado: 'check-circle',
  rechazado: 'cancel',
  revision: 'rate-review',
};

export function ItemsScreen({ navigation }) {
  const { isGuest, user } = useAuth();
  const { showDialog } = useDialog();
  const [items, setItems] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [trackingItem, setTrackingItem] = useState(null);
  const [loadingTracking, setLoadingTracking] = useState(false);

  async function load() {
    try {
      setItems(await fetchMyItems());
    } catch (error) {
      showDialog({
        title: 'Error',
        message: error instanceof ApiError ? error.message : 'No se pudieron cargar tus artículos',
        variant: 'error',
      });
    } finally {
      setRefreshing(false);
    }
  }

  async function handleShowTracking(itemId) {
    setLoadingTracking(true);
    try {
      const data = await fetchItemTracking(itemId);
      setTrackingItem(data);
    } catch (error) {
      showDialog({
        title: 'Error',
        message: 'No se pudo obtener la información de seguimiento',
        variant: 'error',
      });
    } finally {
      setLoadingTracking(false);
    }
  }

  function handleContactInsurance(insurance) {
    Alert.alert(
      'Contactar Aseguradora',
      `Para aumentar el valor de tu póliza, ponete en contacto con la aseguradora:\n\n` +
      `🏢 Compañía: ${insurance.compania}\n` +
      `📄 Nro. de Póliza: ${insurance.poliza}\n` +
      `📞 Teléfono: 0800-555-LOTE (5683)\n` +
      `✉️ Email: seguro@lote-remates.com.ar\n\n` +
      `Indicá tu número de póliza para cotizar la diferencia de premio.`,
      [{ text: 'Entendido' }]
    );
  }

  useEffect(() => {
    if (isGuest) return undefined;
    const unsubscribe = navigation.addListener('focus', load);
    return unsubscribe;
  }, [navigation, isGuest]);

  if (isGuest) {
    return (
      <GuestGate
        title="Mis artículos"
        subtitle="Estado de tus solicitudes"
        message="Para solicitar artículos y seguir su revisión por la empresa necesitás registrarte."
      />
    );
  }

  return (
    <ScreenLayout shape="lavender" safe>
      <ScreenHeader title="Mis artículos" subtitle="Estado de tus solicitudes" shape="brown" embedded />
      <FlatList
        contentContainerStyle={styles.list}
        data={items}
        keyExtractor={(item) => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={
          <Surface style={styles.emptyCard}>
            <MaterialIcons name="inventory-2" size={32} color={colors.textMuted} />
            <Text style={styles.empty}>No enviaste artículos todavía</Text>
          </Surface>
        }
        renderItem={({ item }) => (
          <Surface style={styles.itemCard}>
            <ListTile
              title={item.titulo}
              subtitle={`Estado: ${item.estado}${item.subasta ? ` · Subasta: ${item.subasta.nombre}` : ''}`}
              icon={statusIcons[item.estado] || 'inventory-2'}
              iconColor={colors.teal}
            />
            {item.deposito_ubicacion ? (
              <Text style={styles.meta}>Depósito: {item.deposito_ubicacion}</Text>
            ) : null}
            {item.seguro ? (
              <Text style={styles.meta}>Póliza: {item.seguro}</Text>
            ) : null}
            
            {item.estado === 'aceptado' && item.subasta ? (
              <View style={styles.subastaInfoBox}>
                <Text style={styles.subastaInfoTitle}>Datos de la futura subasta:</Text>
                <Text style={styles.subastaInfoText}>📅 Fecha: {item.subasta.fecha} · Hora: {item.subasta.hora}</Text>
                <Text style={styles.subastaInfoText}>📍 Lugar: {item.subasta.ubicacion}</Text>
                <Text style={styles.subastaInfoText}>💰 Valor Base: {formatCurrency(item.subasta.precio_base)}</Text>
                <Text style={styles.subastaInfoText}>🏷️ Comisión: {formatCurrency(item.subasta.comision)}</Text>
              </View>
            ) : null}

            {item.estado === 'rechazado' && item.motivo_rechazo ? (
              <View style={styles.rejectionBox}>
                <Text style={styles.rejectionText}>
                  ❌ Motivo de rechazo: {item.motivo_rechazo}
                </Text>
              </View>
            ) : null}

            {item.vendido && (
              <View style={styles.soldBox}>
                <Text style={styles.soldText}>
                  🎉 ¡Vendido en subasta!
                </Text>
                {user?.cuenta_cobro ? (
                  <Text style={styles.payoutText}>
                    Pago liquidado a tu cuenta de cobro: {user.cuenta_cobro}
                  </Text>
                ) : (
                  <Text style={styles.payoutText}>
                    Recordá registrar tu CBU/Alias en tu Perfil para recibir la liquidación.
                  </Text>
                )}
              </View>
            )}

            {item.estado === 'aceptado' && item.disponible === 'no' && item.subasta ? (
              <View style={styles.actions}>
                <Button
                  title="Aceptar condiciones"
                  onPress={async () => {
                    try {
                      const res = await respondItemConditions(item.id, true);
                      showDialog({
                        title: 'Éxito',
                        message: res?.message || 'Condiciones aceptadas con éxito.',
                        variant: 'success',
                      });
                      load();
                    } catch (error) {
                      showDialog({
                        title: 'Error',
                        message: error.message || 'No se pudieron aceptar las condiciones.',
                        variant: 'error',
                      });
                    }
                  }}
                />
                <Button
                  title="Rechazar"
                  variant="outline"
                  onPress={() => {
                    Alert.alert(
                      'Rechazar condiciones',
                      'Al rechazar las condiciones propuestas, el artículo será devuelto a tu domicilio legal con un cargo logístico de $1,500.00.\n\n¿Querés confirmar el rechazo?',
                      [
                        { text: 'Cancelar', style: 'cancel' },
                        {
                          text: 'Confirmar Rechazo',
                          style: 'destructive',
                          onPress: async () => {
                            try {
                              const res = await respondItemConditions(item.id, false);
                              showDialog({
                                title: 'Éxito',
                                message: res?.message || 'Condiciones rechazadas.',
                                variant: 'success',
                              });
                              load();
                            } catch (error) {
                              showDialog({
                                title: 'Error',
                                message: error.message || 'No se pudieron rechazar las condiciones.',
                                variant: 'error',
                              });
                            }
                          }
                        }
                      ]
                    );
                  }}
                />
              </View>
            ) : null}
            {(item.seguro || item.deposito_ubicacion || item.estado === 'revision') ? (
              <Button
                title="Ver Seguimiento y Seguro"
                variant="accent"
                style={styles.trackingBtn}
                onPress={() => handleShowTracking(item.id)}
                loading={loadingTracking}
              />
            ) : null}
          </Surface>
        )}
      />

      <Modal
        visible={trackingItem !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setTrackingItem(null)}
      >
        <View style={styles.modalOverlay}>
          <Surface style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seguimiento y Seguro</Text>
              <TouchableOpacity onPress={() => setTrackingItem(null)}>
                <MaterialIcons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            {trackingItem && (
              <ScrollView contentContainerStyle={styles.modalScroll}>
                <Text style={styles.itemTitle}>{trackingItem.titulo}</Text>

                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <MaterialIcons name="store" size={20} color={colors.brown} />
                    <Text style={styles.sectionTitle}>Ubicación física</Text>
                  </View>
                  <Text style={styles.sectionBody}>{trackingItem.ubicacion_deposito}</Text>
                </View>

                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <MaterialIcons name="security" size={20} color={colors.brown} />
                    <Text style={styles.sectionTitle}>Póliza de seguro contratada</Text>
                  </View>
                  {trackingItem.seguro ? (
                    <View style={styles.insuranceDetails}>
                      <Text style={styles.insuranceRow}>
                        <Text style={styles.bold}>Compañía: </Text>{trackingItem.seguro.compania}
                      </Text>
                      <Text style={styles.insuranceRow}>
                        <Text style={styles.bold}>Nro de Póliza: </Text>{trackingItem.seguro.poliza}
                      </Text>
                      <Text style={styles.insuranceRow}>
                        <Text style={styles.bold}>Suma Asegurada: </Text>{formatCurrency(trackingItem.seguro.importe)}
                      </Text>
                      <Text style={styles.insuranceHint}>
                        * La empresa contrató este seguro con base en el precio base. Podés contactar a la compañía para aumentar el valor asegurado abonando la diferencia.
                      </Text>
                      <Button
                        title="Contactar Aseguradora"
                        variant="secondary"
                        onPress={() => handleContactInsurance(trackingItem.seguro)}
                        style={styles.actionBtn}
                      />
                    </View>
                  ) : (
                    <Text style={styles.sectionBody}>Pendiente de cotización de póliza por el asegurador.</Text>
                  )}
                </View>

                <Button
                  title="Cerrar"
                  variant="outline"
                  onPress={() => setTrackingItem(null)}
                  style={styles.closeBtn}
                />
              </ScrollView>
            )}
          </Surface>
        </View>
      </Modal>
      <View style={styles.bottomContainer}>
        <Button title="Nueva solicitud" onPress={() => navigation.navigate('NewItem')} />
      </View>
    </ScreenLayout>
  );
}

// We also import TouchableOpacity from react-native so we need to mock it or make sure it's imported.
// Wait, we need to import TouchableOpacity from react-native in the import statement!
// Let's add TouchableOpacity to the imports on line 2.
const styles = StyleSheet.create({
  bottomContainer: {
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  list: { padding: spacing.lg },
  itemCard: { marginBottom: spacing.md, gap: spacing.sm },
  meta: { ...typography.captionMd, paddingHorizontal: spacing.sm },
  actions: { gap: spacing.sm, paddingHorizontal: spacing.sm, paddingBottom: spacing.sm },
  trackingBtn: { marginHorizontal: spacing.sm, marginBottom: spacing.sm },
  emptyCard: { alignItems: 'center', gap: spacing.sm, marginTop: spacing.xl },
  empty: { ...typography.captionMd, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', padding: spacing.lg },
  modalContent: { borderRadius: radius.md, maxHeight: '80%', padding: spacing.lg, gap: spacing.md },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: spacing.sm },
  modalTitle: { ...typography.titleSm, color: colors.brown },
  modalScroll: { gap: spacing.md, paddingVertical: spacing.sm },
  itemTitle: { ...typography.subtitle, color: colors.text, fontWeight: 'bold' },
  section: { backgroundColor: colors.lavenderSoft, padding: spacing.md, borderRadius: radius.sm, gap: spacing.xs },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  sectionTitle: { ...typography.bodyBold, color: colors.brown, fontWeight: 'bold' },
  sectionBody: { ...typography.body, color: colors.text },
  insuranceDetails: { gap: spacing.xs },
  insuranceRow: { ...typography.body, color: colors.text },
  bold: { fontWeight: 'bold' },
  insuranceHint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  actionBtn: { marginTop: spacing.sm },
  closeBtn: { marginTop: spacing.md },
  subastaInfoBox: {
    backgroundColor: `${colors.lavenderSoft}33`,
    borderRadius: 8,
    padding: spacing.md,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  subastaInfoTitle: { ...typography.bodyBold, color: colors.brown, fontSize: 13 },
  subastaInfoText: { ...typography.body, color: colors.text, fontSize: 13 },
  rejectionBox: {
    backgroundColor: `${colors.error}10`,
    borderRadius: 8,
    padding: spacing.md,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: `${colors.error}33`,
  },
  rejectionText: { ...typography.captionMd, color: colors.error },
  soldBox: {
    backgroundColor: `${colors.success}10`,
    borderRadius: 8,
    padding: spacing.md,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: `${colors.success}33`,
    gap: 4,
  },
  soldText: { ...typography.bodyBold, color: colors.success, fontSize: 14 },
  payoutText: { ...typography.captionMd, color: colors.textMuted },
});
