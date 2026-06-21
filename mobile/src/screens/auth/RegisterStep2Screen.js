import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { ScreenLayout } from '../../components/layout/ScreenLayout';
import { FormScreen } from '../../components/layout/FormScreen';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { spacing, typography, colors } from '../../theme';
import { getEmailValidationError } from '../../utils/validation';
import { register } from '../../services/loteApi';
import { ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';

export function RegisterStep2Screen({ navigation }) {
  const { registerDraft, setRegisterDraft } = useAuth();
  const { showDialog } = useDialog();
  const [email, setEmail] = useState(registerDraft.email || '');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validateFields() {
    const fieldErrors = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      fieldErrors.email = 'El email es obligatorio';
    } else if (getEmailValidationError(trimmedEmail)) {
      fieldErrors.email = 'El email no es válido';
    }

    return fieldErrors;
  }

  async function handleRegister() {
    const fieldErrors = validateFields();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setLoading(true);
    try {
      await register({
        email: email.trim(),
        first_name: registerDraft.nombre,
        last_name: registerDraft.apellido,
        legal_address: registerDraft.domicilio,
        country: registerDraft.pais || 'Argentina',
        dniFront: registerDraft.dni_frente,
        dniBack: registerDraft.dni_dorso,
      });

      setRegisterDraft({});
      showDialog({
        title: 'Registro enviado',
        message:
          'Tu solicitud de registro y fotos de DNI quedaron en revisión por la empresa. Recibirás una notificación cuando seas admitido.',
        variant: 'success',
        buttons: [
          {
            text: 'Entendido',
            style: 'primary',
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            },
          },
        ],
      });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'EMAIL_EXISTS') {
        setErrors({ email: 'Ya existe una cuenta con ese email' });
      } else if (error instanceof ApiError && error.errors) {
        const mapped = {};
        if (error.errors.email) mapped.email = error.errors.email;
        if (Object.keys(mapped).length) setErrors(mapped);
        else showDialog({ title: 'Error', message: error.message, variant: 'error' });
      } else {
        showDialog({
          title: 'Error',
          message: error.message || 'No se pudo completar el registro',
          variant: 'error',
        });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScreenLayout shape="lavender" safe>
      <ScreenHeader title="Seguridad" subtitle="Paso 2 de 2" shape="brown" onBack={() => navigation.goBack()} embedded />
      <FormScreen contentContainerStyle={styles.container}>
        <Text style={styles.intro}>Completá tu registro</Text>
        <Text style={styles.hint}>
          Ingresá tu email para completar la solicitud de registro.
        </Text>

        <Input
          label="Email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            if (errors.email) {
              setErrors((prev) => {
                const next = { ...prev };
                delete next.email;
                return next;
              });
            }
          }}
          placeholder="tu@mail.com"
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email}
          onSubmitEditing={handleRegister}
        />

        <Button title="Enviar solicitud" onPress={handleRegister} loading={loading} />

        <View style={styles.note}>
          <Text style={styles.noteText}>
            Una vez aprobado por correo, podrás definir tu contraseña de ingreso y registrar tus medios de pago.
          </Text>
        </View>
      </FormScreen>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.sm },
  intro: { ...typography.titleSm, fontSize: 20, color: colors.brown, marginBottom: spacing.xs },
  hint: { ...typography.body, color: colors.textMuted, lineHeight: 22, marginBottom: spacing.sm },
  note: {
    backgroundColor: `${colors.lightBlue}88`,
    borderRadius: 12,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  noteText: { ...typography.captionMd, lineHeight: 20 },
});

