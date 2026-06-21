import { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { ScreenLayout } from '../../components/layout/ScreenLayout';
import { FormScreen } from '../../components/layout/FormScreen';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { spacing, typography, colors } from '../../theme';
import { createItem } from '../../services/loteApi';
import { ApiError } from '../../services/api';
import { useDialog } from '../../context/DialogContext';

const MIN_PHOTOS = 6;

export function NewItemScreen({ navigation }) {
  const { showDialog } = useDialog();
  const [descripcion, setDescripcion] = useState('');
  const [historia, setHistoria] = useState('');
  const [datosRelevantes, setDatosRelevantes] = useState('');
  const [photos, setPhotos] = useState([]);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [clausulaRechazo, setClausulaRechazo] = useState(false);
  const [multipieza, setMultipieza] = useState(false);
  const [cantidadPiezas, setCantidadPiezas] = useState('1');
  const [esEspecial, setEsEspecial] = useState(false);
  const [artista, setArtista] = useState('');
  const [fechaCreacion, setFechaCreacion] = useState('');
  const [docOrigen, setDocOrigen] = useState(null);
  
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function pickPhotos() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: MIN_PHOTOS,
      quality: 0.8,
    });
    if (!result.canceled) {
      setPhotos(result.assets.slice(0, MIN_PHOTOS));
      setErrors((prev) => {
        const next = { ...prev };
        delete next.photos;
        return next;
      });
    }
  }

  async function pickDocument() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.[0]) {
      setDocOrigen(result.assets[0]);
      setErrors((prev) => {
        const next = { ...prev };
        delete next.documento_origen;
        return next;
      });
    }
  }

  async function handleSubmit() {
    const fieldErrors = {};
    if (!descripcion.trim()) fieldErrors.descripcion = 'La descripción es obligatoria';
    if (photos.length < MIN_PHOTOS) fieldErrors.photos = `Subí al menos ${MIN_PHOTOS} fotos`;
    if (!legalAccepted) fieldErrors.legal = 'Debés aceptar la declaración legal';
    if (!clausulaRechazo) fieldErrors.clausula = 'Debés aceptar los términos de cargo de devolución';
    if (!docOrigen) fieldErrors.documento_origen = 'Subí el justificativo de origen lícito';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setLoading(true);
    try {
      let datos = datosRelevantes;
      if (esEspecial) {
        const parts = [];
        if (artista.trim()) parts.push(`Artista/Diseñador: ${artista.trim()}`);
        if (fechaCreacion.trim()) parts.push(`Fecha de creación: ${fechaCreacion.trim()}`);
        if (datosRelevantes.trim()) parts.push(datosRelevantes.trim());
        datos = parts.join(' · ');
      }

      await createItem({
        titulo: descripcion.slice(0, 80),
        descripcion,
        historia,
        datos_relevantes: datos,
        declaracion_legal: true,
        clausula_rechazo: true,
        multipieza,
        cantidad_piezas: multipieza ? parseInt(cantidadPiezas, 10) || 1 : 1,
        es_especial: esEspecial,
        photos,
        documento_origen: docOrigen,
      });

      showDialog({
        title: 'Enviado',
        message: 'Tu solicitud fue registrada y quedó pendiente de revisión.',
        variant: 'success',
        buttons: [{ text: 'Entendido', style: 'primary', onPress: () => navigation.goBack() }],
      });
    } catch (error) {
      showDialog({
        title: 'Error',
        message: error instanceof ApiError ? error.message : 'No se pudo enviar la solicitud',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenLayout shape="lavender" safe>
      <ScreenHeader title="Solicitud de artículo" subtitle="Completá los datos para publicar" shape="brown" onBack={() => navigation.goBack()} embedded />
      <FormScreen contentContainerStyle={styles.container}>
        <Input label="Descripción" value={descripcion} onChangeText={setDescripcion} placeholder="Describí el artículo" multiline error={errors.descripcion} />
        <Input label="Historia" value={historia} onChangeText={setHistoria} placeholder="Contexto, procedencia, curiosidades" multiline optional />
        <Input label="Datos relevantes" value={datosRelevantes} onChangeText={setDatosRelevantes} placeholder="Materiales, detalles específicos..." multiline optional />

        <Pressable style={styles.checkRow} onPress={() => setMultipieza((v) => !v)}>
          <MaterialIcons name={multipieza ? 'check-box' : 'check-box-outline-blank'} size={24} color={colors.brown} />
          <Text style={styles.checkText}>Es un artículo multipieza (ej. Juego de té, vajilla)</Text>
        </Pressable>
        {multipieza && (
          <Input label="Cantidad de piezas" value={cantidadPiezas} onChangeText={setCantidadPiezas} keyboardType="numeric" placeholder="Ej: 18" />
        )}

        <Pressable style={styles.checkRow} onPress={() => setEsEspecial((v) => !v)}>
          <MaterialIcons name={esEspecial ? 'check-box' : 'check-box-outline-blank'} size={24} color={colors.brown} />
          <Text style={styles.checkText}>Es pieza especial (Arte / Diseño de autor)</Text>
        </Pressable>
        {esEspecial && (
          <View style={styles.specialContainer}>
            <Input label="Artista / Diseñador" value={artista} onChangeText={setArtista} placeholder="Nombre del creador" />
            <Input label="Fecha de creación" value={fechaCreacion} onChangeText={setFechaCreacion} placeholder="Año o época" />
          </View>
        )}

        <Text style={styles.label}>Fotos ({photos.length}/{MIN_PHOTOS} mínimo)</Text>
        <Button title="Seleccionar fotos" variant="outline" onPress={pickPhotos} />
        {errors.photos ? <Text style={styles.error}>{errors.photos}</Text> : null}

        <Text style={[styles.label, { marginTop: spacing.sm }]}>Acreditación de Origen Lícito</Text>
        <Button
          title={docOrigen ? `Documento: ${docOrigen.fileName || 'Cargado ✓'}` : "Seleccionar justificativo legal/origen"}
          variant="outline"
          onPress={pickDocument}
        />
        {errors.documento_origen ? <Text style={styles.error}>{errors.documento_origen}</Text> : null}

        <View style={styles.policeWarning}>
          <MaterialIcons name="warning" size={20} color={colors.error} />
          <Text style={styles.policeWarningText}>
            ⚠️ Importante: La empresa notificará a las autoridades policiales o judiciales competentes ante cualquier sospecha sobre el origen legal de las piezas presentadas.
          </Text>
        </View>

        <Pressable style={styles.checkRow} onPress={() => setLegalAccepted((v) => !v)}>
          <MaterialIcons name={legalAccepted ? 'check-box' : 'check-box-outline-blank'} size={24} color={colors.brown} />
          <Text style={styles.checkText}>
            Declaro que el bien me pertenece y no tiene impedimentos legales para subastarlo.
          </Text>
        </Pressable>
        {errors.legal ? <Text style={styles.error}>{errors.legal}</Text> : null}

        <Pressable style={styles.checkRow} onPress={() => setClausulaRechazo((v) => !v)}>
          <MaterialIcons name={clausulaRechazo ? 'check-box' : 'check-box-outline-blank'} size={24} color={colors.brown} />
          <Text style={styles.checkText}>
            Acepto que si el bien es rechazado tras la inspección física, la devolución se realizará con cargo a mi cuenta.
          </Text>
        </Pressable>
        {errors.clausula ? <Text style={styles.error}>{errors.clausula}</Text> : null}

        <Button title="Enviar solicitud" onPress={handleSubmit} loading={loading} />
      </FormScreen>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.sm },
  label: { ...typography.label, color: colors.textMuted },
  checkRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginVertical: spacing.xs },
  checkText: { ...typography.body, flex: 1, lineHeight: 22 },
  error: { ...typography.captionMd, color: colors.error },
  specialContainer: {
    backgroundColor: `${colors.lavenderSoft}44`,
    borderRadius: 8,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  policeWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: `${colors.error}10`,
    borderRadius: 8,
    padding: spacing.md,
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: `${colors.error}33`,
  },
  policeWarningText: {
    ...typography.captionMd,
    color: colors.error,
    flex: 1,
    lineHeight: 18,
  },
});
