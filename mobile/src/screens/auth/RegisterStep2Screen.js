import { useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { ScreenLayout } from '../../components/layout/ScreenLayout';
import { FormScreen } from '../../components/layout/FormScreen';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { spacing, typography, colors } from '../../theme';
import { getEmailValidationError } from '../../utils/validation';
import { register, submitKyc } from '../../services/loteApi';
import { ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../context/DialogContext';

export function RegisterStep2Screen({ navigation }) {
  const { registerDraft, setRegisterDraft, setPendingPaymentSetup } = useAuth();
  const { showDialog } = useDialog();
  const [email, setEmail] = useState(registerDraft.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const passwordRef = useRef(null);
  const confirmPasswordRef = useRef(null);

  function validateFields() {
    const fieldErrors = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      fieldErrors.email = 'El email es obligatorio';
    } else if (getEmailValidationError(trimmedEmail)) {
      fieldErrors.email = 'El email no es válido';
    }

    if (!password) {
      fieldErrors.password = 'La contraseña es obligatoria';
    } else if (password.length < 8) {
      fieldErrors.password = 'Mín. 8 caracteres';
    } else if (!/\d/.test(password)) {
      fieldErrors.password = 'Debe contener al menos un número';
    }

    if (!confirmPassword) {
      fieldErrors.confirmPassword = 'Confirmá tu contraseña';
    } else if (password !== confirmPassword) {
      fieldErrors.confirmPassword = 'Las contraseñas no coinciden';
    }

    return fieldErrors;
  }

  async function handleRegister() {
    const fieldErrors = validateFields();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setLoading(true);
    try {
      await register(email.trim(), password);

      await submitKyc({
        first_name: registerDraft.nombre,
        last_name: registerDraft.apellido,
        legal_address: registerDraft.domicilio,
        country: registerDraft.pais || 'Argentina',
        dniFront: registerDraft.dni_frente,
        dniBack: registerDraft.dni_dorso,
      });

      setRegisterDraft({});
      setPendingPaymentSetup(true);
      showDialog({
        title: 'Registro enviado',
        message:
          'Tu identidad quedó en revisión. Un empleado te habilitará en hasta 24 h. Ahora agregá al menos un medio de pago.',
        variant: 'success',
        buttons: [
          {
            text: 'Continuar',
            style: 'primary',
            onPress: () => {
              navigation.reset({
                index: 0,
                routes: [{ name: 'PaymentMethods', params: { fromRegistration: true } }],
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
        if (error.errors.password) mapped.password = error.errors.password;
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
          Ingresá tu email y creá una contraseña segura para tu cuenta.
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
          nextInputRef={passwordRef}
        />

        <Input
          ref={passwordRef}
          label="Contraseña"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            if (errors.password) {
              setErrors((prev) => {
                const next = { ...prev };
                delete next.password;
                return next;
              });
            }
          }}
          placeholder="Mín. 8 caracteres y un número"
          secureTextEntry
          error={errors.password}
          nextInputRef={confirmPasswordRef}
        />

        <Input
          ref={confirmPasswordRef}
          label="Confirmar contraseña"
          value={confirmPassword}
          onChangeText={(value) => {
            setConfirmPassword(value);
            if (errors.confirmPassword) {
              setErrors((prev) => {
                const next = { ...prev };
                delete next.confirmPassword;
                return next;
              });
            }
          }}
          placeholder="Reingresá tu contraseña"
          secureTextEntry
          error={errors.confirmPassword}
          onSubmitEditing={handleRegister}
        />

        <View style={styles.note}>
          <Text style={styles.noteText}>Deberás registrar un medio de pago para participar en las subastas.</Text>
        </View>

        <Button title="Guardar y continuar" onPress={handleRegister} loading={loading} />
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
